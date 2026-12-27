import {test} from 'node:test'
import assert from 'node:assert/strict'
import {setProgress} from './public/island/field-motion/sets.mjs'
test('3 games, explicit resume, reject stale duplicate and clear on completion',()=>{
 let text
 const store=()=>({getItem:()=>text,setItem:(_,v)=>text=v,removeItem:()=>text=null})
 const first=setProgress(store)
 first.start('small')
 assert.equal(first.now.id,'orbit')
 assert.equal(first.complete('runner'),false)
 assert.ok(first.complete('orbit'))
 const resumed=setProgress(store)
 assert.equal(resumed.now.id,'relay')
 assert.equal(resumed.complete('orbit'),false)
 assert.ok(resumed.complete('relay'))
 assert.ok(resumed.complete('bloom'))
 assert.equal(text,null)
 assert.ok(!resumed.now)
})
test('blocked or malformed session storage and manual stop are safe',()=>{
 const sets=setProgress(()=>{throw Error()})
 sets.start('full')
 assert.ok(sets.complete('bloom'))
 assert.equal(sets.now.id,'court')
 sets.clear()
 assert.ok(!sets.now)
 assert.ok(!setProgress(()=>({getItem:()=>'{"name":"__proto__","index":8}'})).now)
})
