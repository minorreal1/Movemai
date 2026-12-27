import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../../prompt-move-next/node_modules/three/build/three.module.js'
import {GLTFLoader} from '../../prompt-move-next/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import {createViewer} from '../public/relay/warmup-v2/viewer.js'
globalThis.self=globalThis
globalThis.document={createElement(){return {getContext(){return null}}}}
await assert.rejects(createViewer({}),/WebGL2 unavailable/)
T.TextureLoader.prototype.load=function(url,callback){callback(new T.Texture())}
const data=readFileSync(new URL('../public/relay/warmup-v2/coach.glb',import.meta.url))
const g=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const m=g.scene, mixer=new T.AnimationMixer(m)
assert.equal(g.animations.length,13)
for(const side of ['L','R'])for(const bone of ['Foot','Toe0'])assert.ok(m.getObjectByName('Bip01_'+side+'_'+bone))
const source=readFileSync(new URL('./viewer.js',import.meta.url),'utf8')
const phase=Function('const ease '+source.split('const ease ')[1].split('function studio')[0]+';return phase')()
for(const clip of g.animations){
 mixer.stopAllAction()
 const action=mixer.clipAction(clip).reset().play()
 action.paused=true; action.setLoop(T.LoopOnce,1); action.clampWhenFinished=true
 const box=new T.Box3()
 const positions=new Set()
 for(let i=0;i<=40;i++){
  const step=phase(clip.name,i/40)
  if(['squat','heel-raise'].includes(clip.name)&&i>=18&&i<=22)assert.equal(step,.5)
  action.time=step*clip.duration
  mixer.update(0)
  m.updateMatrixWorld(true)
  const frame=new T.Box3().setFromObject(m,true)
  positions.add([...frame.min.toArray(),...frame.max.toArray()].map(n=>n.toFixed(4)).join())
  box.union(frame)
 }
 assert.ok(positions.size>2,clip.name)
 const x=Math.max(-box.min.x,box.max.x),z=Math.max(-box.min.z,box.max.z),r=Math.hypot(x,z)
 assert.ok(box.max.y<1.85 && box.min.y>-.05 && 2*r<(clip.name==='arm-circle'?1.65:1.35),clip.name)
 console.log(clip.name, positions.size, 'distinct bounding boxes')
}
console.log('OK')
