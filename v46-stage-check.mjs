import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gameStage} from './public/island/field-motion/stage.mjs'
import {Series,Practice,LiveRound} from './public/island/field-motion/rounds.mjs'
import {RunnerLive,RunnerPractice} from './public/island/field-motion/runner.mjs'
import {CourtLive,CourtPractice} from './public/island/field-motion/court.mjs'

test('A denied request and a Quick start retain the immersive fallback',async()=>{
 let calls=0
 const root={dataset:{},async requestFullscreen(){calls++;throw Error('unsupported')}}
 const doc={documentElement:root,fullscreenEnabled:true,addEventListener(){}}
 const stage=gameStage(doc,()=>assert.fail())
 stage.enter('touch',false)
 assert.equal(calls,0)
 assert.equal(root.dataset.playing,'touch')
 stage.leave()
 stage.enter('camera',true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(calls,1)
 assert.equal(root.dataset.playing,'camera')
 stage.leave()
 assert.equal(root.dataset.playing,undefined)
})
test('External fullscreen exit pauses once, while manual exit releases ownership',async()=>{
 let change,pauses=0,exits=0
 const root={dataset:{},async requestFullscreen(){doc.fullscreenElement=root;change()}}
 const doc={documentElement:root,fullscreenEnabled:true,addEventListener(key,fn){change=fn},
  async exitFullscreen(){exits++;doc.fullscreenElement=null;change()}}
 const stage=gameStage(doc,()=>pauses++)
 stage.enter('camera',true)
 await Promise.resolve()
 doc.fullscreenElement=null;change();change()
 assert.equal(pauses,1)
 stage.leave()
 stage.enter('touch',true)
 await Promise.resolve()
 stage.leave()
 assert.equal(pauses,1)
 assert.equal(exits,1)
})
test('Replay mirrors only lateral cues, keeps center and squat phases and allows six full games',()=>{
 for(const id of ['runner','court','relay','orbit','lift','bloom']){
  const series=new Series(id,false,true)
  series.mirrored=true
  const game=id==='runner'?new RunnerPractice(series):id==='court'?new CourtPractice(series):new Practice(id,series)
  const camera=id==='runner'?new RunnerLive(series):id==='court'?new CourtLive(series):new LiveRound(id,series)
  if(camera.body)camera.body.mirrored=true
  assert.equal(game.target,camera.target,id)
  assert.equal(game.target,id==='lift'?-1:1,id)
  for(let i=0;i<16&&!game.finished;i++){
   assert.ok(game.hit(game.target))
   series.advance(i*30)
  }
  assert.ok(game.finished,id)
  assert.equal(series.count,8,id)
 }
})
