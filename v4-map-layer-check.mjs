import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {osmLayer,project,unproject} from './public/relay/map-layer.mjs'
function fixture(){
 const tiles=new Set(),requests=[],failures=[]
 const host={ownerDocument:{createElement(){return {
  style:{},remove(){tiles.delete(this)},
  set src(url){requests.push(url);this.onload()}
 }}},append(im){tiles.add(im)}}
 const layer=osmLayer(host,()=>failures.push('offline'))
 return {layer,host,tiles,requests,failures}
}
test('Local by default; opt-in loads exactly visible tiles, reuses overlap, and respects browser referrer policy',()=>{
 const {layer,host,tiles,requests,failures}=fixture()
 const v={z:12,left:256,top:256,w:512,h:256}
 layer.draw(v)
 assert.equal(requests.length,0)
 layer.draw(v,true)
 assert.deepEqual(requests,['https://tile.openstreetmap.org/12/1/1.png','https://tile.openstreetmap.org/12/2/1.png'])
 const [old,keep]=tiles,late=old.onerror
 assert.equal(keep.referrerPolicy,'strict-origin-when-cross-origin')
 layer.draw(v,true)
 layer.draw({...v,left:512},true)
 assert.equal(tiles.size,2)
 assert.equal(requests.length,3)
 assert.equal(keep.style.left,'0px')
 late()
 assert.equal(failures.length,0)
 keep.onerror()
 assert.equal(failures.length,1)
 assert.equal(tiles.size,0)
 assert.equal(host.hidden,true)
 layer.draw(v,true)
 assert.equal(tiles.size,2)
 layer.draw(v,false)
 assert.equal(tiles.size,0)
})
test('All Match pins project onto the correct tile with fractional offset and round-trip at each zoom',()=>{
 for(const p of JSON.parse(readFileSync('public/relay/venues.json')))for(const z of [12,13,14,15,16]){
  const [x,y]=project(p,z),q=unproject(x,y,z)
  assert.ok(Math.abs(q.lat-p.lat)<1e-8&&Math.abs(q.lon-p.lon)<1e-8)
  const {layer,requests,tiles}=fixture()
  const left=Math.round(x-160),top=Math.round(y-212)
  layer.draw({z,left,top,w:320,h:420},true)
  const index=requests.indexOf('https://tile.openstreetmap.org/'+z+'/'+Math.floor(x/256)+'/'+Math.floor(y/256)+'.png')
  assert.ok(index>=0)
  const {style}=[...tiles][index]
  assert.equal(parseFloat(style.left)+x%256,x-left)
  assert.equal(parseFloat(style.top)+y%256,y-top)
 }
})
