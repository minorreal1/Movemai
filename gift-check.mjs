import test from 'node:test'
import assert from 'node:assert/strict'
import {Round} from './public/relay/gift/round.mjs'
for(const speed of [false,true])test('Gift Catch complete round, speed='+speed,()=>{
 const r=new Round(speed,()=>.2)
 for(let i=0;i<4000&&!r.done;i++){r.aim=r.gift.x;r.tick(16)}
 assert.equal(r.score,12);assert.equal(r.streak,12);assert.ok(r.done)
 r.tick(50);assert.equal(r.score,12)
})
test('Dropped and inactive frames cannot change a round',()=>{
 const r=new Round()
 r.tick(130,false);r.tick(1000);r.tick(NaN)
 assert.equal(r.time,0)
})
test('Miss resets streak, no credit for aiming away',()=>{
 const r=new Round(false,()=>0)
 r.aim=35
 while(!r.count)r.tick(20)
 assert.equal(r.score,1)
 r.aim=260
 while(r.count===1)r.tick(20)
 assert.equal(r.score,1);assert.equal(r.best,1);assert.equal(r.streak,0)
})
