import test from 'node:test'
import assert from 'node:assert/strict'
import {check} from './public/island/sensor-check.mjs'
import {readFileSync} from 'node:fs'
function fixture(){
 const events=new Map(),log=[],timers=new Set()
 const host={
  isSecureContext:true,navigator:{},DeviceOrientationEvent:{},performance:{now:()=>9000},
  setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)},
  addEventListener(type,fn){events.set(type,fn)},removeEventListener(type,fn){if(events.get(type)===fn)events.delete(type)}
 }
 return {host,log,events,timers,start:kind=>check(kind,s=>log.push(s),host),timeout:()=>[...timers].forEach(fn=>fn())}
}
test('device check: no insecure or unsupported probe starts',()=>{
 const {host,start,log,timers}=fixture()
 start('gps');start('camera')
 host.DeviceOrientationEvent=null
 start('heading');host.isSecureContext=false;start('heading')
 assert.deepEqual(log,['missing','missing','missing','insecure'])
 assert.equal(timers.size,0)
})
test('GPS: cancel, timeout, watch zero and late samples release once without reading coordinates',()=>{
 const {host,start,log,timeout,timers}=fixture()
 let ended=0,send
 host.navigator.geolocation={watchPosition(fn){send=fn;return 0},clearWatch(id){assert.equal(id,0);ended++}}
 const stop=start('gps');stop();stop();send({})
 start('gps');timeout();send({})
 start('gps');send({timestamp:Date.now(),coords:{get latitude(){throw Error('private')},get longitude(){throw Error('private')},accuracy:10}})
 assert.equal(ended,3)
 assert.deepEqual(log,['checking','stopped','checking','timeout','checking','fix'])
 assert.equal(timers.size,0)
})
test('heading: north, stale, relative, poor accuracy and no reading release both event handlers',()=>{
 const {events,start,timeout,timers,log}=fixture()
 const sample={timeStamp:9000,alpha:0,beta:0,gamma:0,absolute:true}
 for(const [patch,state] of [[{},'north'],[{timeStamp:12},'oldNorth'],[{absolute:false},'noNorth'],[{webkitCompassHeading:90,webkitCompassAccuracy:60},'uncertain'],[{gamma:55},'uncertain']]){
  start('heading')
  events.get('deviceorientation')({...sample,...patch})
  timeout()
  assert.equal(log.at(-1),state)
  assert.equal(timers.size+events.size,0)
 }
 start('heading');timeout();assert.equal(log.at(-1),'noNorth')
})
test('heading: ignored permission result after close',async()=>{
 const {host,start,log,events,timers}=fixture()
 let grant
 host.DeviceOrientationEvent.requestPermission=()=>new Promise(r=>{grant=r})
 const stop=start('heading');stop();grant('granted');await Promise.resolve()
 assert.deepEqual(log,['checking','stopped'])
 assert.equal(events.size+timers.size,0)
})
test('camera: permission can outlive timeout and a live track alone is not a frame',async()=>{
 const {host,start,timeout,log,timers}=fixture()
 let release=0,allow
 const track={readyState:'live',stop(){release++},addEventListener(){},removeEventListener(){}}
 const stream={getTracks:()=>[track],getVideoTracks:()=>[track]}
 host.navigator.mediaDevices={getUserMedia:()=>new Promise(r=>{allow=r})}
 host.document={createElement:()=>({play:async()=>{},pause(){},readyState:0})}
 start('camera');timeout();allow(stream);await Promise.resolve()
 assert.equal(release,1);assert.equal(log.at(-1),'timeout')
 start('camera');allow(stream);await Promise.resolve();timeout()
 assert.equal(release,2);assert.equal(log.at(-1),'noFrame')
 assert.equal(timers.size,0)
})
test('device check: deny outbound connections and keep checks out of saves and scoring',()=>{
 const page=readFileSync('public/island/device-check.html','utf8')
 assert.match(page,/connect-src 'none'/)
 for(const file of ['devices','sensor-check']){
  const source=readFileSync('public/island/'+file+'.mjs','utf8')
  assert.doesNotMatch(source,/fetch\(|sendBeacon|localStorage|sessionStorage|latitude|longitude|deviceId|finishRound|MediaRecorder|toDataURL/)
 }
})

