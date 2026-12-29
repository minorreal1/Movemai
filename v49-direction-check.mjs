import test from 'node:test'
import assert from 'node:assert/strict'
import {compass,coneAngle,headingOf} from './public/relay/north.mjs'
test('Screen top, north wrap and rotated map use the shortest arc',()=>{
 assert.equal(coneAngle(359,1),361)
 assert.equal(coneAngle(1,359),-1)
 assert.equal(coneAngle(721,0),720)
 assert.equal(coneAngle(null,15,90),285)
 assert.equal(coneAngle(120,null),null)
 assert.equal(headingOf({absolute:true,alpha:30,beta:0,gamma:0},270),240)
 assert.equal(headingOf({webkitCompassHeading:330,webkitCompassAccuracy:4},90),60)
})
test('Auto heading handles rotation, tilt, loss, recovery, stale permission and teardown',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const states=[],host=new EventTarget(),screen=new EventTarget()
 host.screen={orientation:screen};screen.angle=0
 host.DeviceOrientationEvent={}
 const sensor=compass(host,(state,n)=>states.push([state,n]))
 const emit=(alpha,absolute=true,beta=0)=>host.dispatchEvent(Object.assign(new Event('deviceorientation'),{alpha,absolute,beta,gamma:0}))
 await sensor.start()
 emit(145,false);assert.deepEqual(states.at(-1),['waiting',null])
 emit(1);screen.angle=90;screen.dispatchEvent(new Event('change'));assert.deepEqual(states.at(-1),['on',89])
 emit(1,true,70);assert.deepEqual(states.at(-1),['lost',null])
 emit(120);assert.deepEqual(states.at(-1),['on',330])
 t.mock.timers.tick(4501);assert.deepEqual(states.at(-1),['lost',null])
 emit(100);assert.deepEqual(states.at(-1),['on',350])
 sensor.stop()
 let resolve;host.DeviceOrientationEvent.requestPermission=()=>new Promise(r=>resolve=r)
 const pending=sensor.start();sensor.stop();resolve('granted');await pending
 emit(0);assert.deepEqual(states.at(-1),['off',null])
})
