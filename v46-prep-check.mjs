import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan,estimate,region,durations,breaks} from './public/relay/warmup-v2/options.mjs'
import {decode} from './public/relay/warmup-v2/checkpoint.mjs'
const read=name=>readFileSync('public/relay/warmup-v2/'+name)
const data=JSON.parse(read('routine-data.json'))
test('16 sport sequences, all durations, rests, speeds and drafts, including v1',()=>{
 assert.equal(data.sports.length,16)
 const combinations=new Set()
 for(const s of data.sports){
  assert.ok(s.source?.url?.startsWith('https://'),s.id)
  for(const duration of durations){
   const steps=plan(data,s,duration,2)
   const n=steps.length
   combinations.add(steps.map(m=>m.id).join(','))
   assert.ok(n>=5 && n<=9)
   assert.equal(steps[0].id,'march')
   assert.equal(new Set(steps.map(m=>m.id)).size,n)
   assert.equal(steps.reduce((t,m)=>t+m.seconds,0),duration)
   for(const m of steps)assert.ok(m.seconds>0&&m.cueTH&&m.cueEN&&region(m.id)?.length===2)
   for(const rest of breaks)for(const pace of [.5,1,2]){
    assert.equal(estimate(duration,rest,n),duration+rest*(n-1))
    const draft={sport:s.id,edition:2,duration,rest,pace,index:n-1,left:steps.map(m=>m.seconds*1000),breakMs:0}
    const restore=draft=>decode(JSON.stringify({draft}),data).draft
    assert.deepEqual(restore(draft),draft)
    assert.equal(restore({...draft,edition:3}),null)
    assert.equal(restore({...draft,left:draft.left.slice(1)}),null)
    const legacy={sport:s.id,duration,rest,pace:1,index:7,left:plan(data,s,duration).map(m=>m.seconds*1000),breakMs:0}
    assert.deepEqual(restore(legacy),legacy)
   }
  }
 }
 assert.equal(combinations.size,16)
})
for(const name of ['coach','coach-f'])test(name+' has a skin and all 13 named motion clips',()=>{
 const b=read(name+'.glb')
 assert.equal(b.toString('ascii',0,4),'glTF')
 assert.equal(b.readUInt32LE(8),b.length)
 const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 assert.ok(gltf.skins[0].joints.length>10&&gltf.images.length>=3)
 assert.deepEqual(gltf.animations.map(a=>a.name).sort(),data.motions.map(m=>m.id).sort())
 for(const a of gltf.animations){
  assert.ok(a.channels.length>10)
  for(const s of a.samplers){
   const i=gltf.accessors[s.input],o=gltf.accessors[s.output]
   assert.ok(i.count>1&&i.count===o.count&&i.max[0]>0)
  }
 }
})
