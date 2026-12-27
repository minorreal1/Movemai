import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {features} from './public/relay/campus.mjs'
import {paths,labels} from './public/relay/demo-paths.mjs'
import {route} from './public/relay/route-demo.mjs'

const audit=JSON.parse(readFileSync('studio/campus-review.json','utf8'))
test('The current route file matches the reviewed snapshot and only references mapped landmark ways',()=>{
 const hash=createHash('sha256').update(readFileSync('public/relay/demo-paths.mjs')).digest('hex')
 assert.equal(hash,audit.demoSHA256,'Re-run studio/review-campus.py and review any changes before enabling the demo')
 assert.deepEqual(Object.keys(audit.landmarks),Object.keys(labels))
 assert.equal(audit.landmarks[931574648].label,'อาคาร 7 ปี')
 assert.equal(audit.routes.length,paths.length)
 assert.equal(audit.componentsWithoutGradeFlags[0],14)
 for(const [id,point] of Object.entries(audit.landmarks)){
  assert.ok(features.some(([,wid])=>wid===Number(id)))
  assert.ok(point.offsetMetres>0&&point.offsetMetres<50)
 }
})
test('Every demo segment has a matching OSM footway and all current pairs require grade review',()=>{
 for(const [index,r] of audit.routes.entries()){
  const [a,b,coords]=paths[index]
  assert.deepEqual(r.pair,[a,b])
  assert.equal(r.nodes[0],audit.landmarks[a].node)
  assert.equal(r.nodes.at(-1),audit.landmarks[b].node)
  assert.equal(r.nodes.length,coords.length)
  assert.equal(r.waysPerEdge.length,coords.length-1)
  assert.ok(Math.abs(r.approxMetres-route(index).meters)<2)
  assert.ok(r.gradeReview.length>0)
  for(const [i,id] of r.waysPerEdge.entries()){
   assert.equal(audit.ways[id].tags.highway,'footway')
   assert.equal(r.gradeReview.includes(id),Boolean(audit.gradeReviewWays[id]))
   const path=features.find(([type,wid])=>type==='foot'&&wid===id)?.[2]
   assert.ok(path?.some((p,j)=>j>0&&[p,path[j-1]].map(String).sort().join('|')===coords.slice(i,i+2).map(String).sort().join('|')))
  }
 }
})
