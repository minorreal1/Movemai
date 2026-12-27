import test from 'node:test'
import assert from 'node:assert/strict'
import {Series} from './public/island/field-motion/rounds.mjs'
import {CourtLive,CourtPractice} from './public/island/field-motion/court.mjs'

// Landmark-level fixtures only. These cannot validate real camera accuracy.
function frame(side=null,{shift=side*.09,reach=side,foot=side}={}){
 const raw=Array.from({length:33},()=>({}))
 function mark(i,x,y){raw[i]={x:1-x,y,visibility:.96,presence:1}}
 for(const sign of [-1,1]){
  const n=sign===-1?0:1
  mark(11+n,.5+shift+sign*.09,.31)
  mark(23+n,.5+shift+sign*.075,.56)
  mark(27+n,.5+sign*.09+(sign===foot?foot*.075:0),.92)
  mark(15+n,.5+shift+sign*(reach===sign?.18:.1),reach===0?.20:reach===sign?.34:.49)
 }
 return raw
}
function run(hard=false){
 const series=new Series('court',hard),live=new CourtLive(series)
 let t=0
 function feed(p,n=1,step=50){
  while(n-->0)live.input(p,t+=step)
  assert.ok(live.hold>=0&&live.hold<=1)
  assert.ok(Math.abs(live.lane)<=1)
  return live.view()
 }
 const home=()=>feed(frame(),6)
 return {live,series,feed,home}
}
for(const hard of [false,true])test('Court '+(hard?'challenge':'relaxed')+' mirrors all eight cues and scores only after neutral return',()=>{
 const {feed,live,series,home}=run(hard),manual=new CourtPractice(new Series('court',hard))
 assert.equal(feed(frame(),12).status,'neutral')
 assert.ok(home().armed)
 const seen=new Set()
 for(let i=0;i<8;i++){
  const side=live.target
  seen.add(side)
  assert.equal(side,manual.target)
  assert.equal(manual.hit(side===0?1:0),false)
  assert.ok(manual.hit(side))
  const active=feed(frame(side),3)
  assert.ok(active.hold>0&&active.hold<1)
  assert.equal(Math.sign(active.lane),side)
  const pending=feed(frame(side),7)
  assert.equal(pending.status,'neutral')
  assert.equal(pending.step,1)
  assert.equal(pending.target,0)
  assert.equal(pending.score,i)
  assert.equal(manual.step,1)
  assert.equal(manual.score,i)
  assert.equal(manual.hit(1),false)
  assert.ok(manual.hit(0))
  assert.equal(home().score,i+1)
  assert.equal(live.score,manual.score)
 }
 assert.equal(seen.size,3)
 assert.equal(live.view().status,'complete')
 assert.equal(manual.hit(0),false)
 assert.equal(feed(frame(-1),20).score,8)
 assert.equal(series.points,1200)
})
test('Court rejects torso-only, reach-only, opposite wrist, stationary feet in challenge, and one-hand blocks',()=>{
 for(const hard of [true,false]){
  const {feed,live,home}=run(hard)
  feed(frame(),18)
  while(live.target!==0){
   const d=live.target
   for(const bad of [{reach:null},{shift:0},{reach:-d},...hard?[{foot:null}]:[]]){
    assert.equal(feed(frame(d,bad),9).step,0)
    home()
   }
   feed(frame(d),9)
   assert.equal(live.step,1)
   home()
  }
  const one=frame(0)
  one[15].y=.45
  assert.equal(feed(one,12).step,0)
 }
})
test('Missing ankles, stale inference, out-of-order data and occlusion never complete partial moves',()=>{
 const {feed,live,series,home}=run(true)
 const hidden=frame()
 hidden[28].presence=.3
 assert.equal(feed(frame(),6).calibration,.5)
 assert.equal(feed(hidden).status,'tracking')
 assert.equal(feed(frame()).calibration,1/12)
 feed(frame(),17)
 const move=frame(live.target)
 feed(move,4)
 const t=series.elapsed
 assert.equal(feed(hidden,7).status,'tracking')
 assert.equal(series.elapsed,t)
 assert.equal(feed(move,8).step,0)
 home()
 feed(move,9)
 assert.equal(live.step,1)
 assert.equal(feed(frame(),1,300).step,0)
 assert.equal(home().score,0)
 feed(move,9)
 assert.equal(live.input(frame(),live.time-100).step,1)
 live.pause()
 assert.equal(home().score,0)
 live.recenter()
 assert.equal(feed(frame(),2).calibration,2/12)
})
