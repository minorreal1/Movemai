import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as original from './public/relay/buddy-room/engine.mjs'

const script='./public/relay/buddy-room/save-slot.mjs'
const storage=new Map()
globalThis.localStorage={
 getItem:key=>storage.get(key)??null,
 setItem:(key,value)=>storage.set(key,String(value))
}
let serial=0
const event=(type,data={})=>({id:'preview-'+(++serial),day:'2026-12-31',type,...data})

test('private preview: purchase every item, grow all eight companions and one 60-stage home, switch and restore',async()=>{
 const source=original.transact(original.read(null,'fox'),event('buy',{item:'scarf'})).state
 const previous=new Map([[original.KEY,JSON.stringify(source)],['mm-club-buddy','fox'],['mm-buddy-style-v1-milo','{"version":1,"coat":4,"days":19}']])
 for(const [key,value] of previous)localStorage.setItem(key,value)
 const testSave=await import(script)
 const nursery=await import('./public/relay/buddy-room/nursery.mjs')
 assert.equal(testSave.trial,true)
 assert.equal(testSave.balanceLabel(testSave.derive([]).balance),'∞')
 assert.equal(testSave.read(JSON.stringify(source)).events.length,0)
 assert.equal(testSave.transact(source,event('upgrade',{level:2})).code,'invalid')
 assert.equal(nursery.profile('milo').days,0)
 assert.equal(nursery.storeStyle('milo',{days:5,coat:2}),true)
 assert.equal(nursery.profile('milo').days,5)
 assert.equal(nursery.storageKey('milo'),testSave.STYLE+'milo')
 let s=testSave.read(null)
 const spend=(type,data)=>{
  const tx=testSave.transact(s,event(type,data))
  assert.equal(tx.ok,true,JSON.stringify(data))
  s=tx.state
 }
 assert.equal(testSave.transact(s,event('upgrade',{level:4})).code,'locked')
 for(const item of [...original.ITEMS,...original.DECORS])spend('buy',{item:item.id})
 assert.equal(testSave.transact(s,event('buy',{item:'scarf'})).code,'owned')
 assert.equal(testSave.transact(s,s.events[0]).code,'duplicate')
 for(let level=2;level<=60;level++)spend('upgrade',{level})
 const {STARTERS}=await import('./public/relay/buddy-room/life.mjs')
 for(const buddy of STARTERS){
  s=original.choose(s,buddy)
  for(const {id:track} of original.CARE_TRACKS)for(let level=1;level<=8;level++)spend('care',{buddy,track,level})
  for(const item of ['scarf','round','cap'])s=testSave.equip(s,item)
  assert.equal(original.wearing(s).length,3)
 }
 s=testSave.toggleDecor(s,'plant')
 for(let i=0;i<original.DAY_CAP;i++)spend('practice',{buddy:s.buddy})
 assert.equal(testSave.transact(s,event('practice',{buddy:s.buddy})).code,'cap')
 const raw=JSON.stringify(s)
 assert.doesNotMatch(raw,/Infinity|balance/)
 localStorage.setItem(testSave.KEY,raw)
 localStorage.setItem(testSave.PREF,s.buddy)
 assert.equal(original.read(raw).events.length,0)
 assert.equal(original.transact(s,event('buy',{item:'scarf'})).code,'invalid')
 let reloads=0
 globalThis.location={reload(){reloads++}}
 const label={},button={}
 testSave.switchControl((th,en)=>en,label,button)
 assert.match(label.textContent,/Test save/)
 button.onclick()
 assert.equal(reloads,1)
 const regular=await import(script+'?practice')
 assert.equal(regular.trial,false)
 assert.equal(regular.KEY,original.KEY)
 assert.equal(regular.balanceLabel(regular.derive(source.events).balance),'65')
 assert.deepEqual(regular.read(localStorage.getItem(regular.KEY)),source)
 assert.equal(regular.transact(source,event('buy',{item:'crown'})).code,'funds')
 assert.equal(regular.STYLE,'mm-buddy-style-v1-')
 assert.equal(regular.PREF,'mm-club-buddy')
 assert.equal(regular.changeSlot(),true)
 const again=await import(script+'?test')
 const restored=again.read(localStorage.getItem(again.KEY)),d=again.derive(restored.events)
 assert.equal(d.balance,Infinity)
 assert.equal(d.level,60)
 assert.deepEqual(restored.decor,['plant'])
 for(const buddy of STARTERS){
  assert.deepEqual(d.care[buddy],{nutrition:8,play:8,rest:8})
  assert.equal(original.wearing(restored,buddy).length,3)
 }
 assert.equal(again.buddyProgress(restored).xp,60)
 assert.equal(again.reset(restored).version,42)
 for(const [key,value] of previous)assert.equal(localStorage.getItem(key),value)
})

test('storage blocked: never silently switch to the original save, and never send wallet data',async()=>{
 globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}
 const blocked=await import(script+'?blocked')
 assert.equal(blocked.trial,true)
 assert.equal(blocked.changeSlot(),false)
 assert.notEqual(blocked.KEY,original.KEY)
 assert.doesNotMatch(readFileSync(script,'utf8'),/fetch\(|sendBeacon|XMLHttpRequest|\/api\//)
})
