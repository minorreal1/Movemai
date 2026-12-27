import test from 'node:test'
import assert from 'node:assert/strict'
import {PalmRound,TouchRound,TrackingStats,MotionRound,games} from './public/island/field-motion/engine.mjs'
function palm(x=.5,y=.5) {
 const h=Array.from({length:21},()=>({x:1-x,y}))
 h[5].x-=.05;h[17].x+=.05
 return h
}
function run(hard=false){
 let clock=0
 const game=new PalmRound(hard)
 const feed=(x,y=.5,step=40)=>game.input(palm(x,y),clock+=step)
 const reset=()=>{for(let i=0;i<6;i++)feed(.5)}
 const sweep=(direction,y=.5)=>{for(let i=1;i<=4;i++)feed(.5+.04*i*direction,y)}
 for(let n=0;n<12;n++)feed(.5)
 reset()
 return {game,feed,reset,sweep}
}
test('Mirrored hand sweeps require neutral and reject wrong direction',()=>{
 const {game,reset,sweep}=run()
 sweep(1);assert.equal(game.score,0)
 reset();sweep(-1);assert.equal(game.score,1)
 sweep(1);assert.equal(game.score,1)
})
test('Tracking loss, jump and stale hand sample all disarm',()=>{
 for(const glitch of ['lost','jump','stale','malformed']){
  const {game,feed}=run()
  feed(.45)
  if(glitch==='jump')feed(.24)
  if(glitch==='lost')game.input(null,game.last+1)
  if(glitch==='stale')feed(.4,.5,260)
  if(glitch==='malformed')game.input(palm().slice(0,20),game.last+1)
  feed(.33)
  assert.equal(game.score,0)
  assert.equal(game.armed,false)
 }
})
test('Orbit challenge narrows strike tolerance without requiring faster movement',()=>{
 for(const hard of [false,true]){
  const {game,sweep}=run(hard)
  sweep(-1,.61)
  assert.equal(game.score,hard?0:1)
 }
})
test('Hand challenge can finish, stale inputs cannot extend score',()=>{
 const {game,reset,sweep}=run(true)
 for(let i=0;i<8;i++){reset();sweep(game.target);assert.equal(game.score,i+1)}
 assert.ok(game.finished)
 reset();sweep(1);assert.equal(game.score,8)
})
test('Practice always offers reachable actions, challenge sequences match camera cues',()=>{
 for(const {id} of games){
  const manual=new TouchRound(id,true)
  const camera=id==='orbit'?new PalmRound(true):new MotionRound(id,{hard:true})
  for(let i=0;i<8;i++){
   camera.score=i
   if(['skyline','relay','orbit'].includes(id))assert.equal(manual.target,camera.target)
   assert.ok(manual.hit(manual.target))
   if(manual.step)assert.ok(manual.hit(manual.target))
   assert.equal(manual.score,i+1)
  }
 }
})
test('Latency uses nearest rank, stale inference and no target excluded from valid updates',()=>{
 const m=new TrackingStats()
 for(let i=0;i<20;i++)m.record(i*50,i*50+25,true)
 m.record(1000,1300,true)
 m.record(1300,1325,false)
 assert.deepEqual(m.report(1325),{hz:15,p95:25,skipped:0,stale:1})
 assert.equal(m.report(5000).hz,0)
 for(let i=0;i<140;i++)m.record(5000+i*50,5010+i*50,true)
 assert.equal(m.values.length,120)
 assert.equal(m.report(12000).p95,10)
})
