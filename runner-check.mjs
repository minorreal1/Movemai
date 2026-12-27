import test from 'node:test'
import assert from 'node:assert/strict'
import {RunnerLive,RunnerPractice} from './public/island/field-motion/runner.mjs'
import {Series} from './public/island/field-motion/rounds.mjs'

// Synthetic normalized coordinates, with face points stripped as in worker.mjs.
function body(n=0,hop=false){
 const p=Array.from({length:33},()=>({}))
 for(const [i,h] of [[11,.30],[23,.55],[25,.73],[27,.92]])for(let j=0;j<2;j++){
  const x=.58-.16*j-(Math.abs(n)===1&&i<=23?n*.085:0)
  let y=h
  if(n===-2&&i<=23)y+=.052
  if(n===2&&hop)y-=.035
  else if(n===2&&j===1&&i>=25)y-=.085
  p[i+j]={x,y,visibility:.99,presence:.99}
 }
 return p
}
function game(hard=false){
 let time=0
 const series=new Series('runner',hard),r=new RunnerLive(series)
 function feed(p,k=1,ms=50){
  let result
  while(k-->0)result=r.input(p,time+=ms)
  return result
 }
 return {r,series,feed}
}
test('All eight obstacles need a neutral return. Both levels finish without jumping, optional hop also works',()=>{
 for(const hard of [false,true])for(const hop of [false,true]){
  const {r,feed,series}=game(hard)
  assert.equal(feed(body(),11).calibration,11/12)
  assert.equal(series.elapsed,0)
  assert.equal(feed(body(),7).armed,true)
  const seen=[]
  for(let i=0;i<8;i++){
   const n=r.target;seen.push(n)
   assert.equal(feed(body(n,hop),8).target,0)
   assert.equal(feed(body(n,hop),10).score,i)
   assert.equal(feed(body(),6).score,i+1)
  }
  assert.deepEqual(seen.sort(),[-1,-1,-2,-2,1,1,2,2])
  assert.ok(r.finished&&series.points>=800)
  assert.equal(feed(body(),10).score,8)
 }
})
test('Tracking loss, stale frames, repeated times and jitter cannot bank an obstacle',()=>{
 const {r,series,feed}=game()
 feed(body(),9)
 assert.equal(feed(body().slice(1)).calibration,0)
 const bad=body();bad[26].presence=.1
 assert.equal(feed(bad).status,'tracking')
 feed(body(),18)
 for(let i=0;i<20;i++){
  feed(body(-1),2);feed(body())
  assert.equal(r.score,0)
 }
 assert.equal(feed(body(-1),6).target,0)
 const before=series.elapsed
 assert.equal(feed(null).status,'tracking')
 assert.equal(feed(body(),1,500).score,0)
 assert.equal(series.elapsed,before)
 feed(body(),6)
 assert.equal(feed(body(-1),2).status,'hold')
 assert.equal(feed(body(-1),10,0).status,'hold')
 assert.equal(feed(body(-1),1,251).status,'neutral')
 feed(body(),8)
 assert.equal(r.score,0)
 r.recenter()
 assert.equal(r.view().calibration,0)
})
test('Practice stays manual, requires each reset, rejects wrong inputs and ends once',()=>{
 const s=new Series('runner'),p=new RunnerPractice(s)
 for(let i=0;i<8;i++){
  const n=p.target
  assert.equal(p.hit(-n),false)
  assert.equal(p.hit(n),true)
  assert.equal(p.target,0);assert.equal(p.score,i)
  assert.equal(p.hit(n),false)
  assert.equal(p.hit(0),true);assert.equal(s.count,i+1)
 }
 assert.ok(p.finished);assert.equal(p.hit(0),false);assert.equal(s.count,8)
})
