import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {plan,region,durations,breaks,estimate,restLeft} from './public/relay/warmup-v2/options.mjs'
const read=path=>readFileSync('public/relay/'+path,'utf8')
const src=read('warmup-v2/game.js')
const data=JSON.parse(src.split('\n')[0].slice(8).replace(/;$/,''))
test('16 sports preserve approved 8-step sequences, cues and references',()=>{
 assert.equal(data.sports.length,16)
 assert.deepEqual(data,JSON.parse(read('warmup-v2/routine-data.json')))
 for(const sport of data.sports){
  const base=plan(data,sport)
  assert.equal(base.length,8);assert.equal(base.reduce((a,b)=>a+b.seconds,0),465)
  assert.deepEqual(base.map(m=>m.id),[...data.common,...sport.extra])
  assert.ok(sport.source.url.startsWith('https://'))
  for(const m of base)assert(m.cueTH&&m.cueEN&&region(m.id).every(Boolean))
 }
})
test('all 13 local demos and posters available',()=>{
 assert.equal(data.motions.length,13)
 for(const m of data.motions){
  const base='public/relay/'+(m.id==='squat'?'art/squat':'warmup-v2/motions/'+m.id)
  assert(statSync(base+'.mp4').size>1000)
  assert(statSync(base+(m.id==='squat'?'-poster':'')+'.webp').size>100)
 }
})
test('all 144 sport/time/rest configurations retain eight steps, cues and requested time',()=>{
 const before=JSON.stringify(data)
 for(const s of data.sports)for(const d of durations)for(const rest of breaks){
  const p=plan(data,s,d)
  assert.equal(p.length,8)
  assert(p.every(m=>m.seconds>0&&m.seconds%5===0))
  assert.equal(p.reduce((sum,m)=>sum+m.seconds,0)+7*rest,estimate(d,rest))
  assert.deepEqual(p.map(m=>m.id),plan(data,s).map(m=>m.id))
 }
 assert.equal(JSON.stringify(data),before)
})
test('rest rounds up fractions, ends at zero and cannot go negative',()=>{
 assert.deepEqual([0,401,1000,15000,17000].map(n=>restLeft(15000,n)),[15,15,14,0,0])
})
