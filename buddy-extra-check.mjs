import test from 'node:test'
import assert from 'node:assert/strict'
import {profile,storeStyle,storageKey,normalize,tend,growth,portrait,dayId} from './public/relay/buddy-room/nursery.mjs'
import {BUDDIES,KEY,read,derive} from './public/relay/buddy-room/engine.mjs'
const data=new Map()
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
test('v1 wallet remains untouched across style, reload and care actions for all pets',()=>{
 const wallet=JSON.stringify(read(null));data.set(KEY,wallet)
 BUDDIES.forEach((id,n)=>{
  assert(storeStyle(id,{coat:n%5,size:n%3,gaze:n%3,mood:n%3,charm:n%4}))
  const s=tend(tend(profile(id),'bath',20261225),'feed',20261225)
  assert(storeStyle(id,s));assert.deepEqual(profile(id),s)
 })
 assert.equal(data.get(KEY),wallet);assert.equal(derive(read(data.get(KEY)).events).balance,100)
 assert.equal(profile('milo').coat,0);assert.equal(profile('corgi').coat,2)
})
test('care days are per companion, non-punitive and idempotent',()=>{
 const day=dayId(new Date(2026,11,25));assert.equal(day,20261225)
 const fed=tend(null,'feed',day);assert.equal(fed.days,0)
 const both=tend(fed,'bath',day);assert.equal(both.days,1)
 assert.deepEqual(tend(both,'feed',day),both)
 assert.equal(tend(tend(both,'bath',day+2),'feed',day+2).days,2)
 assert.equal(tend(fed,'bath',day+1).days,0)
})
test('baby, junior and adult growth uses existing earned XP and completed care days',()=>{
 const s=normalize()
 assert.deepEqual([0,30,80].map(x=>growth(s,x).stage),[0,1,2])
 assert.equal(growth({...s,days:2},10).stage,1)
 assert(growth(s,0).scale<growth(s,30).scale && growth(s,30).scale<growth(s,80).scale)
})
test('distinct holiday sprites, eye and coat variants, invalid local preferences rejected',()=>{
 for(const id of BUDDIES){
  for(const [key,n] of Object.entries({iris:4,gaze:3,coat:5,charm:4,mood:3})){
   assert.equal(new Set(Array.from({length:n},(_,i)=>portrait(id,{[key]:i}))).size,n)
  }
 }
 assert.doesNotMatch(portrait('milo',{coat:'<script>',gaze:'NaN',charm:'<img'}),/<img|script/i)
 data.set(storageKey('milo'),'broken')
 assert.equal(storeStyle('milo',{coat:3}),false);assert.equal(data.get(storageKey('milo')),'broken')
 assert.equal(storeStyle('x',{}),false)
})
