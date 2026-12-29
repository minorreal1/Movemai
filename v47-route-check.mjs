import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Trail,anchors,sections,graph} from './public/relay/pilot.mjs'
import {distance} from './public/relay/quest-walk.mjs'
import {instruction} from './public/relay/walk-network.mjs'
import {headingOf,compass} from './public/relay/north.mjs'
import {readFileSync} from 'node:fs'
const [west,south]=sections
const a=west.start,b=west.stop,c=south.start
function pos(p,t,accuracy=3,speed=0){return {timestamp:t,coords:{latitude:p.lat,longitude:p.lon,accuracy,speed}}}
function stand(s,p,time){for(const i of [0,3000,6000])s.update(pos(p,time+i),time+i)}
function checked(){
 const s=new Trail()
 for(const [i,p] of [a,b,c].entries()){
  const time=100000*i
  stand(s,p,time);assert.ok(s.verify(p,time+6000))
 }
 return s
}
function along(u,v,t){
 return {lon:u.lon+(v.lon-u.lon)*t,lat:u.lat+(v.lat-u.lat)*t}
}
const start=along(...west.points.slice(0,2),.6)
test('Source survey is visible but never grants navigation, even with checked endpoints',()=>{
 const s=checked()
 assert.equal(anchors.length,11)
 assert.equal(s.target,null);assert.equal(s.route,null);assert.equal(s.example.stop,c)
 assert.ok(!s.start(206100));assert.ok(!s.confirm(206200));assert.ok(!s.next(206300))
 s.update(pos(start,400000),400000)
 assert.equal(s.example.stop,a);assert.equal(s.target,null)
 assert.ok(s.withdraw(b));assert.ok(!s.approve(west,400000))
})
test('Nearest by footway, not by radius. No switching when moving. Random unlocks once after stable confirmation',()=>{
 const s=checked()
 assert.ok(s.approve(west,206000));assert.ok(s.approve(south,206000))
 s.survey();s.update(pos(start,500000),500000)
 assert.ok(distance(start,b)<distance(start,a))
 assert.ok(s.start(500000));assert.equal(s.target,a)
 assert.ok(!s.next(500000));assert.ok(!s.confirm(500000))
 const d=s.route.length
 for(let i=1;i<=20;i++){
  const time=500000+i*1500
  s.update(pos(along(start,a,i/20),time,3,1.25),time)
  assert.ok(s.route.length<d);assert.equal(s.target,a)
  assert.ok(!s.confirm(time))
 }
 stand(s,a,533000);assert.ok(s.confirm(539000))
 assert.equal(s.completed,1);assert.ok(!s.confirm(539000))
 s.clear('paused');assert.equal(s.fix,null);assert.equal(s.route,null)
 assert.ok(!s.next(539050))
 s.update(pos(a,560000),560000);assert.ok(!s.confirm(560000))
 assert.equal(s.choices().length,2)
 assert.ok(s.next(560000,()=>.99));assert.equal(s.target,c);assert.ok(!s.next(560000))
 assert.ok(s.route.length>200&&s.route.length<201)
 assert.equal(s.route.keys.length,6)
 const cue=instruction(s.route.points)
 assert.ok(cue.turn>35&&cue.metres>60&&cue.metres<70)
 let time=560000
 for(const [index,pt] of s.route.points.slice(1).entries()){
  const origin=s.fix
  for(let j=1;j<=25;j++){
   time+=2100
   s.update(pos(along(origin,pt,j/25),time,3,1.4),time)
   assert.equal(s.target,c);assert.ok(s.route,'Matched mapped leg '+index);assert.ok(!s.confirm(time))
  }
 }
 stand(s,c,time+3000);assert.ok(s.confirm(time+9000));assert.equal(s.completed,2)
 assert.ok(s.withdraw(b));assert.equal(s.approved.size,0);assert.equal(s.target,null)
})
test('A checked leg can start at a shared vertex and never crosses onto an unchecked leg',()=>{
 const s=checked();assert.ok(s.approve(south,206000));assert.equal(s.target,c)
 s.update(pos(b,400000),400000);assert.equal(s.route.stop,c)
 s.update(pos(start,500000),500000);assert.equal(s.route,null);assert.ok(!s.confirm(500000))
 s.update(pos(anchors[1],600000),600000);assert.equal(s.route,null)
 assert.ok(s.remove(south));assert.equal(s.target,null)
})
test('Off-path, stale, approximate, off-campus, and fast movement interrupt dwell',()=>{
 const s=checked();s.approve(south,206000)
 for(const [i,v] of [pos(c,300000,25),pos({lat:1,lon:1},400000),pos(c,410000),pos(c,600000,3,4)].entries()){
  const time=(3+i)*100000
  s.update(v,time);assert.equal(s.route,null);assert.ok(!s.confirm(time))
 }
 stand(s,c,700000);assert.ok(!s.confirm(715000))
 s.update(pos(c,720000),720000);assert.ok(!s.confirm(720000))
 const p=along(c,graph.vertices.get(8606823580),.5)
 assert.equal(graph.snap({...p,lat:p.lat+.000085,a:3}),null)
})
test('Compass rejects GPS course, relative angles, bad accuracy and tilt. Permission is opt-in and stop clears listeners',async()=>{
 assert.equal(headingOf({heading:55}),null)
 assert.equal(headingOf({absolute:false,alpha:2,beta:0,gamma:0}),null)
 assert.equal(headingOf({absolute:true,alpha:80,beta:73,gamma:0}),null)
 assert.equal(headingOf({absolute:true,alpha:80,beta:0,gamma:0},90),10)
 assert.equal(headingOf({webkitCompassHeading:17,webkitCompassAccuracy:-1}),null)
 const states=[],listeners=new Map()
 const host={addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)}
 const sensor=compass(host,(state,n)=>states.push([state,n]))
 assert.equal(states.length,0);await sensor.start();assert.equal(states.at(-1)[0],'missing')
 host.DeviceOrientationEvent={requestPermission:async()=>'denied'}
 await sensor.start();assert.equal(states.at(-1)[0],'denied')
 host.DeviceOrientationEvent.requestPermission=async()=>'granted'
 await sensor.start();listeners.get('deviceorientation')({webkitCompassHeading:90,webkitCompassAccuracy:3})
 assert.deepEqual(states.at(-1),['on',90]);sensor.stop();assert.equal(listeners.size,0)
})
test('Route and compass modules never send, cache or reward fixes',()=>{
 for(const file of ['pilot','walk-network','field','north']){
  const js=readFileSync('public/relay/'+file+'.mjs','utf8')
  assert.doesNotMatch(js,/localStorage|sessionStorage|sendBeacon|fetch\(|transact\(|reward\(|\.earned|coords\.heading/)
 }
})
test('A fix between two close survey pins never selects a spot for staff attestation',()=>{
 const s=new Trail(),pair=[2,14].map(n=>anchors.find(a=>a.n===n))
 stand(s,along(...pair,.5),10000)
 assert.ok(s.fix);assert.ok(!s.ready);assert.ok(!s.verify(s.near,16000))
 stand(s,pair[0],40000);assert.ok(s.verify(pair[0],46000))
})

test('Turn card uses graph bearings, including a turnaround and final segment',async()=>{
 const {maneuver}=await import('./public/relay/walk-network.mjs')
 assert.deepEqual([-180,-150,-90,-34,0,34,90,150,180].map(maneuver),['uturn','uturn','left','straight','straight','straight','right','uturn','uturn'])
 for(const [leg,want] of [[west,['right','right','left','straight']],[south,['left','straight']]]){
  assert.deepEqual(leg.points.slice(0,-1).map((_,i)=>maneuver(instruction(leg.points.slice(i)).turn)),want)
  assert.ok(Math.abs(instruction(leg.points).metres-distance(...leg.points.slice(0,2)))<.02)
 }
 assert.equal(maneuver(instruction([a,b,a]).turn),'uturn')
 assert.equal(instruction([a]).heading,null)
})

test('The turn card references the exact next graph vertex and drops it after the final bend',()=>{
 for(const leg of sections){
  for(let i=0;i<leg.points.length;i++){
   const remaining=leg.points.slice(i)
   const cue=instruction(remaining)
   assert.equal(cue.corner,remaining.length>2?remaining[1]:undefined)
  }
 }
})
