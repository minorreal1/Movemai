import test from 'node:test'
import assert from 'node:assert/strict'
const data=new Map([['movemai-preview-save-choice-v42','practice']])
globalThis.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
const {beginRound,finishRound,wallet,today,timerTicket,finishTimers}=await import('./public/relay/practice.mjs')
const {LEVELS,KEY,derive,transact}=await import('./public/relay/buddy-room/save-slot.mjs')
const {periods}=await import('./public/island/stats.mjs')
const {Series}=await import('./public/island/field-motion/rounds.mjs')
test('6 games × 2 modes × 2 difficulties, one-use credit after eight actions, with no speed or score bonus',()=>{
 for(const [game,t,c] of [['runner',12,22],['orbit',10,18],['court',12,22],['bloom',8,16],['lift',10,20],['relay',10,20]]){
  for(const input of ['touch','camera'])for(const hard of [false,true]){
   data.delete(KEY)
   const s=new Series(game,hard),ticket=beginRound(input,game,hard)
   for(let i=0;i<7;i++)s.collect()
   assert.equal(finishRound(beginRound(input,game,hard),s).ok,false)
   assert.equal(wallet().balance,'100')
   s.collect()
   const value=input==='camera'?c+4*hard:t+2*hard
   assert.equal(finishRound(ticket,s).coins,value)
   assert.equal(finishRound(ticket,s).code,'duplicate')
   assert.equal(wallet().balance,String(100+value))
   const tamper=wallet().state.events
   tamper[0].round.score=2000
   assert.equal(derive(tamper),null)
  }
 }
})
test('Prompt timers, resume IDs, partial completion, slot isolation and shop settlement',()=>{
 data.delete(KEY)
 const done=Array(8).fill(0)
 for(const [duration,amount] of [[240,32],[465,48],[600,56]]){
  const key=timerTicket()
  assert.equal(finishTimers(key,duration,[...done,1]).ok,false)
  assert.equal(finishTimers({...key,trial:true},duration,done).ok,false)
  assert.equal(finishTimers(key,duration,done).coins,amount)
  assert.equal(finishTimers(JSON.parse(JSON.stringify(key)),duration,done).code,'duplicate')
 }
 assert.equal(wallet().balance,'236')
 for(const level of [2,3]){
  const tx=transact(wallet().state,{type:'upgrade',level,id:'upgrade-level-'+level,day:today()})
  assert(tx.ok);data.set(KEY,JSON.stringify(tx.state))
 }
 assert.equal(wallet().balance,'106')
 const old=wallet().state.events
 for(const e of old)if(e.type==='upgrade')delete e.rate
 assert.equal(derive(old).balance,76)
 old.at(-1).rate=99;assert.equal(derive(old),null)
})
test('Thailand periods count only actual ledger rounds, separate missing time and score',()=>{
 const make=(d,score,hard=false)=>({id:'touch-test',type:'practice',day:d,delta:10,round:score?{game:'orbit',score,seconds:22,hard}:undefined})
 const [a,b]=periods([make('2026-12-31',900),make('2027-01-01',1000),make('2026-12-26'),make('2026-12-25',1100),make('2027-01-02',850),make('2027-01-01',950,true)],7,'2027-01-01')
 assert.deepEqual([a.count,a.timed,a.seconds,a.records.size,b.count],[4,3,66,2,1])
 assert.equal(a.records.get('orbit/touch/false').round.score,1000)
 assert.equal(periods([],1)[0].count,0)
})
test('Upgrade curve is nondecreasing, each increase at most 10 M after initial purchase',()=>{
 const p=LEVELS.map(l=>l.price)
 assert.equal(p.length,60)
 assert(p.slice(2).every((n,i)=>n>=p[i+1]&&n-p[i+1]<=10))
 assert.equal(p.reduce((s,n)=>s+n),7510)
})

test('MovePlay retry is one-use, validated and bound to the same day, save and buddy',t=>{
 const before=new Map(data)
 try{
  const series={count:8,id:'orbit',hard:false,points:950,elapsed:17000}
  const write=localStorage.setItem
  let fail=true
  const attempts=[]
  t.mock.method(localStorage,'setItem',(key,raw)=>{
   attempts.push(JSON.parse(raw).events.at(-1))
   if(fail)throw Error('storage full')
   write(key,raw)
  })
  data.delete(KEY)
  const ticket=beginRound('camera','orbit',false)
  const one=finishRound(ticket,series)
  assert.equal(typeof one.retry,'function')
  assert.equal(finishRound(ticket,series).code,'duplicate')
  series.points=1200
  const two=one.retry()
  assert.equal(one.retry().code,'duplicate')
  fail=false
  assert.equal(two.retry().coins,18)
  assert.equal(two.retry().code,'duplicate')
  assert.deepEqual(attempts,[attempts[0],attempts[0],attempts[0]])
  assert.equal(attempts[0].round.score,950)
  assert.equal(wallet().balance,'118')
  fail=true
  const attempt=()=>finishRound(beginRound('touch','orbit',false),series)
  const slot='movemai-preview-save-choice-v42'
  for(const key of [slot,KEY,'mm-club-buddy']){
   const old=data.get(key),r=attempt()
   data.set(key,key===slot?'test':key===KEY?'{}':'lop')
   assert.equal(r.retry().code,'changed')
   if(old===undefined)data.delete(key);else data.set(key,old)
   assert.equal(r.retry().code,'duplicate')
  }
  series.count=7
  assert.equal(attempt().code,'incomplete')
  assert.equal(finishRound(beginRound('gift')).retry,undefined)
  fail=false;series.count=8
  for(let i=1;i<6;i++)assert.ok(attempt().ok)
  assert.equal(attempt().code,'cap')
  assert.equal(attempt().retry,undefined)
 }finally{data.clear();for(const [k,v] of before)data.set(k,v)}
})
