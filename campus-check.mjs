import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {paths} from './public/relay/demo-paths.mjs'
import {features} from './public/relay/campus.mjs'
import {project} from './public/relay/quest-walk.mjs'
const read=name=>readFileSync('public/'+name,'utf8')
const zone=features.find(x=>x[1]===825337767)[2]
test('OSM school outline closed, no user metadata or missing coordinates',()=>{
 assert.equal(zone.length,48)
 assert.deepEqual(zone[0],zone.at(-1))
 for(const [k,id,pts] of features){
  assert.equal(typeof k,'string')
  assert.ok(Number.isInteger(id))
  for(const p of pts)assert.ok(p?.length===2&&p.every(Number.isFinite))
 }
})
test('Map practice uses real mapped features and cannot launch GPS or issue rewards',()=>{
 const script=read('relay/quest.mjs')
 for(const id of new Set(paths.flatMap(([a,b])=>[a,b]))){
  assert.ok(features.some(x=>x[1]===id))

 }
 const page=read('relay/quest.html')
 assert.doesNotMatch(page,/<select|id="(?:pins|origin|destination|answers|mode|swap|shuffle)"/)
 assert.doesNotMatch(script,/selectedRoute|guess\(|ABC|Map quiz/)
 assert.match(script,/randomRoute\(trip\)/)
 assert.doesNotMatch(script,/geolocation|transact\(|buddy-room|watchPosition|getCurrentPosition|\.earned/)
 assert.match(script,/online=false/)
})
test('School boundary fits the initial mobile, tablet and desktop display',()=>{
 for(const w of [305,375,768,890]){
  const h=w>800?740:415,z=Math.max(15,Math.min(18,Math.floor(Math.log2(Math.min(w,h)/.00335))))
  const pts=zone.map(([lon,lat])=>project({lon,lat},z))
  for(const i of [0,1]){
   const values=pts.map(p=>p[i]);assert.ok(Math.max(...values)-Math.min(...values)<[w,h][i]-32)
  }
 }
})
test('Lobby routes exist and pages exposing cameras restrict outbound requests',()=>{
 assert.equal(read('index.html'),read('island/index.html'))
 for(const [,p] of read('index.html').matchAll(/href="\/([^"?#]+)/g))assert.ok(read(p).length)
 for(const p of ['relay/gift/index.html','island/field-motion/index.html'])assert.match(read(p),/connect-src 'self'; worker-src 'self'/)
})
