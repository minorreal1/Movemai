import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {calendarText,downloadCalendar} from './public/relay/match-calendar.mjs'
import {instant,planner} from './public/relay/match-schedule.mjs'

const read=f=>readFileSync('public/relay/'+f,'utf8')
const html=read('match.html'),club=read('club.mjs'),places=JSON.parse(read('venues.json'))
const event={
 date:'2099-01-01',time:'00:10',sportName:'วิ่ง',venueName:'มหาวิทยาลัยขอนแก่น 🌿'.repeat(4),en:false,kind:'practice',
 id:'session-secret',owner:'private-account',code:'DDAACC889922',notes:'SENSITIVE',lat:16.123,lon:102.456
}
test('ICS is one private tentative event with a 60-minute ICT window across midnight and correct UTF-8 folds',()=>{
 const doc=calendarText(event,Date.parse('2098-12-30T00:00:00Z'))
 for(const line of doc.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75)
 const raw=doc.replaceAll('\r\n ','')
 assert.ok(raw.startsWith('BEGIN:VCALENDAR\r\n'))
 assert.ok(raw.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'))
 assert.equal(raw.match(/BEGIN:VEVENT/g).length,1)
 for(const prop of ['DTSTART:20981231T171000Z','DTEND:20981231T181000Z','CLASS:PRIVATE','STATUS:TENTATIVE','LOCATION:'+event.venueName])assert.ok(raw.includes(prop+'\r\n'))
 assert.match(raw,/ปาร์ตี้ทดลองในเครื่อง/)
 assert.doesNotMatch(raw,/session-secret|private-account|DDAACC889922|SENSITIVE|16\.123|102\.456|ATTENDEE|ORGANIZER|METHOD:|URL:|https?:/)
 assert.match(calendarText({...event,en:true,kind:'owner'}),/Owner test/)
 assert.match(calendarText({...event,en:true,kind:'plan'}),/Personal plan/)
})
test('Calendar text cannot inject extra properties. Invalid dates, past times and unknown schedule types fail closed',()=>{
 const text=calendarText({...event,venueName:'Club, Hall; 1\\2\r\nATTENDEE:other'}).replaceAll('\r\n ','')
 assert.ok(text.includes('LOCATION:Club\\, Hall\\; 1\\\\2 ATTENDEE:other'))
 assert.doesNotMatch(text,/\r\nATTENDEE:/)
 for(const x of [{date:'2099-02-29'},{time:'24:00'},{kind:'user'},{time:'10:60'},{date:'2001-01-01'}])assert.throws(()=>calendarText({...event,...x}))
})
test('Download issues a local Blob click, revokes the URL, handles a blocked download and sends no requests',async t=>{
 let blob,clicked=0,revoked,removed=0
 const link={click(){clicked++},remove(){removed++}}
 const status={}
 t.mock.method(URL,'createObjectURL',b=>{blob=b;return 'blob:test'})
 t.mock.method(URL,'revokeObjectURL',url=>revoked=url)
 t.mock.method(globalThis,'setTimeout',fn=>fn())
 t.mock.method(globalThis,'fetch',()=>{throw Error('Unexpected network')})
 globalThis.document={createElement:()=>link,body:{append(){}}}
 try{
  downloadCalendar(event,status)
  assert.equal(clicked,1)
  assert.equal(link.download,'MoveMAI-2099-01-01-0010-ICT.ics')
  assert.equal(blob.type,'text/calendar;charset=utf-8')
  assert.match(await blob.text(),/BEGIN:VEVENT/)
  assert.equal(link.href,revoked)
  assert.equal(removed,1)
  link.click=()=>{throw Error('unavailable')}
  downloadCalendar(event,status)
  assert.match(status.textContent,/ดาวน์โหลดไม่ได้/)
  assert.equal(removed,2)
  assert.equal(fetch.mock.callCount(),0)
 }finally{delete globalThis.document}
})
test('Practice host can prepare guest entry without joining automatically and export without carrying a code',()=>{
 const store=new Map(),schedule=planner(places,()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}))
 const venue=places.find(p=>p.id==='thung-sang')
 assert.equal(schedule.act('save',null,{venue:venue.id,sport:'running',party:true,date:event.date,time:event.time,capacity:5}),'ok')
 const [p]=schedule.snapshot(),fields={}
 let click,dialog,download
 const scope={places,schedule,sessions:schedule.snapshot,instant,en:true,tx:(th,en)=>en,title:r=>r.nameEN||r.nameTH,tag:String,escape:String,warning:()=>'',detail(){},
  $:k=>fields[k]??={focus(){}},dialog:s=>dialog=s,downloadCalendar:x=>download=x,document:{addEventListener:(k,f)=>click=f}}
 const section=(s,e)=>html.slice(html.indexOf(s),html.indexOf(e,html.indexOf(s)))
 runInNewContext(section('function calendar(','function filter(')+section('function actionButton','function form(kind'),scope)
 const act=session=>click({target:{closest:()=>({dataset:{row:p.id,session},closest:()=>({querySelector:()=>({})})})}})
 act('manage')
 assert.match(dialog,/try-guest/)
 assert.match(dialog,/Calendar .ics/)
 act('calendar')
 assert.equal(download.kind,'practice')
 assert.ok(!('id' in download||'code' in download))
 act('try-guest')
 assert.equal(fields.inv.value,p.code)
 assert.equal(schedule.snapshot()[0].joined,false)
 fields.guest.onsubmit({preventDefault(){}})
 assert.equal(schedule.snapshot()[0].joined,true)
})
test('Private schedule calendar control passes only public labels, date, time and owner-test status',()=>{
 let payload
 const node=()=>({children:[],append(...args){this.children.push(...args)},replaceChildren(){},setAttribute(){}})
 const list=node(),venue=places.find(p=>p.id==='thung-sang')
 const scope={document:{createElement:node},$:()=>list,instant,en:true,t:(th,en)=>en,find:()=>venue,label:r=>r.nameEN||r.nameTH,sportName:String,actions:{},downloadCalendar:x=>payload=x}
 runInNewContext(club.slice(club.indexOf('function elem('),club.indexOf('function note(')),scope)
 scope.display([{...event,sport:'running',venue:venue.id,host:true,capacity:4,count:1}])
 const btn=list.children[0].children[2].children[0]
 assert.equal(btn.textContent,'Calendar .ics')
 btn.onclick()
 assert.equal(payload.kind,'owner')
 assert.deepEqual(Object.keys(payload).sort(),['date','en','kind','sportName','time','venueName'])
})

test('The calendar button rejects rescheduled or cancelled sessions in another tab without exporting old times',()=>{
 const store=new Map()
 const open=()=>planner(places,()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}))
 const venue=places.find(p=>p.id==='thung-sang')
 const session={venue:venue.id,sport:'running',party:true,date:'2099-12-31',time:'23:45',capacity:4}
 const writer=open()
 assert.equal(writer.act('save',null,session),'ok')
 const [row]=writer.snapshot()
 const check=(schedule,x,expected)=>{
  const status={},button={closest:()=>({querySelector:()=>status})}
  let payload
  const scope={schedule,tx:(th,en)=>en,title:r=>r.nameTH,tag:String,en:true,downloadCalendar:y=>payload=y}
  runInNewContext(html.slice(html.indexOf('function calendar('),html.indexOf('function filter(')),scope)
  scope.calendar(x,venue,button)
  if(expected){
   assert.equal(payload.time,expected)
   assert.equal(payload.date,x.date)
  }else{
   assert.equal(payload,undefined)
   assert.match(status.textContent,/reload/i)
  }
 }
 const first=open()
 check(first,row,'23:45')
 const moved={...session,date:'2100-01-01',time:'00:15'}
 assert.equal(writer.act('save',row.id,moved),'ok')
 const afterEdit=JSON.stringify([...store])
 check(first,row,null)
 assert.equal(JSON.stringify([...store]),afterEdit)
 const fresh=open()
 const [updated]=fresh.snapshot()
 check(fresh,updated,'00:15')
 assert.equal(writer.act('delete',row.id),'ok')
 check(fresh,updated,null)
 assert.deepEqual(open().snapshot(),[])
})

test('Calendar checks ignore unrelated seat changes and fail closed on lost or unreadable persistent data',()=>{
 const store=new Map()
 let blocked=false
 const open=()=>planner(places,()=>({
  getItem(k){if(blocked)throw Error('blocked');return store.get(k)??null},
  setItem:(k,v)=>store.set(k,v)
 }))
 const plan={venue:'thung-sang',sport:'running',party:true,date:'2099-06-30',time:'00:15',capacity:5}
 const writer=open()
 assert.equal(writer.act('save',null,plan),'ok')
 const reader=open(),[row]=reader.snapshot()
 assert.equal(writer.act('join',null,row.code),'ok')
 assert.equal(reader.canExport(row),true)
 assert.equal(reader.canExport({...row,time:'01:00'}),false)
 blocked=true
 assert.equal(reader.canExport(row),false)
 blocked=false
 assert.equal(reader.canExport(row),true)
 const key='mm-match-schedule-v3'
 store.set(key,'{')
 assert.equal(reader.canExport(row),false)
 assert.equal(store.get(key),'{')
 store.delete(key)
 assert.equal(reader.canExport(row),false)
 assert.equal(store.has(key),false)
 const memory=planner(places,()=>{throw Error('unavailable')})
 assert.equal(memory.act('save',null,{...plan,party:false}),'ok')
 assert.equal(memory.temporary,true)
 assert.equal(memory.canExport(memory.snapshot()[0]),true)
})
