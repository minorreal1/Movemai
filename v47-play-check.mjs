import test from 'node:test'
import assert from 'node:assert/strict'
import {Series,LiveRound} from './public/island/field-motion/rounds.mjs'
import {CourtLive} from './public/island/field-motion/court.mjs'
import {RunnerLive} from './public/island/field-motion/runner.mjs'
import {arena} from './public/island/field-motion/arena.mjs'
import {framingFor,missingPair,trackFrame,badge} from './public/island/field-motion/framing.mjs'

// Synthetic detector results only. No camera, real permissions or saved landmarks.
function fixture(id){
 if(id==='orbit')return Array.from({length:21},(_,i)=>({x:i===5?.42:.5,y:.5}))
 const p=Array.from({length:33},()=>({}))
 for(const [i,y] of [[11,.3],[15,.5],[23,.55],[25,.73],[27,.92]]){
  p[i]={x:.42,y,visibility:.93}
  p[i+1]={x:.58,y,visibility:.93}
 }
 return p
}
const ids=['runner','orbit','court','bloom','lift','relay','skyline']
function game(id,hard){
 const series=new Series(id,hard)
 return id==='runner'?new RunnerLive(series):id==='court'?new CourtLive(series):new LiveRound(id,series)
}
test('Setup guides and missing-joint hints match actual required body pairs at both levels',()=>{
 for(const id of ids)for(const hard of [false,true]){
  const frame=framingFor(id,hard)
  if(id==='orbit'){assert.equal(frame,'palm');continue}
  for(const [i,pair] of [[11,'shoulders'],[23,'hips'],[15,'wrists'],[25,'knees'],[27,'ankles']]){
   const p=fixture(id)
   p[i].visibility=.4
   const missing=game(id,hard).input(p,50).status==='tracking'
   assert.equal(missingPair(id,hard,p),missing?pair:null,id+' '+pair)
   if(i===27)assert.equal(frame,missing?'full':'upper',id)
  }
 }
})
test('Frames over 250 ms old freeze play. A 2 s gap without detector replies requires a fresh baseline before accepting movement',()=>{
 for(const id of ids){
  const round=game(id,false),p=fixture(id)
  for(let n=1;n<=12;n++)trackFrame(round,p,50*n,50*n+4,50*n-46)
  assert.ok(round.baseline||round.origin,id)
  const previous=round.series.elapsed
  assert.equal(trackFrame(round,p,650,901,604).status,'tracking',id)
  const s=trackFrame(round,p,2600,2604,604)
  assert.equal(s.status,'calibrate',id)
  assert.equal(s.calibration,1/12,id)
  assert.equal(s.score,0)
  assert.equal(round.series.elapsed,previous)
 }
})
test('All three original viewfinder badges differ. Calibration shows 6 of 12 samples after six usable frames for each game',()=>{
 const badges=new Set()
 for(const frame of ['upper','full','palm']){
  const commands=[]
  badge({fillRect(...a){commands.push(a)}},frame)
  badges.add(JSON.stringify(commands))
 }
 assert.equal(badges.size,3)
 for(const id of ids){
  let lit=0
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillRect(x,y,w,h){
   if(y===447&&w===22&&h===10&&this.fillStyle==='#6bffdc')lit++
  }},{get:(o,k)=>o[k]??(()=>{})})
  const round=game(id,true),p=fixture(id)
  for(let n=1;n<=6;n++)round.input(p,50*n)
  arena(ctx,id,round,p,true)
  assert.equal(lit,6,id)
 }
})
