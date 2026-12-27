import assert from 'node:assert/strict'
import {Walk,project,unproject,distance,parks} from './public/relay/quest-walk.mjs'
const fix=(d,s,a=3,speed=1,base=parks[0])=>({timestamp:s*1000,coords:{latitude:base.lat+d/111195,longitude:base.lon,accuracy:a,speed}})
const round=new Walk()
for(let i=0;i<=10;i++)assert.equal(round.push(fix(11*i,i*8),i*8000),'tracking')
assert.equal(round.push(fix(110,83),83000),'bonus')
assert.equal(round.push(fix(110,90),90000),'tracking')
assert(round.meters>109&&round.meters<111)
round.breakSegment()
round.push(fix(900,140),140000)
assert(round.meters<111)
assert.equal(round.trail.at(-1).move,true)
assert.equal(round.push(fix(0,140),140000),'duplicate')
assert.equal(round.push(fix(2000,145),145000),'jump')
for(const bad of [fix(0,1),fix(0,150,30),fix(0,150,5,6)])assert.equal(round.push(bad,150000),'weak')
const outside=new Walk()
for(let i=0;i<14;i++)outside.push(fix(11*i,i*8,3,1,{lat:40,lon:-132}),i*8000)
assert(outside.meters>=140&&!outside.earned)
for(const pos of [...parks,{lat:-34,lon:179.99}]){
 const back=unproject(...project(pos,17),17)
 assert(distance(pos,back)<0.01)
}
console.log('PASS bonus, duplicate, pause, rejected jump, weak, stale, speed, anywhere, projection')
