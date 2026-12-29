import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as options from './public/relay/warmup-v2/options.mjs'
import * as journal from './public/relay/warmup-v2/checkpoint.mjs'
const read=path=>readFileSync('public/relay/'+path,'utf8')
const source=(read('warmup-v2/checkpoint.mjs')+'\n'+read('warmup-v2/game.js')).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const data=JSON.parse(read('warmup-v2/routine-data.json'))
function open(storage=new Map(),blocked=false){
 let clock=0,serial=0,plays=0
 const jobs=new Map(),listeners={}
 class Node {
  style={setProperty(){}};dataset={};firstChild={};parentNode={style:this.style}
  children=[];options=[];paused=true;hidden=false
  setAttribute(){}
  replaceChildren(...nodes){this.children=nodes}
  addEventListener(){}
  querySelectorAll(){return []}
  querySelector(){return null}
  focus(){}
  pause(){this.paused=true}
  play(){plays++;this.paused=false;return Promise.resolve()}
  load(){}
  click(){this.onclick()}
 }
 const fields=Object.fromEntries(Array.from(read('warmup.html').matchAll(/\bid="([^"]+)"/g),m=>[m[1],new Node()]))
 fields.pace.options=[{},{}]
 fields.rest.options=['0','15','30'].map(value=>({value}))
 const on=(type,cb)=>{listeners[type]=cb}
 const document={hidden:false,documentElement:{},getElementById:k=>fields[k],createElement:()=>new Node(),querySelector:()=>new Node(),addEventListener:on}
 const window={addEventListener:on,confirm:()=>true}
 const sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>{if(blocked)throw Error('quota');storage.set(k,v)}}
 runInNewContext(source,{timerRates:{},offer:()=>"",timerTicket:()=>null,finishTimers:()=>null,receipt:()=>"",...options,URLSearchParams,document,window,sessionStorage,location:{search:'?lang=en'},scrollTo(){},
  matchMedia:()=>({matches:false}),performance:{now:()=>clock},setInterval(fn){jobs.set(++serial,fn);return serial},clearInterval(i){jobs.delete(i)}
 })
 return {ui:fields,storage,jobs,hide(){document.hidden=true;listeners.visibilitychange()},back(){listeners.pagehide();listeners.pageshow({persisted:true})},
  jump(ms){clock+=ms;for(const fn of [...jobs.values()])fn()},plays:()=>plays}
}
test('real game handlers: cadence-independent active countdown, skip, back, interruption and explicit reload',()=>{
 const a=open(),f=a.ui
 f.rest.value='15';f.rest.onchange()
 f.sports.children[0].click()
 assert.equal(f.time.textContent,'03:00')
 f.start.click();a.jump(18625)
 assert.equal(f.time.textContent,'02:42')
 f.rate.click();assert.equal(f.rate.textContent,'0.5×')
 f.next.click();assert.equal(f.time.textContent,'00:45')
 f.prev.click();assert.equal(f.time.textContent,'02:42')
 f.start.click();a.jump(2375);a.hide();a.jump(900000)
 assert.equal(f.time.textContent,'02:39')
 assert.equal(a.jobs.size,0)
 const b=open(a.storage),r=b.ui
 assert.equal(r.resumeCard.hidden,false);r.resume.click()
 assert.equal(r.time.textContent,'02:39')
 assert.equal(b.plays(),0);assert.equal(b.jobs.size,0)
 assert.equal(r.rate.textContent,'0.5×')
 r.start.click();b.jump(159000)
 assert.equal(r.stepsDone.textContent,'1/8 timers complete')
 assert.equal(r.breakClock.textContent,'Rest 00:15')
 b.jump(5250);b.back();b.jump(70000)
 assert.equal(r.breakClock.textContent,'Rest 00:10')
 assert.equal(b.jobs.size,0)
 r.return.click();r.resume.click()
 assert.equal(r.restToggle.textContent,'Resume rest')
 r.restToggle.click();b.jump(9750)
 assert.equal(r.breakBar.hidden,true)
 r.restart.click()
 assert.equal(r.stepsDone.textContent,'0/8 timers complete')
 assert.equal(r.activeLeft.textContent,'Active time left 07:45')
})
test('all 8 timers can complete, clear the resume card and retain tab choices',()=>{
 const a=open(),f=a.ui
 f.duration.value='240';f.duration.onchange()
 f.sports.children[1].click()
 for(let i=0;i<8;i++){
  f.start.click();a.jump(180000)
  assert.equal(f.stepsDone.textContent,(i+1)+'/8 timers complete')
  if(i<7)f.start.click()
 }
 assert.equal(f.activeLeft.textContent,'Active time left 00:00')
 f.start.click()
 assert.equal(f.resumeCard.hidden,true)
 assert.equal(open(a.storage).ui.duration.value,'240')
})
test('invalid saves are ignored, quota failure leaves timers playable',()=>{
 const raw={sport:'football',...journal.defaults,index:0,left:Array(8).fill(1000),breakMs:0}
 for(const changes of [{index:-1},{pace:0},{rest:90},{duration:NaN},{sport:'bogus'},{left:[0]},{left:Array(8).fill(999999)},{breakMs:10000}]){
  assert.equal(journal.decode(JSON.stringify({draft:{...raw,...changes}}),data).draft,null)
 }
 assert.equal(journal.decode('broken',data).draft,null)
 const a=open(new Map(),true)
 a.ui.sports.children[0].click();a.ui.start.click();a.jump(5000)
 assert.equal(a.ui.storageNotice.hidden,false)
 assert.equal(a.ui.time.textContent,'02:55')
})
