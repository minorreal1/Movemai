import {test} from 'node:test';import assert from 'node:assert/strict';
import {read,derive,transact,choose,equip,reset,ITEMS,LEVELS,BUDDIES,START_COINS,DAY_CAP,PRACTICE_REWARD} from '../public/relay/buddy-room/engine.mjs';
const day='2026-12-24',id=n=>'demo-event-'+String(n).padStart(3,'0');
const e=(n,type,extra={})=>({id:id(n),day,type,...extra});
function doIt(s,ev){const r=transact(s,ev);assert.ok(r.ok);return r.state;}
test('real deterministic demo wallet: no arbitrary credit, no duplicate, six rounds max',()=>{
 let s=read(null);assert.equal(derive(s.events).balance,START_COINS);
 assert.equal(transact(s,e(0,'practice',{amount:999})).ok,false);
 for(let n=1;n<=DAY_CAP;n++)s=doIt(s,e(n,'practice'));
 assert.equal(derive(s.events).balance,START_COINS+DAY_CAP*PRACTICE_REWARD);
 assert.equal(transact(s,e(1,'practice')).code,'duplicate');
 assert.equal(transact(s,e(9,'practice')).code,'cap');
 s=doIt(s,{...e(9,'practice'),day:'2026-12-25'});assert.equal(derive(s.events).balance,240);
});
test('all 10 starters free; gear price enforced, equip only purchased items, no duplicate spend',()=>{
 let s=read(null);
 for(const b of BUDDIES){s=choose(s,b);assert.equal(s.buddy,b);assert.equal(derive(s.events).balance,100)}
 assert.equal(BUDDIES.length,10);assert.equal(choose(s,'unknown').buddy,s.buddy);
 assert.equal(equip(s,'scarf').equipped,null);s=doIt(s,e(12,'buy',{item:'scarf'}));assert.equal(derive(s.events).balance,65);
 assert.equal(transact(s,e(13,'buy',{item:'scarf'})).code,'owned');s=equip(s,'scarf');assert.equal(s.equipped,'scarf');
 s=doIt(s,e(14,'buy',{item:'cap'}));assert.equal(derive(s.events).balance,15);
 assert.equal(transact(s,e(15,'buy',{item:'crown'})).code,'funds');assert.deepEqual(derive(s.events).owned,['scarf','cap']);
 assert.equal(equip(s,null).equipped,null);
});
test('four ordered room levels, insufficient funds and honest refresh/reset',()=>{
 let s=read(null,'british');assert.equal(transact(s,e(0,'upgrade',{level:3})).code,'locked');
 s=doIt(s,e(1,'upgrade',{level:2}));assert.equal(derive(s.events).level,2);assert.equal(derive(s.events).balance,40);
 assert.equal(transact(s,e(2,'upgrade',{level:3})).code,'funds');for(let k=0;k<3;k++)s=doIt(s,e(10+k,'practice'));s=doIt(s,e(14,'upgrade',{level:3}));assert.equal(derive(s.events).level,3);
 for(let k=0;k<3;k++)s=doIt(s,e(15+k,'practice'));for(let k=0;k<5;k++)s=doIt(s,{...e(20+k,'practice'),day:'2026-12-25'});
 s=doIt(s,{...e(25,'upgrade',{level:4}),day:'2026-12-25'});assert.equal(derive(s.events).level,4);assert.equal(transact(s,e(26,'upgrade',{level:5})).code,'locked');
 const rebuilt=read(JSON.stringify({...s,balance:999999,level:100}));assert.equal(derive(rebuilt.events).balance,0);assert.equal(derive(rebuilt.events).level,4);assert.equal(rebuilt.buddy,'british');
 const cleared=reset(rebuilt);assert.equal(derive(cleared.events).balance,100);assert.equal(derive(cleared.events).level,1);assert.equal(cleared.buddy,'british');assert.equal(cleared.equipped,null);
});
test('corrupted or unexpected replay inputs never grant currency or unlocks',()=>{
 for(const x of [null,'broken',{version:1,buddy:'milo',equipped:'crown',events:[e(2,'buy',{item:'crown',price:0})]},{version:1,buddy:'milo',events:[e(1,'upgrade',{level:4})]},{version:1,buddy:'milo',events:[e(1,'practice'),e(1,'practice')]}]){
 let s=read(x);assert.equal(derive(s.events).balance,100);assert.equal(derive(s.events).level,1);assert.equal(s.equipped,null);assert.equal(derive(s.events).owned.length,0);}
});
