import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {journal,bookKey,summary,meter,dayKey} from './public/relay/day/journal.mjs'
function rig(kind='warm'){
 const mem=new Map([['pet','untouched']])
 const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}
 let date=new Date(2026,11,28,12)
 const clock=()=>new Date(date),today=()=>dayKey(date)
 const book=journal(()=>storage,clock)
 const host={},dom={},doc={addEventListener:(n,f)=>dom[n]=f,hidden:false,hasFocus:()=>true,getElementById:()=>null}
 function start(){return meter(kind,{addEventListener:(n,f)=>host[n]=f},doc,book,today)}
 return {book,start,host,doc,dom,mem,today,storage,later:n=>date.setDate(date.getDate()+n),row:()=>book.read().days[today()]}
}
test('Device journal does nothing until opt-in, cleans only its own key, never rewrites damaged data',()=>{
 const r=rig(),m=r.start()
 m.count(600);m.stop();assert.equal(r.mem.size,1)
 assert.equal(r.book.enable(0),false);assert.ok(r.book.enable(240))
 assert.ok(!r.book.add('touch',600,r.today()));assert.ok(!r.book.add('warm',Infinity,r.today()))
 r.host.storage({key:bookKey});m.count(620);m.stop();assert.equal(r.row().warm,620)
 r.mem.set(bookKey,'oops')
 assert.ok(r.book.read().error);assert.ok(!r.book.enable(240));assert.equal(r.mem.get(bookKey),'oops')
 assert.ok(r.book.erase());assert.deepEqual([...r.mem],[['pet','untouched']])
 assert.equal(journal(()=>{throw Error()}).read().error,true)
})
test('No background, suspended, duplicate or inactive timer intervals. Day and settings survive reload',()=>{
 const r=rig()
 r.book.enable(465)
 const log=r.start()
 for(let i=0;i<24;i++)log.count(150)
 log.count(9000);log.count(-300);r.doc.hidden=true;r.dom.visibilitychange();log.count(250)
 assert.equal(r.row().warm,3600);r.doc.hidden=false;r.dom.visibilitychange()
 r.doc.hasFocus=()=>false;log.count(150);r.host.pagehide();assert.equal(r.row().warm,3600)
 assert.equal(r.book.read().goal,465)
 r.later(1);assert.ok(!r.row())
 assert.ok(r.book.enable(240));r.doc.hasFocus=()=>true;log.count(100);log.stop();assert.equal(r.row().warm,100)
 assert.equal(Object.values(r.book.read().days)[1].goal,465)
})
test('Only consecutive usable camera frames within 250 ms count, never calibration, paused or gaps',()=>{
 const r=rig('camera')
 r.book.enable(240)
 const log=r.start()
 for(const [time,ok] of [[0,false],[100,true],[220,true],[260,false],[330,true],[610,true],[720,true]])log.frame(time,ok)
 log.stop();assert.deepEqual(r.row(),{warm:0,camera:230,goal:240})
 log.frame(800,true);log.stop();assert.equal(r.row().camera,230)
 r.book.erase();r.host.storage({key:bookKey});log.frame(0,true);log.frame(50,true);log.stop();assert.ok(!r.book.read().on)
})
test('Calendar retention, goal-relative totals and midnight privacy',()=>{
 const r=rig()
 r.book.enable(240)
 for(let i=0;i<33;i++){r.book.add('camera',5000,r.today());r.later(1)}
 const prev=dayKey(new Date(2026,11,28),32)
 assert.equal(r.book.add('warm',6000,prev),false)
 for(let i=0;i<25;i++)r.book.add('warm',10000,r.today())
 const data=r.book.read(),v=summary(data,new Date(r.today()+'T12:00:00'))
 assert.equal(Object.keys(JSON.parse(r.mem.get(bookKey)).days).length,30)
 assert.equal(v.today.percent,100);assert.equal(v.total,280)
 assert.ok(r.book.enable(600));assert.equal(summary(r.book.read(),new Date(r.today()+'T12:00:00')).today.percent,41)
 assert.deepEqual(Object.keys(r.row()).sort(),['camera','goal','warm'])
})
test('After Class navigation, opt-in storage, static teacher sample and local-only integrations',()=>{
 const read=p=>readFileSync('public/'+p,'utf8'),code=read('relay/day/day.mjs')
 assert.equal(read('index.html'),read('island/index.html'))
 assert.ok(read('island/field.mjs').includes('u.pathname+u.search+u.hash'))
 for(const name of ['Daily Move','Move Together','Move Journal'])assert.ok(!read('index.html').includes(name))
 assert.match(read('relay/day/index.html'),/connect-src 'none'/)
 assert.doesNotMatch(code+read('relay/day/journal.mjs'),/fetch\(|sendBeacon|geolocation|coords|\.earned|transact\(|finishRound|indexedDB/)
 const exportCode=code.split("$('export').onclick")[1].split("$('ready').onchange")[0]
 assert.match(exportCode,/FICTIONAL_SAMPLE_ONLY/)
 assert.doesNotMatch(exportCode,/book\.|storage|summary\(|data\.days/)
 assert.match(read('relay/day/index.html'),/0;url=\//)
 assert.doesNotMatch(read('relay/day/index.html'),/<script/i)
 for(const file of ['relay/warmup-v2/game.js','island/field-motion/app.mjs','relay/warmup.html','island/field-motion/index.html']){
  assert.doesNotMatch(read(file),/journal\.mjs|journalBack|journalClock|notebook\?\./)
 }
})
