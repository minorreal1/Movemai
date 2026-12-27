import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {planner,storeKey,instant,localStamp,valid} from './public/relay/match-schedule.mjs'
const venues=JSON.parse(readFileSync(new URL('./public/relay/venues.json',import.meta.url)))
const fixture={venue:venues[0].id,sport:venues[0].sports[0],date:'2099-01-01',time:'12:30',capacity:5,party:true}
const memory=()=>{const map=new Map();return ()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)})}

test('schedule accepts only future Bangkok times, valid dates, real venue sports and integer sizes',()=>{
  assert.equal(instant(fixture),Date.parse('2099-01-01T05:30:00Z'))
  assert.equal(localStamp(instant(fixture)),'2099-01-01T12:30')
  for(const bad of [{date:'2099-02-29'},{date:'2000-01-01'},{time:'24:30'},{venue:'unknown'},{sport:'invalid'},{capacity:1},{capacity:21},{capacity:3.1}])
    assert.equal(valid({...fixture,...bad},venues),false)
})
test('preserves v2 private draft and parties without reviving deleted sessions',()=>{
  const store=memory(),key='mm-match-private-plan-v1'
  store().setItem(key, JSON.stringify(fixture))
  store().setItem('mm-match-demo-parties-v1',JSON.stringify([{...fixture,id:'old',joined:true}]))
  const db=planner(venues,store), list=db.snapshot()
  assert.equal(list.length,2)
  assert.equal(list[0].party,false)
  assert.equal(list[1].joined,true)
  for(const x of list)assert.equal(db.act('delete',x.id),'ok')
  assert.equal(planner(venues,store).snapshot().length,0)
  assert.equal(store().getItem(key),JSON.stringify(fixture))
})
test('practice guest needs current local code, cannot join twice, can leave after lock',()=>{
  const store=memory(),db=planner(venues,store)
  assert.equal(db.act('save',null,fixture),'ok')
  const [{id,code}]=db.snapshot()
  assert.equal(db.act('join',null,'bad'),'invalid')
  assert.equal(db.act('join',null,code.toLowerCase()),'ok')
  assert.equal(db.act('join',null,code),'joined')
  assert.equal(db.act('lock',id),'ok')
  assert.equal(db.act('leave',id),'ok')
  assert.equal(db.act('join',null,code),'invalid')
  db.act('lock',id);db.act('rotate',id)
  assert.equal(db.act('join',null,code),'invalid')
  assert.equal(db.act('join',null,db.snapshot()[0].code),'ok')
  assert.equal(planner(venues,store).snapshot()[0].joined,true)
})
test('private plans are sorted, editable, isolated from host actions, and contain no extra data',()=>{
  const store=memory(),db=planner(venues,store)
  const plan={...fixture,party:false}
  db.act('save',null,{...plan,ignoreMe:'unexpected'})
  assert.equal(db.act('save',null,plan),'duplicate')
  db.act('save',null,{...plan,time:'07:00'})
  const [x,y]=db.snapshot()
  assert.equal(x.time,'07:00')
  assert.equal(y.ignoreMe,undefined)
  assert.equal(db.act('lock',x.id),'invalid')
  assert.equal(db.act('save',x.id,{...plan,time:'06:00'}),'ok')
  assert.equal(planner(venues,store).snapshot()[0].time,'06:00')
})
test('temporary mode and stale-tab protection',()=>{
  const temp=planner(venues,()=>{throw Error()})
  temp.act('save',null,fixture)
  assert.equal(temp.temporary,true)
  assert.equal(temp.snapshot().length,1)
  const store=memory(),a=planner(venues,store),b=planner(venues,store)
  a.act('save',null,fixture)
  assert.equal(b.act('save',null,{...fixture,time:'07:00'}),'stale')
  assert.equal(JSON.parse(store().getItem(storeKey))[0].time,'12:30')
})
