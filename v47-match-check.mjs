import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {project} from './public/relay/map-layer.mjs'
import {overview,areaLabels} from './public/relay/match-overview.mjs'
import {ways} from './public/relay/match-context.mjs'
const html=readFileSync('public/relay/match.html','utf8')
test('MoveMatch local geography contains geometry only with visible OSM attribution and no remote tile opt-in on load',()=>{
 const src=readFileSync('public/relay/match-context.mjs','utf8')
 assert.match(src,/ODbL 1.0/)
 assert.equal(Object.values(ways).flat().length,1977)
 for(const p of Object.values(ways).flat()){
  assert.ok(p.length>=4&&p.length%2===0&&p.every(Number.isSafeInteger))
 }
 assert.match(html,/H\('credit',true\)/)
 assert.match(html,/mapEnabled=false/)
 assert.equal(html.match(/mapEnabled=true/g).length,1)
 assert.match(html,/\$\('map-ok'\).onclick=\(\)=>\{[^\n]+mapEnabled=true/)
})
test('Overview aligns exactly with Web Mercator across zoom and DPR, and labels stay anchored',()=>{
 const vertices=[],names=[]
 const ctx={setTransform(){},fillRect(){},beginPath(){},moveTo(x,y){vertices.push([x,y])},lineTo(){},closePath(){},fill(){},stroke(){},measureText(){return {width:70}},strokeText(){},fillText(name){names.push(name)}}
 const canvas={getContext:()=>ctx}
 for(const z of [12,13,15,16]){
  const [lon,lat]=ways.water[0], [x,y]=project({lon:102.8+lon/1e6,lat:16.4+lat/1e6},z)
  const v={cx:x-195,cy:y-422,w:390,h:844}
  vertices.length=0
  assert.equal(overview(canvas,v,z,3),true)
  assert.equal(canvas.width,780);assert.equal(canvas.height,1688)
  assert.ok(vertices.some(([a,b])=>a===195&&b===422))
 }
 const g={x:195,y:422,rows:[{id:'sithan'}]}
 areaLabels(canvas,{w:390,h:844},[g],false)
 assert.deepEqual(names,['บึงสีฐาน'])
 areaLabels(canvas,{w:390,h:844},[g,{x:195,y:458,rows:[]},{x:195,y:373,rows:[]}],true)
 assert.equal(names.length,1)
 assert.equal(overview(canvas,{cx:0,cy:0,w:390,h:844},15),false)
})

test('Decoded overview preserves every layer, path, vertex and order from v4.8.8',async()=>{
 const {createHash}=await import('node:crypto')
 assert.equal(createHash('sha256').update(JSON.stringify(ways)).digest('hex'),'f03db25ff08d348f630404c295b1cbd0589f51f2498c26aab3e7ee23ab446aac')
})
