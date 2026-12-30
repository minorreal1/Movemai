import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import * as options from './public/relay/warmup-v2/options.mjs'
import * as session from './public/relay/warmup-v2/checkpoint.mjs'
const read=path=>readFileSync('public/relay/'+path,'utf8')
const data=JSON.parse(read('warmup-v2/routine-data.json'))
const source=read('warmup-v2/game.js').replace(/^import .*$/gm,'')
function launch(lang='en',overrides={}){
 let now=0,focused
 const timers=new Set(),events={}
 class El {
  style={setProperty(){}};dataset={};firstChild={};parentNode={style:this.style}
  options=[{},{},{}];paused=true;children=[];duration=1.8;currentTime=0
  setAttribute(k,v){this[k]=v}
  replaceChildren(...nodes){this.children=nodes}
  addEventListener(){} querySelectorAll(){return []} querySelector(){return null}
  focus(){focused=this} pause(){this.paused=true}
  play(){this.paused=false;return Promise.resolve()}
  load(){} click(){if(!this.disabled)this.onclick()}
 }
 const ui=Object.fromEntries([...read('warmup.html').matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new El()]))
 const document={documentElement:{},getElementById:k=>ui[k],createElement:()=>new El(),querySelector:()=>new El(),addEventListener:(k,f)=>events[k]=f}
 runInNewContext(source,{timerRates:{},offer:()=>"",timerTicket:()=>null,finishTimers:()=>null,receipt:()=>"",...options,...session,URLSearchParams,document,window:{addEventListener(){},confirm:()=>true},location:{search:'?lang='+lang},scrollTo(){},matchMedia:()=>({matches:false}),performance:{now:()=>now},setInterval(f){timers.add(f);return f},clearInterval(f){timers.delete(f)},...overrides})
 return {ui,advance(ms){now+=ms;for(const f of [...timers])f()},hide(){document.hidden=true;events.visibilitychange()},focus:()=>focused}
}
test('Next, primary action and progress shortcuts cannot silently discard a running or paused rest',()=>{
 const app=launch(),f=app.ui
 f.rest.value='15';f.sports.children[0].click()
 f.start.click();app.advance(180000)
 assert.equal(f.breakClock.textContent,'Rest 00:15')
 f.start.click();f.next.click();f.steps.children[2].click()
 assert.equal(app.focus(),f.restToggle)
 assert.equal(f.progressText.textContent,'01/08')
 app.advance(5000);assert.equal(f.breakClock.textContent,'Rest 00:10')
 app.hide();app.advance(40000);f.progress.children[3].click()
 assert.equal(f.breakClock.textContent,'Rest 00:10')
 assert.equal(f.progressText.textContent,'01/08')
 f.skipBreak.click();f.next.click();assert.equal(f.progressText.textContent,'02/08')
 f.start.click();app.advance(45000);app.advance(15000)
 assert.equal(f.breakBar.hidden,true);f.start.click();assert.equal(f.progressText.textContent,'03/08')
})
test('2× review stays manual with a readable speed, 1× clock and independent demo',()=>{
 const app=launch(),f=app.ui,v=f.knownClip
 f.pace.value='2';f.sports.children[0].click();v.onloadeddata()
 assert.match(f.rate['aria-label'],/2×/)
 assert.equal(f.rate.dataset.review,'true')
 assert.match(f.status.textContent,/2×/)
 f.start.click();app.advance(5000);assert.equal(v.paused,true)
 assert.equal(f.time.textContent,'02:55')
 f.motionToggle.click();assert.equal(v.playbackRate,2);assert.equal(v.paused,false)
 f.rate.click();assert.doesNotMatch(f.status.textContent,/2×/)
 assert.equal(f.rate.dataset.review,'false')
 app.advance(5000);assert.equal(f.time.textContent,'02:50')
})
test('Each motion has a distinct beginner option in both languages across all 16 sports',()=>{
 for(const lang of ['en','th']){
  const notes=new Map()
  for(const [i,s] of data.sports.entries()){
   const {ui:f}=launch(lang)
   f.sports.children[i].click()
   for(const [j,m] of options.plan(data,s,465,2).entries()){
    if(j)f.next.click()
    assert.equal(f.cue.textContent,lang==='en'?m.cueEN:m.cueTH)
    assert.match(f.formNote.textContent,lang==='en'?/Stop for pain or dizziness/:/หยุดเมื่อเจ็บหรือเวียนหัว/)
    notes.set(m.id,f.formNote.textContent)
   }
  }
  assert.equal(new Set(notes.values()).size,13)
 }
})
test('The last progress target opens the final exercise without granting completion for any sport',()=>{
 for(const lang of ['en','th'])for(const [i,s] of data.sports.entries()){
  const {ui:f}=launch(lang)
  f.sports.children[i].click()
  const count=options.plan(data,s,465,2).length
  const buttons=f.progress.children
  assert.equal(buttons.length,count)
  assert.equal(buttons[0]['aria-current'],'step')
  buttons.at(-1).click()
  assert.equal(f.progress.children.at(-1)['aria-current'],'step')
  assert.equal(f.progressText.textContent,('0'+count).slice(-2)+'/'+('0'+count).slice(-2))
  assert.ok(f.progress.children.every(b=>b.className!=='done'))
  f.progress.children[0].click()
  assert.equal(f.progress.children[0]['aria-current'],'step')
 }
})

test('A failed warm-up save retains completed timers, reuses the ticket and stops on settlement',()=>{
 for(const terminal of ['ok','duplicate','cap']){
  const ticket={uuid:'12345678-1111-2222-3333-123456789abc',buddy:'milo',trial:false}
  let raw=null,calls=0
  const overrides={
   readSession:data=>session.decode(raw,data),
   saveSession:(settings,draft)=>{raw=JSON.stringify({settings,draft});return true},
   timerTicket:()=>ticket,
   finishTimers:(key,seconds,left)=>{
    assert.deepEqual({...key},ticket)
    assert.equal(seconds,240)
    assert.ok(left.every(ms=>ms===0))
    return ++calls===1?{ok:false,code:'save'}:{ok:terminal==='ok',code:terminal}
   },
   receipt:r=>r.code
  }
  const app=launch('en',overrides),f=app.ui
  f.duration.value='240';f.sports.children[0].click()
  for(let i=0;i<f.steps.children.length;i++){
   f.start.click();app.advance(240000)
   if(i+1<f.steps.children.length)f.start.click()
  }
  assert.equal(calls,0)
  f.start.click()
  assert.equal(calls,1)
  assert.equal(f.arena.hidden,false)
  assert.match(f.start.textContent,/Retry/)
  assert.match(f.status.textContent,/storage/)
  assert.deepEqual(JSON.parse(raw).draft.roundKey,ticket)
  app.hide()
  const restored=launch('en',overrides),g=restored.ui
  assert.equal(g.resumeCard.hidden,false)
  assert.match(g.resume.textContent,/save/i)
  g.resume.click()
  assert.equal(calls,1)
  assert.match(g.start.textContent,/Retry/)
  g.start.click();g.start.click()
  assert.equal(calls,2)
  assert.equal(g.resumeCard.hidden,true)
  assert.equal(JSON.parse(raw).draft,null)
  assert.equal(restored.focus(),g.pitch)
  assert.ok(g.pitch.textContent.endsWith(terminal))
 }
})
