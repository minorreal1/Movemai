import test from 'node:test'
import assert from 'node:assert/strict'
import {Series,Practice,LiveRound} from './public/island/field-motion/rounds.mjs'
import {arena} from './public/island/field-motion/arena.mjs'
globalThis.matchMedia=()=>({matches:false})
const rings=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),arc(...a){rings.push(a)}},{get(obj,k){return obj[k]??((...a)=>{for(const x of a)if(typeof x==='number')assert.ok(Number.isFinite(x))})}})
test('Bloom visible ring and calibrated hit position agree on all eight flowers',()=>{
 const s=new Series('bloom',true),r=new Practice('bloom',s)
 for(let i=0;i<8;i++){
  s.since=371+i*90
  rings.length=0
  arena(ctx,'bloom',r,null,false)
  const [x,y,radius]=rings.at(-1)
  assert.equal(radius,s.flower().radius*480)
  assert.equal(r.aim(.01,.01),false)
  assert.equal(r.aim(x/640,y/480),true)
 }
 assert.ok(r.finished)
})
test('Orbit challenge rejects early swipe, scores a synchronized hit and freezes across tracking gaps',()=>{
 const s=new Series('orbit',true),r=new Practice('orbit',s)
 assert.equal(r.hit(r.target),false)
 s.since=s.interval*.60
 s.freeze();s.advance(30000)
 assert.equal(r.hit(r.target),true)
 assert.equal(s.points,150)
})
test('Every practice sequence draws to completion on both levels; no missing or non-finite hold values',()=>{
 for(const id of ['orbit','bloom','skyline','lift','relay'])for(const hard of [false,true]){
  const s=new Series(id,hard),r=new Practice(id,s)
  for(let i=0;i<16&&!r.finished;i++){
   s.since=s.interval*.60
   arena(ctx,id,r,null,false)
   assert.ok(r.hit(r.target))
  }
  assert.equal(s.count,8)
  const live=new LiveRound(id,new Series(id,hard))
  live.status='hold'
  arena(ctx,id,live,null,true)
 }
})
