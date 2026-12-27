import test from 'node:test'
import assert from 'node:assert/strict'
const data=new Map([['movemai-preview-save-choice-v42','practice']])
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const {beginRound,finishRound,wallet,today,goal,activity}=await import('./public/relay/practice.mjs')
const {KEY,transact}=await import('./public/relay/buddy-room/save-slot.mjs')
test('Bangkok day changes at 17:00 UTC',()=>{
 assert.equal(today(new Date('2026-12-31T16:59:59Z')),'2026-12-31')
 assert.equal(today(new Date('2026-12-31T17:00:00Z')),'2027-01-01')
})
test('A real saved round pays once, can be spent, and shares a daily maximum',()=>{
 const ticket=beginRound('touch')
 assert.equal(wallet().balance,'100')
 assert.equal(finishRound(ticket).balance,'120')
 assert.equal(finishRound(ticket).code,'duplicate')
 assert.equal(finishRound({}).code,'duplicate')
 assert.equal(activity(wallet().state.events[0]),'Move Play')
 const before=goal(true)
 const tx=transact(wallet().state,{id:'house-level-2',type:'upgrade',level:2,day:today()})
 assert.ok(tx.ok)
 data.set(KEY,JSON.stringify(tx.state))
 assert.notEqual(goal(true),before)
 for(let i=0;i<5;i++)assert.ok(finishRound(beginRound(i%2?'gift':'camera')).ok)
 assert.equal(finishRound(beginRound('classic')).code,'cap')
 assert.equal(wallet().count,6)
})
test('Corruption, disabled storage and slot switches fail closed',()=>{
 data.set(KEY,'{')
 assert.equal(finishRound(beginRound('gift')).ok,false)
 assert.equal(data.get(KEY),'{')
 data.delete(KEY)
 const ticket=beginRound('gift')
 data.clear()
 assert.equal(finishRound(ticket).ok,false)
 assert.equal(data.size,0)
 globalThis.localStorage={getItem(){throw Error('blocked')}}
 assert.equal(wallet(),null)
 assert.equal(finishRound(beginRound('touch')).ok,false)
})
