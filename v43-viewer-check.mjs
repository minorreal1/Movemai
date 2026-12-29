import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {STARTERS} from './public/relay/buddy-room/life.mjs'
const read=path=>readFileSync(path,'utf8')
const view=read('studio/pets/viewer.js')
const base='public/relay/buddy-room/'
const html=read(base+'index.html'),room=read(base+'room.mjs')

// Unit-test controller lifecycle, not GPU output. Substitute the renderer, clock
// and model loader, keeping mountPet's original pointer/keyboard event handlers.
function harness(supported=true){
 const handlers={},requests=[],looks=[],draws=[],errors=[],queue=[]
 let pets=0
 class MockNode {
  position={set(){}}
  add(){}
  lookAt(){}
  observe(){}
  disconnect(){}
  updateProjectionMatrix(){}
  setSize(){}
  clear(){}
  render(){draws.push(rig.root.rotation.y)}
  dispose(){}
  forceContextLoss(){}
 }
 const rig={root:{rotation:{},scale:{x:1},position:{y:0}}}
 const canvas={style:{},getBoundingClientRect(){return {left:0,width:this.clientWidth}},setAttribute(){},setPointerCapture(){},clientWidth:320,
  getContext:()=>supported?{}:null,addEventListener:(key,f)=>handlers[key]=f,
  remove(){canvas.parent=null}}
 const container=()=>({append(c){c.parent=this},clientWidth:320,clientHeight:280})
 const host=container()
 const scope={
  URL,AbortController,queueMicrotask,performance,window:{devicePixelRatio:1},
  document:{documentElement:{lang:'en'},createElement:()=>canvas,addEventListener(){}},
  matchMedia:()=>({matches:true,addEventListener(){}}),
  ResizeObserver:MockNode,WebGLRenderer:MockNode,Scene:MockNode,
  HemisphereLight:MockNode,DirectionalLight:MockNode,OrthographicCamera:MockNode,
  GLTFLoader:class{async parseAsync(){return {scene:{}}}},
  fetch:async url=>{requests.push(url.href);return {ok:true,arrayBuffer:()=>new ArrayBuffer(0)}},
  fit:new Set(STARTERS),makeRig:()=>rig,dress:(r,o)=>looks.push(o.equipped),
  ground:()=>({scale:{setScalar(){}},material:{map:{dispose(){}}}}),
  requestAnimationFrame:fn=>queue.push(fn),cancelAnimationFrame(){},
  pose(){},dispose(){}
 }
 runInNewContext(view.slice(view.indexOf('export function mountPet')).replace('export ','').replaceAll('import.meta.url','"https://local.invalid/relay/buddy-room/pet-view.mjs"'),scope)
 const api=scope.mountPet(host,{id:'milo',equipped:['cap'],onPet(){pets++},onError(e){errors.push(e)}})
 return {api,canvas,host,container,draws,requests,looks,errors,pets:()=>pets,
  flush:()=>{queue.splice(0).forEach(cb=>cb(performance.now()));assert.equal(queue.length,0,'calm mode does not loop')},
  send:(type,x=0,key)=>handlers[type]({type,key,isPrimary:true,button:0,pointerId:1,clientX:x,clientY:5,preventDefault(){}})}
}
test('Drag and canceled touch do not pet; tap, keyboard, and Home work in reduced motion',async()=>{
 const a=harness()
 await new Promise(setImmediate)
 a.flush()
 a.send('pointerdown',1);a.send('pointermove',75);a.send('pointerup',75);a.flush()
 assert.notEqual(a.draws.at(-1),a.draws[0])
 a.send('pointerdown');a.send('pointercancel')
 assert.equal(a.pets(),0)
 a.send('pointerdown');a.send('pointerup',3);a.send('keydown',0,'Enter')
 assert.equal(a.pets(),2)
 a.send('keydown',0,'Home');a.flush()
 assert.equal(a.draws.at(-1),0)
 a.api.destroy()
 assert.equal(a.canvas.parent,null)
})
test('Try-on moves one canvas, preserves angle, restores the latest equipped items, and releases on context loss',async()=>{
 const a=harness()
 await new Promise(setImmediate)
 a.flush()
 a.api.turn(1);a.flush()
 const angle=a.draws.at(-1),room=a.container()
 const restore=a.api.preview(room,['cap','round'])
 a.flush()
 assert.equal(a.canvas.parent,room)
 assert.deepEqual(a.looks.at(-1),['cap','round'])
 assert.equal(a.draws.at(-1),0)
 a.api.update({equipped:['bow']})
 assert.deepEqual(a.looks.at(-1),['cap','round'])
 restore();restore();a.flush()
 assert.equal(a.canvas.parent,a.host)
 assert.deepEqual(a.looks.at(-1),['bow'])
 assert.equal(a.draws.at(-1),angle)
 assert.equal(a.requests.length,1)
 a.send('webglcontextlost')
 assert.equal(a.errors.length,1)
 assert.equal(a.canvas.parent,null)
})
test('Unsupported graphics requests no model and hands control to fallback exactly once',async()=>{
 const a=harness(false)
 await new Promise(setImmediate)
 assert.equal(a.errors.length,1)
 assert.equal(a.requests.length,0)
 assert.equal(a.canvas.parent,null)
})
test('Rollback models retain joints, dyes and portraits, current MoveMate UI uses only pixel sprites',()=>{
 for(const id of ['milo','british','hamster','lop','cockatiel']){
  const data=readFileSync(base+'models/'+id+'.glb')
  const glb=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  for(const joint of ['EyeL','EyeR','PawL','PawR','EarL','EarR','Head','Torso','Tail'])assert.ok(glb.nodes.some(n=>n.name===joint))
  for(const dye of ['iris','coat','sparkle'])assert.ok(glb.materials.some(m=>m.name===dye))
  assert.ok(readFileSync(base+'models/'+id+'.webp').length>0)
 }
 for(const strip of ['friends.jpg','profiles.jpg']){
  assert.ok(!html.includes('models/'+strip))
  assert.ok(readFileSync(base+'models/'+strip).length>0)
 }
 assert.doesNotMatch(room+html,/pet-view|models\/|3D|<canvas/)
 for(const key of ['petArt','sunset','cardSprite','careCard'])assert.ok(html.includes('id="'+key+'"')&&room.includes("'"+key+"'"))
})
