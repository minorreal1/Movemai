import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=path=>read('public/'+path,'utf8')
test('Both lobby routes keep After Class and open the field pilot by default',()=>{
 for(const page of ['index.html','island/index.html']){
  const html=file(page)
  assert.match(html,/data-scene="bell"/)
  assert.match(html,/id="fieldStage"/)
  assert.match(html,/relay\/field.html/)
  assert.doesNotMatch(html,/data-look=|pixelScene|Track Club|Winter|Buddy HQ/)
  assert.match(html,/MoveMate<\/b>/)
 }
})
test('The current modes share the After Class stylesheet and preserve the historical room link',()=>{
 for(const page of ['index.html','relay/buddy-room/index.html','relay/warmup.html','relay/field.html','relay/match.html','island/field-motion/index.html']){
  assert.match(file(page),/href="\/relay\/afterclass.css"/)
  assert.doesNotMatch(file(page),/Buddy HQ/)
 }
 assert.match(file('index.html'),/relay\/buddy-room\/index.html/)
})
