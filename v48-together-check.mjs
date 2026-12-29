import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {clean,instant,planner,storeKey} from './public/relay/match-schedule.mjs'

const places=JSON.parse(readFileSync('public/relay/venues.json'))
const html=readFileSync('public/relay/match.html','utf8')
const group={venue:'kku-basket4',sport:'basketball',date:'2099-10-01',time:'15:00',capacity:3,party:true}
function memory(){
  const map=new Map()
  return ()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)})
}

test('Local headcount keeps legacy host and practice guest separate, bounded and removable',()=>{
  const store=memory()
  const legacy={...group,joined:true,id:'legacy',code:'A1B2C3D4'}
  store().setItem(storeKey,JSON.stringify([legacy]))
  const db=planner(places,store)
  assert.equal(db.occupied(db.snapshot()[0]),2)
  assert.equal(db.act('drop-seat',legacy.id),'empty')
  assert.equal(db.act('add-seat',legacy.id),'ok')
  assert.equal(db.act('add-seat',legacy.id),'full')
  assert.equal(db.act('save',legacy.id,{...group,capacity:2}),'occupied')
  assert.equal(db.act('leave',legacy.id),'ok')
  assert.equal(db.act('add-seat',legacy.id),'ok')
  assert.equal(db.act('join',null,legacy.code),'full')
  assert.equal(db.act('lock',legacy.id),'ok')
  assert.equal(db.act('drop-seat',legacy.id),'ok')
  assert.equal(db.act('add-seat',legacy.id),'closed')
  assert.equal(db.act('save',legacy.id,{...group,capacity:2}),'ok')
  const again=planner(places,store)
  assert.equal(again.snapshot()[0].guests,1)
  assert.equal(again.snapshot()[0].code,legacy.code)
  assert.equal(again.act('delete',legacy.id),'ok')
  assert.equal(again.act('add-seat',legacy.id),'expired')
  assert.deepEqual(planner(places,store).snapshot(),[])
})

test('No identity fields or counts in private plans, no stale overwrite or unsafe counts',()=>{
  for(const guests of [null,99,'2',-1,1.5,NaN]){
    const [x]=clean([{...group,guests,names:['ignore'],coords:{}}],places)
    assert.equal(x.guests,0)
    assert.ok(!('coords' in x||'names' in x))
  }
  const store=memory(),a=planner(places,store)
  a.act('save',null,{...group,party:false,guests:1})
  const [plan]=a.snapshot()
  assert.equal(a.act('add-seat',plan.id),'invalid')
  assert.ok(!('guests' in plan))
  a.act('save',null,group)
  const b=planner(places,store),{id}=a.snapshot().find(x=>x.party)
  assert.equal(a.act('add-seat',id),'ok')
  assert.equal(b.act('add-seat',id),'stale')
  assert.equal(planner(places,store).snapshot().find(x=>x.party).guests,1)
})

test('Retired link returns to map. Existing local plans retain counts and cancellation without creating new seats',async()=>{
  const schedule=planner(places,memory())
  const nodes={},$=id=>nodes[id]??={querySelector:()=>null}
  let htmlOut,click,confirmCancel=false,picker=false
  const scope={places,schedule,instant,en:true,tx:(th,en)=>scope.en?en:th,title:r=>r.nameTH,tag:String,
    escape:String,warning:()=>'',detail(){},labels(){},reset(){},planner:()=>schedule,requestedVenue:null,
    $,D:(id,text)=>$(id).textContent=text,dialog:s=>htmlOut=s,document:{addEventListener:(k,f)=>click=f},
    location:{hash:'#together'},fetch:async()=>({ok:true,json:async()=>places}),
    confirm:()=>confirmCancel,createAtVenue(){picker=true}}
  const section=(s,e)=>html.slice(html.indexOf(s),html.indexOf(e,html.indexOf(s)))
  runInNewContext(section('const sessions=','function form(kind'),scope)
  await runInNewContext(section("fetch('/relay/venues.json')",'</script>'),scope)
  assert.equal(htmlOut,undefined)
  scope.showAgenda()
  assert.match(htmlOut,/id="local-agenda"/)
  assert.match(htmlOut,/Choose a venue for a group/)
  const act=(session,row)=>click({target:{closest:()=>({dataset:{session,row},closest:()=>null})}})
  act('new-party')
  assert.ok(picker)
  schedule.act('save',null,group)
  const {id}=schedule.snapshot()[0]
  act('manage',id)
  assert.match(htmlOut,/1\/3 · 2 open/)
  assert.doesNotMatch(htmlOut,/add-seat|Move Together/)
  act('add-seat',id)
  assert.equal(schedule.snapshot()[0].guests||0,0)
  // Simulate an owner opening a v4.8 plan with two guests.
  schedule.act('add-seat',id)
  schedule.act('add-seat',id)
  scope.en=false
  act('manage',id)
  assert.match(htmlOut,/3\/3 · เต็มแล้ว/)
  assert.doesNotMatch(htmlOut,/data-session="add-seat"/)
  assert.match(htmlOut,/data-session="drop-seat"/)
  assert.doesNotMatch(htmlOut,/try-guest/)
  act('delete',id)
  assert.equal(schedule.snapshot().length,1)
  confirmCancel=true
  act('delete',id)
  assert.equal(schedule.snapshot().length,0)
  assert.match(htmlOut,/เลือกสนามเพื่อตั้งกลุ่ม/)
})
