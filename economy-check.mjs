import test from 'node:test';import assert from 'node:assert/strict';
import * as old from './originals/engine.mjs';
import * as e from './public/relay/buddy-room/engine.mjs';
import {estate} from './public/relay/buddy-room/estate.mjs';
import {companionArt} from './public/relay/buddy-room/companion.mjs';
let serial=0;const ev=(type,rest={})=>({type,id:'test-event-'+String(++serial).padStart(5,'0'),day:'2026-12-25',...rest});
function apply(s,event){let r=e.transact(s,event);assert.equal(r.ok,true,JSON.stringify(r));return r.state}
test('old wallet, theme, level, owned item, per-pet XP migration identical',()=>{
 let s=old.read(null);s=old.transact(s,ev('practice',{buddy:'milo'})).state;s=old.transact(s,ev('upgrade',{level:2})).state;s=old.transact(s,ev('buy',{item:'scarf'})).state;s=old.equip(s,'scarf');s.theme='forest';
 const read=e.read(JSON.stringify(s));assert.deepEqual(read,s);
 const {care,...derived}=e.derive(read.events)
 const previous=old.derive(s.events)
 assert.deepEqual(derived,{...previous,experience:{...previous.experience,capybara:0,monkey:0,turtle:0}})
 assert.equal(care.milo.rest,0);
});
test('actual debit, refresh, independent pets and care lanes',()=>{
 let s=e.read(null);s=apply(s,ev('care',{buddy:'milo',track:'rest',level:1}));let d=e.derive(s.events);assert.equal(d.balance,80);assert.equal(d.care.milo.rest,1);assert.equal(d.care.milo.play,0);assert.equal(d.care.british.rest,0);
 s=e.read(JSON.stringify(s));assert.equal(e.derive(s.events).care.milo.rest,1);s=apply(s,ev('care',{buddy:'british',track:'play',level:1}));assert.equal(e.derive(s.events).balance,60);
});
test('reject jump, invalid buddy/type, invalid extra field, duplicate, insufficient funds',()=>{
 let s=e.read(null);const first=ev('care',{buddy:'milo',track:'rest',level:1});s=apply(s,first);assert.equal(e.transact(s,first).code,'duplicate');
 for(const r of [{buddy:'milo',track:'rest',level:3},{buddy:'invalid',track:'rest',level:1},{buddy:'milo',track:'hack',level:1}])assert.equal(e.transact(s,ev('care',r)).ok,false);
 assert.equal(e.transact(s,ev('care',{buddy:'milo',track:'play',level:1,price:0})).ok,false);
 s=apply(s,ev('upgrade',{level:2}));assert.equal(e.transact(s,ev('care',{buddy:'milo',track:'rest',level:2})).code,'funds');assert.equal(e.derive(s.events).balance,20);
});
test('bounded eight levels, sequential prices, no new free currency, all existing 60 homes preserved',()=>{
 let s=e.read(null);for(let day=1;day<=10;day++)for(let i=0;i<6;i++)s=apply(s,{...ev('practice',{buddy:'milo'}),day:'2026-12-'+String(day).padStart(2,'0')});
 for(let i=1;i<=8;i++)s=apply(s,ev('care',{buddy:'milo',track:'rest',level:i}));assert.equal(e.derive(s.events).care.milo.rest,8);assert.equal(e.carePrice('rest',9),null);assert.equal(e.transact(s,ev('care',{buddy:'milo',track:'rest',level:9})).ok,false);assert.equal(e.derive(s.events).balance,720);const identity=({price,...item})=>item;assert.deepEqual(e.LEVELS.map(identity),old.LEVELS.map(identity));
 for(let lv=1;lv<=60;lv++)assert.ok(estate(lv).art.length);
});
test('10 original companion SVGs no image or script, unique art and articulated parts',()=>{const arts=old.BUDDIES.map(companionArt);assert.equal(new Set(arts).size,10);for(const a of arts){assert.match(a,/rig-tail/);assert.match(a,/rig-eyes/);assert.doesNotMatch(a,/<img|<script/i)}});
test('all 59 historical upgrades debit their original prices after the new rate schedule',()=>{
 const events=Array.from({length:550},(_,i)=>({...ev('practice',{buddy:'milo'}),day:new Date(Date.UTC(2026,0,1+Math.floor(i/6))).toISOString().slice(0,10)}))
 for(let level=2;level<=60;level++)events.push(ev('upgrade',{level}))
 const before=old.derive(events),after=e.derive(events)
 assert.equal(after.level,60)
 assert.equal(after.balance,before.balance)
 assert.deepEqual(after.history,before.history)
})
