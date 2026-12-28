import test from 'node:test'
import assert from 'node:assert/strict'
import {orbitGoal, PalmRound} from './public/island/field-motion/engine.mjs'
import {Series,LiveRound,Practice} from './public/island/field-motion/rounds.mjs'
import {arena} from './public/island/field-motion/arena.mjs'

function palm(x=.5,y=.5){
 const h=Array.from({length:21},()=>({x:1-x,y}))
 h[5].x-=.05;h[17].x+=.05
 return h
}
test('Orbit keeps all three trace frames through 250ms spacing and rejects stale samples',()=>{
 for(const ms of [200,225,226,240,250,251]){
  const round=new PalmRound()
  let n=0
  for(const x of [...Array(16).fill(.5),.42,.35])round.input(palm(x),++n*ms)
  assert.equal(round.score,ms<=250?1:0)
 }
})
test('Rendered practice stars agree with direct touches and crossing swipes on eight beats, both sides, both levels',()=>{
 globalThis.matchMedia=()=>({matches:false})
 const rings=[],ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),arc(...a){rings.push(a)}},{get:(o,k)=>o[k]??(()=>{})})
 for(const hard of [false,true])for(const mirrored of [false,true]){
  const series=new Series('orbit',hard),game=new Practice('orbit',series)
  series.mirrored=mirrored
  const positions=new Set()
  for(let i=0;i<8;i++){
   const g=orbitGoal(null,i,game.target,hard)
   positions.add([g.x,g.y].join())
   series.since=.60*series.interval
   rings.length=0;arena(ctx,'orbit',game,null,false)
   assert.ok(rings.some(([x,y])=>x===640*g.x&&y===480*g.y))
   assert.equal(game.aim(g.x,.1),false)
   assert.equal(game.aim(g.x,.1,{x:.5,y:.1}),false)
   assert.equal(game.score,i)
   assert.ok(i%2?game.aim(g.x+.13*g.side,g.y,{x:.5,y:g.y}):game.aim(g.x,g.y))
  }
  assert.equal(positions.size,8)
  assert.equal(series.points,1200)
  assert.equal(game.hit(game.target),false)
 }
})
test('Orbit calibrates off center and recognizes eight real sweep trajectories with neutral, beat, mirror and stale guard',()=>{
 for(const hard of [false,true])for(const mirrored of [false,true]){
  const series=new Series('orbit',hard),game=new LiveRound('orbit',series)
  series.mirrored=game.body.mirrored=mirrored
  let t=0
  const x=mirrored?.60:.40,y=mirrored?.65:.35
  const feed=(px=x,py=y)=>game.input(palm(px,py),t+=50)
  for(let k=0;k<12;k++)feed()
  for(let i=0;i<8;i++){
   for(let k=0;k<6||series.beat<.39;k++)feed()
   const g=orbitGoal(game.origin,i,game.target,hard)
   for(let j=1;j<=4;j++)feed(x+(g.x-x)*j/4,y+(g.y-y)*j/4)
   assert.equal(game.score,i+1)
   if(i===3)game.pause()
  }
  assert.equal(game.finished,true)
  assert.equal(feed().score,8)
 }
})
for(const id of ['bloom','relay','lift'])test(id+' completes eight calibrated poses in both levels and on mirrored replay',()=>{
 for(const hard of [false,true])for(const mirrored of [false,true]){
  const series=new Series(id,hard),game=new LiveRound(id,series)
  series.mirrored=game.body.mirrored=mirrored
  let t=0
  function frame(active=false){
   const p=Array.from({length:33},()=>({}))
   for(const sign of [-1,1]){
    const put=(i,x,y)=>p[i+(sign===1?1:0)]={x:1-x,y,visibility:.97,presence:.99}
    const down=active&&id==='lift',shift=down?.055:0
    put(11,.5+.09*sign,.30+shift);put(23,.5+.07*sign,.55+shift)
    put(25,.5+(down?.02:.07)*sign,.73+.4*shift);put(27,.5+.07*sign,.92)
    const flower=series.flower(game.baseline)
    if(active&&id==='bloom'&&sign===flower.side)put(15,flower.x,flower.y)
    else if(active&&id==='relay'&&(!game.target||sign===game.target))put(15,.5+.21*sign,.21)
    else put(15,.5+.08*sign,.45)
   }
   return game.input(p,t+=50)
  }
  for(let k=0;k<12;k++)frame()
  for(let i=0;i<8;i++){
   for(let k=0;k<10;k++)frame()
   for(let k=0;k<14;k++)frame(true)
   if(id==='lift')assert.equal(game.score,i)
   for(let k=0;k<10;k++)frame()
   assert.equal(game.score,i+1)
   if(i===4)game.pause()
  }
  assert.equal(game.finished,true)
  assert.equal(frame().score,8)
 }
})

