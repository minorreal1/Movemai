import test from 'node:test'
import assert from 'node:assert/strict'
import {features} from './public/relay/campus.mjs'
import {readFileSync} from 'node:fs'
import {paths,labels} from './public/relay/demo-paths.mjs'
import {route,randomRoute,progress,trace} from './public/relay/route-demo.mjs'
import {distance} from './public/relay/quest-walk.mjs'
const edges=new Set()
for(const [type,,p] of features)if(type==='foot')for(let i=1;i<p.length;i++){
 edges.add([p[i-1],p[i]].join('|'));edges.add([p[i],p[i-1]].join('|'))
}
test('All demo paths use contiguous mapped footway edges, in either direction',()=>{
 for(const [index,[a,b,coords]] of paths.entries()){
  assert.notEqual(a,b)
  for(let i=1;i<coords.length;i++)assert.ok(edges.has([coords[i-1],coords[i]].join('|')))
  const r=route(index),rev=route(index,true)
  assert.ok(r.meters>99&&Math.abs(rev.meters-r.meters)<.001)
  assert.deepEqual(r.end,rev.start)
  assert.ok(r.meters>=distance(r.points[0],r.points.at(-1))-.001)
  assert.notEqual(randomRoute(r).index,index)
 }
})
test('Position follows the path, remaining distance and ETA reach zero, canvas gets finite geometry',()=>{
 const ctx=new Proxy({},{get:(t,k)=>(...args)=>args.filter(x=>typeof x==='number').forEach(x=>assert.ok(Number.isFinite(x)))})
 for(let i=0;i<paths.length;i++){
  const r=route(i)
  for(const p of r.points)assert.ok(distance(p,progress(r,p.at/r.meters).marker)<.001)
  for(const f of [0,.25,.5,.75,1]){
   const x=progress(r,f)
   assert.equal(x.seconds,Math.ceil(x.left/1.2))
   assert.ok(Math.abs(x.left-r.meters*(1-f))<.001)
   trace(ctx,p=>[p.lon,p.lat],r,f)
  }
 }
})
import {frameRoute} from './public/relay/route-demo.mjs'
import {project} from './public/relay/quest-walk.mjs'
test('Every random destination is on a connected path and the next leg starts at the previous flag',()=>{
 for(const index of paths.keys())for(const reverse of [false,true]){
  const r=route(index,reverse)
  assert.ok(labels[r.destination].every(Boolean))
  assert.deepEqual(r.end,labels[r.destination])
  const next=randomRoute(r)
  assert.equal(next.origin,r.destination)
  assert.notEqual(next.destination,r.origin)
  assert.notEqual(next.destination,next.origin)
  assert.equal(distance(r.points.at(-1),next.points[0]),0)
 }
})
test('Selected route clears controls and attribution on phones, tablets and desktop',()=>{
 for(const [w,h] of [[320,260],[390,275],[768,415],[460,474],[976,700]]){
  for(let i=0;i<paths.length;i++){
   const trip=route(i),{center,zoom}=frameRoute(trip,w,h)
   const [cx,cy]=project(center,zoom)
   for(const p of trip.points){
    const [x,y]=project(p,zoom)
    assert.ok(Math.abs(x-cx)<=w/2-28)
    assert.ok(y-cy+h/2>=100&&y-cy+h/2<=h-36)
   }
  }
 }
})
test('Only a random goal is shown. No skipping, pause freezes, finish opens a connected next trip',async()=>{
 const page=readFileSync('public/relay/quest.html','utf8')
 const fields={},events={}
 let now=0,tick=null,lines=0
 const ctx=new Proxy({lineTo(){lines++}},{get:(obj,k)=>obj[k]??(()=>{})})
 for(const [,id] of page.matchAll(/id="([^"]+)"/g))fields[id]={
  setAttribute(){},style:{},focus(){},clientWidth:320,clientHeight:260,getContext(){return ctx}
 }
 const env={
  document:{getElementById:id=>fields[id],addEventListener(k,fn){events[k]=fn},documentElement:{}},
  window:{addEventListener(){}},location:{search:'?lang=en&origin=68312931&destination=143518273'},devicePixelRatio:1,
  ResizeObserver:class{observe(){}},setInterval(fn){tick=fn;return 1},clearInterval(){tick=null},
  performance:{now:()=>now}
 }
 const saved=Object.getOwnPropertyDescriptors(globalThis)
 try{
  Object.assign(globalThis,env)
  await import('./public/relay/quest.mjs')
  const {goal,start,travel,estimate,play,lang,next,warning,heading}=fields
  const name=goal.textContent
  assert.ok(lines>0)
  assert.ok(Object.values(labels).some(pair=>pair[1]===name))
  assert.equal(next.hidden,true)
  next.onclick()
  assert.equal(goal.textContent,name)
  assert.match(warning.textContent,/No coins/)
  play.onclick()
  now+=200;tick()
  assert.ok(travel.value>0&&travel.value<1000)
  document.hidden=true;events.visibilitychange()
  assert.equal(tick,null)
  document.hidden=false
  lang.onclick()
  assert.match(warning.textContent,/ไม่มีเหรียญ/)
  lang.onclick()
  assert.equal(goal.textContent,name)
  play.onclick()
  for(let i=0;i<400&&tick;i++){now+=100;tick()}
  assert.equal(travel.value,1000)
  assert.match(estimate.textContent,/ETA 0:00/)
  assert.equal(heading.textContent,'SIMULATION FINISHED')
  assert.equal(next.hidden,false)
  next.onclick()
  assert.equal(start.textContent,'From near '+name)
  assert.notEqual(goal.textContent,name)
  assert.equal(travel.value,0)
  assert.equal(next.hidden,true)
 }finally{
  for(const key of Object.keys(env))if(saved[key])Object.defineProperty(globalThis,key,saved[key]);else delete globalThis[key]
 }
})
