import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,estimate,region,durations,breaks} from './public/relay/warmup-v2/options.mjs'
import {decode} from './public/relay/warmup-v2/checkpoint.mjs'
const read=name=>readFileSync('public/relay/warmup-v2/'+name)
const data=JSON.parse(read('routine-data.json'))
test('16 sport sequences, all durations, rests, speeds and drafts, including v1',()=>{
 assert.equal(data.sports.length,16)
 const combinations=new Set()
 for(const s of data.sports){
  assert.ok(s.source?.url?.startsWith('https://'),s.id)
  for(const duration of durations){
   const steps=plan(data,s,duration,2)
   const n=steps.length
   combinations.add(steps.map(m=>m.id).join(','))
   assert.ok(n>=5 && n<=9)
   assert.equal(steps[0].id,'march')
   assert.equal(new Set(steps.map(m=>m.id)).size,n)
   assert.equal(steps.reduce((t,m)=>t+m.seconds,0),duration)
   for(const m of steps)assert.ok(m.seconds>0&&m.cueTH&&m.cueEN&&region(m.id)?.length===2)
   for(const rest of breaks)for(const pace of [.5,1,2]){
    assert.equal(estimate(duration,rest,n),duration+rest*(n-1))
    const draft={sport:s.id,edition:2,duration,rest,pace,index:n-1,left:steps.map(m=>m.seconds*1000),breakMs:0}
    const restore=draft=>decode(JSON.stringify({draft}),data).draft
    assert.deepEqual(restore(draft),draft)
    assert.equal(restore({...draft,edition:3}),null)
    assert.equal(restore({...draft,left:draft.left.slice(1)}),null)
    const legacy={sport:s.id,duration,rest,pace:1,index:7,left:plan(data,s,duration).map(m=>m.seconds*1000),breakMs:0}
    assert.deepEqual(restore(legacy),legacy)
   }
  }
 }
 assert.equal(combinations.size,16)
})
for(const name of ['coach','coach-f'])test(name+' has a skin and all 13 named motion clips',()=>{
 const b=read(name+'.glb')
 assert.equal(b.toString('ascii',0,4),'glTF')
 assert.equal(b.readUInt32LE(8),b.length)
 const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 assert.ok(gltf.skins[0].joints.length>10&&gltf.images.length>=3)
 assert.deepEqual(gltf.animations.map(a=>a.name).sort(),data.motions.map(m=>m.id).sort())
 for(const a of gltf.animations){
  assert.ok(a.channels.length>10)
  for(const s of a.samplers){
   const i=gltf.accessors[s.input],o=gltf.accessors[s.output]
   assert.ok(i.count>1&&i.count===o.count&&i.max[0]>0)
  }
 }
})

import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import * as controls from './public/relay/warmup-v2/options.mjs'

test('both silent video sets follow their 13 skeletal clips at identical durations',()=>{
 const male=JSON.parse(read('motion-render-manifest.json')).clips
 const female=JSON.parse(read('female-render-manifest.json')).clips
 const digest=asset=>createHash('sha256').update(readFileSync('public/'+asset)).digest('hex')
 assert.deepEqual(Object.keys(female).sort(),data.motions.map(m=>m.id).sort())
 for(const m of data.motions){
  const a=male[m.id],b=female[m.id]
  assert.equal(b.fps,24)
  assert.equal(b.frames,a.frames)
  assert.equal(b.durationSeconds,a.durationSeconds)
  assert.equal(b.silent,true)
  assert.equal(b.video,'relay/warmup-v2/motions-f/'+m.id+'.mp4')
  assert.equal(b.poster,'relay/warmup-v2/motions-f/'+m.id+'.webp')
  assert.notEqual(b.videoSha256,a.videoSha256)
  assert.equal(digest(b.video),b.videoSha256)
  assert.equal(digest(b.poster),b.posterSha256)
 }
})

function coachHarness(saved=new Map()){
 let now=0,tick
 class Element{
  style={setProperty(){}};parentNode={style:this.style};firstChild={};dataset={}
  options=[];children=[];paused=true;currentTime=0;duration=1.8
  setAttribute(){} addEventListener(){} focus(){}
  replaceChildren(...children){this.children=children}
  querySelectorAll(){return []}
  querySelector(){return null}
  click(){return this.onclick()}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
  load(){this.currentTime=0}
 }
 const html=readFileSync('public/relay/warmup.html','utf8')
 const ui=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element()]))
 for(const id of ['pace','duration','rest','coach','changeCoach'])ui[id].options=[{},{},{}]
 const document={documentElement:{},getElementById:k=>ui[k],createElement:()=>new Element(),querySelector:()=>new Element(),addEventListener(){}}
 const localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
 const src=(read('checkpoint.mjs')+'\n'+read('game.js')).replace(/^import .*$/gm,'').replace(/^export /gm,'')
 const context={timerRates:{},offer:()=>"",timerTicket:()=>null,finishTimers:()=>null,receipt:()=>"",...controls,localStorage,document,URLSearchParams,location:{search:'?lang=en'},
  window:{confirm:()=>true,addEventListener(){}},scrollTo(){},performance:{now:()=>now},matchMedia:()=>({matches:false}),
  setInterval(f){tick=f;return 1},clearInterval(){tick=null}}
 runInNewContext(src,context)
 return {ui,saved,advance(ms){now+=ms;tick?.()}}
}
test('changing coach keeps playback, speed, clock and choice even when the 3D renderer is unavailable',async()=>{
 const app=coachHarness(),f=app.ui,v=f.knownClip
 f.coach.value='female'
 f.coach.onchange()
 f.sports.children[0].click()
 v.onloadeddata()
 assert.match(v.src,/motions-f\/march.mp4$/)
 assert.equal(f.mediaLabel.textContent,'Video · Female coach')
 assert.equal(v.hidden,false)
 await f.orbit.click() // VM has no WebGL renderer or dynamic module loader
 assert.equal(v.hidden,false)
 assert.equal(f.mediaLabel.textContent,'Video · Female coach')
 assert.match(f.studioNote.textContent,/3D unavailable/)
 f.rate.click()
 f.start.click()
 app.advance(10000)
 assert.equal(f.time.textContent,'02:50')
 v.currentTime=.6
 f.changeCoach.value='male';f.changeCoach.onchange();v.onloadeddata()
 assert.match(v.src,/motions\/march.mp4$/)
 assert.equal(v.currentTime,.6)
 assert.equal(v.paused,false)
 assert.equal(v.playbackRate,.5)
 assert.equal(f.mediaLabel.textContent,'Video · Male coach')
 app.advance(10000)
 assert.equal(f.time.textContent,'02:40')
 f.rate.click()
 f.changeCoach.value='female';f.changeCoach.onchange();v.onloadeddata()
 assert.equal(v.playbackRate,2)
 assert.equal(v.currentTime,.6)
 app.advance(5000)
 assert.equal(f.time.textContent,'02:35')
 assert.equal(coachHarness(app.saved).ui.coach.value,'female')
})

test('controller resolves 13 valid poster and video pairs per coach across all sport screens',()=>{
 for(const sex of ['male','female']){
  const manifest=JSON.parse(read(sex==='male'?'motion-render-manifest.json':'female-render-manifest.json')).clips
  const tested=new Set()
  for(const [i,s] of data.sports.entries()){
   const {ui:f}=coachHarness(new Map([['mm-prompt-coach',sex]]))
   f.sports.children[i].click()
   const steps=plan(data,s,465,2)
   for(const [step,m] of steps.entries()){
    if(step)f.next.click()
    const clip=f.knownClip,ref=manifest[m.id]
    assert.equal(clip.src,'/'+ref.video)
    assert.equal(clip.poster,'/'+ref.poster)
    clip.onloadeddata()
    assert.equal(clip.hidden,false)
    tested.add(m.id)
   }
  }
  assert.equal(tested.size,13)
 }
})
