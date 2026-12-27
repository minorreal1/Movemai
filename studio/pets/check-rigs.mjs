// At repo root with Three.js 0.180.0, e.g.
// NODE_PATH=../prompt-move-next/node_modules node studio/pets/check-rigs.mjs
// Runs the shipped GLBs through the actual fitting and pose routines without WebGL.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {ITEMS} from '../../public/relay/buddy-room/engine.mjs'
const resolve=createRequire(import.meta.url).resolve
const THREE=await import(pathToFileURL(join(dirname(resolve('three')),'three.module.js')))
const {GLTFLoader}=await import(pathToFileURL(resolve('three/addons/loaders/GLTFLoader.js')))
const viewer=readFileSync(new URL('./viewer.js',import.meta.url),'utf8')
const scope={...THREE}
runInNewContext(viewer.slice(viewer.indexOf('const fit ='),viewer.indexOf('function ground()')),scope)
const checks={milo:['Forelock','Tongue'],british:['Wave'],hamster:['PouchL','PouchR','Snack'],cockatiel:['Crest'],lop:['EarL','EarR']}
for(const [id,joints] of Object.entries(checks)){
 const data=readFileSync('public/relay/buddy-room/models/'+id+'.glb')
 assert.ok(data.length<500000)
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
 const rig=scope.makeRig(scene,id)
 assert.equal(rig.dyes.size,3)
 for(const joint of joints)assert.ok(scene.getObjectByName(joint),joint)
 const half=({cockatiel:1.59,hamster:1.40,lop:1.738,milo:1.68,british:1.61})[id]
 const camera=new THREE.OrthographicCamera(-half,half,half,-half,.1,25)
 camera.position.set(0,half+.55,8);camera.lookAt(0,half-.29,0);camera.updateMatrixWorld()
 let count=0,peak=0
 for(const stage of [0,1,2])for(const item of ITEMS){
  const style={coat:4,iris:1,size:2,gaze:2,mood:1,charm:3,variant:stage}
  scope.dress(rig,{stage,style,equipped:[item.id]})
  const gear=rig.gear
  scope.dress(rig,{stage,style,equipped:[item.id]})
  assert.equal(gear,rig.gear)
  for(const action of ['feed','bath','play','rest','pet']){
   scope.pose(rig,style,1,action,1.1)
   const box=new THREE.Box3().setFromObject(scene,true)
   for(const n of [...box.min,...box.max])assert.ok(Number.isFinite(n))
   // Project a conservative upper bound for the furthest rear edge of a rig.
   peak=Math.max(peak,new THREE.Vector3(0,box.max.y,box.min.z).project(camera).y)
   count++
  }
 }
 assert.ok(peak<1,id+' fit')
 console.log(id,data.length,'bytes',count,'poses, upper frame bound',peak.toFixed(4))
}
