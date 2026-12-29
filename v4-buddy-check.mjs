import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STARTERS,ACTIONS,tasks,care,progress,available} from './public/relay/buddy-room/life.mjs'
import {estate,names} from './public/relay/buddy-room/estate.mjs'
import {normalize} from './public/relay/buddy-room/nursery.mjs'
import {choose,read,derive,ITEMS,wearing,equip,transact,LEVELS} from './public/relay/buddy-room/engine.mjs'
let serial=0
function apply(s,type,data={}){
 const event={id:'ledger-event-'+(++serial),day:new Date(Date.UTC(2026,0,serial)).toISOString().slice(0,10),type,...data}
 const r=transact(s,event)
 assert.equal(r.ok,true,JSON.stringify(event))
 return r.state
}
function fund(s,cost){
 let balance=derive(s.events).balance
 while(balance<cost){s=apply(s,'practice',{buddy:'milo'});balance+=20}
 return s
}
test('eight distinct care routines and five original rollback rigs',()=>{
 assert.equal(STARTERS.length,8)
 for(let i=0;i<4;i++)assert.equal(new Set(STARTERS.map(id=>tasks(id)[i][0])).size,8)
 for(const id of ['milo','british','hamster','lop','cockatiel']){
  const base='public/relay/buddy-room/models/'+id
  const file=readFileSync(base+'.glb')
  assert.equal(file.toString('ascii',0,4),'glTF')
  assert.equal(file.readUInt32LE(8),file.length)
  const glb=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)))
  assert.ok(glb.nodes.length>=20&&file.length<500000)
  assert.ok(glb.nodes.some(x=>x.name.startsWith('Head')))
  assert.equal(readFileSync(base+'.webp').toString('ascii',8,12),'WEBP')
 }
})
test('two independent daily pairs, breaks without penalties, stages unlock palettes',()=>{
 const c={nutrition:0,play:0,rest:0}
 let s=normalize()
 for(const day of [20261220,20261230,20270101,20270103]){
  for(const a of ACTIONS.toReversed()){
   s=care(s,a,day);assert.equal(care(s,a,day),s)
  }
  assert.equal(s.days,s.playDays)
 }
 assert.equal(progress(s,0,c).stage,2)
 assert.equal(progress(normalize(),20,{...c,rest:3}).stage,1)
 assert.equal(available(2,1),false);assert.equal(available(2,2),true)
 assert.equal(available(-1,2),false)
})
test('v1 gear migrates, three slots persist per buddy and purchases are universal',()=>{
 let s=apply(read(null,'fox'),'buy',{item:'scarf'})
 s=read({...s,outfits:{fox:'scarf'},equipped:'scarf'})
 assert.deepEqual(wearing(s),['scarf'])
 for(const item of ITEMS){
  if(item.id!=='scarf')s=apply(fund(s,item.price),'buy',{item:item.id})
  assert.equal(transact(s,{type:'buy',id:'duplicate-item',day:'2026-12-27',item:item.id}).code,'owned')
  for(const id of STARTERS){
   s=read(JSON.stringify(equip(choose(s,id),item.id)))
   const list=wearing(s);assert.ok(list.includes(item.id))
   assert.equal(new Set(list.map(i=>ITEMS.find(x=>x.id===i).slot)).size,list.length)
  }
 }
 for(const id of STARTERS)assert.equal(wearing(s,id).length,3)
 assert.deepEqual(wearing(s,'fox'),['scarf'])
 assert.equal(wearing(equip(s,s.equipped)).length,2)
 assert.deepEqual(wearing(equip(s,null)),[])
 assert.equal(derive(s.events).owned.length,15)
})
test('all 60 distinct construction steps replay with original debit prices',()=>{
 let s=read(null),last=''
 assert.equal(new Set(names.map(a=>a[1])).size,60)
 for(const {level,price} of LEVELS){
  const {art,box}=estate(level)
  assert.equal(box,'0 0 720 450')
  assert.ok(art.startsWith(last))
  assert.equal(art.match(/data-level=/g).length,level)
  last=art.slice(0,-4)
  if(level===1)continue
  s=fund(s,price)
  const before=derive(s.events).balance
  s=read(JSON.stringify(apply(s,'upgrade',{level})))
  const d=derive(s.events)
  assert.equal(d.level,level);assert.equal(before-d.balance,price)
 }
 assert.equal(transact(s,{id:'no-more-steps',day:'2029-02-01',type:'upgrade',level:61}).code,'locked')
})
