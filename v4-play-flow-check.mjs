import test from 'node:test'
import assert from 'node:assert/strict'
import {Series,LiveRound} from './public/island/field-motion/rounds.mjs'

// Landmark fixtures exercise the game rules only, not real device recognition.
function pose(shift=0,step=0){
 const p=Array.from({length:33},()=>({}))
 for(const [i,y] of [[11,.3],[15,.45],[23,.55],[25,.73],[27,.92]]){
  p[i]={x:1-(.42+(i===27?step:shift)),y,visibility:.96}
  p[i+1]={x:1-(.58+(i===27?0:shift)),y,visibility:.96}
 }
 return p
}
function run(id,hard=false){
 const series=new Series(id,hard),round=new LiveRound(id,series)
 let clock=0
 function feed(p,n=1,ms=50){
  let result
  while(n-->0)result=round.input(p,clock+=ms)
  return result
 }
 return {round,series,feed}
}
test('Body games show calibration on first valid frame, after a lost frame and on recenter',()=>{
 for(const id of ['relay','lift','bloom','skyline']){
  const {feed,round,series}=run(id)
  assert.equal(feed(pose()).status,'calibrate',id)
  assert.equal(feed(pose(),5).calibration,.5)
  assert.equal(feed(null).status,'tracking')
  assert.equal(feed(pose()).calibration,1/12)
  assert.equal(feed(pose()).status,'calibrate')
  assert.equal(feed(pose(),10).status,'neutral')
  assert.equal(series.elapsed,0)
  round.recenter()
  assert.equal(feed(pose()).status,'calibrate')
 }
})
test('Skyline challenge waits for steady feet, requires a step and cancels holds on tracking loss',()=>{
 const {feed,series,round}=run('skyline',true)
 feed(pose(),11)
 const wobble=feed(pose(0,-.06))
 assert.equal(wobble.status,'calibrate')
 assert.equal(wobble.calibration,1/12)
 assert.equal(round.baseline,null)
 assert.equal(feed(pose(),12).status,'neutral')
 assert.equal(feed(pose(),6).armed,true)
 assert.equal(feed(pose(-.09),10).score,0)
 assert.equal(feed(pose(-.09,-.06),5).status,'hold')
 const lost=pose(-.09,-.06)
 lost[27].visibility=.2
 const t=series.elapsed
 assert.equal(feed(lost,8).status,'tracking')
 assert.equal(series.elapsed,t)
 assert.equal(feed(pose(-.09,-.06),12).score,0)
 assert.ok(feed(pose(),6).armed)
 assert.equal(feed(pose(-.09,-.06),10).score,1)
 assert.equal(series.count,1)
})
