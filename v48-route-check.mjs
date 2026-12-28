import test from 'node:test'
import assert from 'node:assert/strict'
import {Trail,sections} from './public/relay/pilot.mjs'
import {distance} from './public/relay/quest-walk.mjs'

const [leg]=sections
const [stop,bend]=leg.points
// Synthetic samples on the existing A2 footway. No recorded positions.
function sample(s,t,offset=0,accuracy=3,speed=null){
 const f=offset/distance(stop,bend)
 s.update({timestamp:t,coords:{
  latitude:stop.lat+(bend.lat-stop.lat)*f,
  longitude:stop.lon+(bend.lon-stop.lon)*f,accuracy,speed
 }},t)
}

test('Approaching a survey stop without a speed reading cannot attest it until stationary',()=>{
 const s=new Trail()
 for(const [i,d] of [10,6,2].entries())sample(s,1000+3000*i,d)
 assert.equal(s.near,leg.start)
 assert.equal(s.verify(leg.start,7000),false)
 sample(s,10000,1);sample(s,13000,2)
 assert.equal(s.verify(leg.start,13000),true)
})

test('Disjoint precision circles interrupt a ready visit even below the drift cap',()=>{
 const s=new Trail()
 for(const t of [1000,4000,7000])sample(s,t,1,1)
 assert.ok(s.ready)
 sample(s,10000,4,1)
 assert.equal(s.ready,false);assert.equal(s.samples,1)
 s.clear('paused')
 assert.equal(s.dwellOrigin,null)
})

test('Movement within the arrival radius resets dwell even with missing or stuck-zero speed',()=>{
 for(const [accuracy,speed] of [[3,null],[8,0]]){
  const s=new Trail()
  s.checked.add(leg.start);s.checked.add(leg.stop)
  sample(s,1000,9,accuracy,speed)
  assert.ok(s.approve(leg,1000))
  for(const [i,d] of [9,5,1].entries())sample(s,4000+3000*i,d,accuracy,speed)
  assert.equal(s.route.stop,leg.start)
  assert.equal(s.confirm(10000),false)
  assert.equal(s.next(10000),false)
  sample(s,13000,2)
  s.clear('paused')
  sample(s,16000,1);sample(s,19000,1)
  assert.equal(s.confirm(19000),false)
  sample(s,22000,2)
  assert.ok(s.confirm(22000))
  assert.ok(s.next(22000));assert.equal(s.next(22000),false)
  assert.equal(s.completed,1)
 }
})
