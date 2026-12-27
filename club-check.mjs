import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './db/club.mjs'
const origin='https://private.example'
const time=Date.parse('2027-02-01T00:00:00+07:00')
const plan={action:'create',venue:'kku-tennis',sport:'tennis',date:'2027-02-04',time:'15:00',capacity:2}
function fixture(testGuests=true){
 const sql=new DatabaseSync(':memory:')
 sql.exec('PRAGMA foreign_keys=ON')
 for(const path of readdirSync('drizzle').sort().filter(f=>f.endsWith('.sql')))sql.exec(readFileSync('drizzle/'+path,'utf8'))
 const db={
  prepare(text){const s=sql.prepare(text);return {bind(...v){return {
   first:()=>s.get(...v),all:()=>({results:s.all(...v)}),run:()=>({meta:s.run(...v)})
  }}}},
  batch(items){sql.exec('BEGIN');try{const result=items.map(q=>q.run());sql.exec('COMMIT');return result}catch(e){sql.exec('ROLLBACK');throw e}}
 }
 async function user(uid,data,now=time,headers={}){
  const req=new Request(origin+'/api/club',data===undefined?{}:{method:'POST',headers:{'content-type':'application/json',origin,...headers},body:JSON.stringify(data)})
  const res=await serve(req,db,uid,now,testGuests)
  assert.match(res.headers.get('cache-control'),/no-store/)
  return res.json()
 }
 return {user,sql}
}
test('identity, origin, bounded JSON, permitted venues and time limits',async()=>{
 const {user}=fixture()
 assert.equal((await user(undefined)).error,'auth')
 assert.equal((await user('host',plan,time,{origin:'https://unrelated.example'})).error,'forbidden')
 for(const spec of [{venue:'private'},{sport:'cycling'},{capacity:1},{capacity:21},{date:'2027-02-29'},{date:'2027-03-07'},{lat:16.4},{user:'a'},{message:'X'.repeat(1200)}]){
  assert.equal((await user('host',{...plan,...spec})).error,'invalid')
 }
 assert.deepEqual((await user('host')).parties,[])
})
test('independent identities, same-account reload, no code or private identities in listing',async()=>{
 const {user,sql}=fixture()
 const original=await user('owner-id',plan)
 assert.match(original.code,/^[0-9A-F]{12}$/)
 const id=original.parties[0].id
 assert.deepEqual((await user('owner-id')).parties,original.parties)
 assert.equal((await user('owner-id',plan)).error,'conflict')
 assert.equal((await user('owner-id',{action:'join',code:original.code})).error,'self')
 assert.deepEqual((await user('uninvited')).parties,[])
 const row=sql.prepare('SELECT * FROM parties').get()
 assert.notEqual(row.owner,'owner-id');assert.notEqual(row.invite,original.code)
 for(const action of ['rotate','lock','unlock','cancel','report','leave'])assert.equal((await user('uninvited',{action,id})).error,'forbidden')
 const join={action:'join',code:original.code}
 const concurrent=await Promise.all(['guest-a','guest-b'].map(id=>user(id,join)))
 const ok=concurrent.findIndex(r=>r.parties)
 assert.equal(concurrent.filter(r=>r.parties).length,1)
 const guest=['guest-a','guest-b'][ok]
 assert.equal(concurrent[ok].parties[0].host,false)
 assert.equal((await user(guest,join)).error,'conflict')
 assert.equal((await user('owner-id')).parties[0].count,2)
 assert.doesNotMatch(JSON.stringify(await user(guest)),/owner-id|guest-a|guest-b|code|invite/)
 assert.deepEqual((await user(guest,{action:'leave',id})).parties,[])
 await user('guest-c',join)
 await user('owner-id',{action:'cancel',id})
 assert.deepEqual((await user('guest-c')).parties,[])
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM members').get().n,0)
})
test('rotation, lock, expiry, rate cap and report quarantine',async()=>{
 const {user}=fixture(),first=await user('a',plan)
 const id=first.parties[0].id,host=action=>user('a',{action,id})
 const join=code=>({action:'join',code})
 const second=await host('rotate')
 assert.notEqual(second.code,first.code)
 assert.equal((await user('b',join(first.code))).error,'unavailable')
 await host('lock');assert.equal((await user('b',join(second.code))).error,'unavailable')
 await host('unlock')
 for(let j=0;j<5;j++)await user('c',join('INVALID'))
 assert.equal((await user('c',join(second.code))).error,'rate')
 assert.equal((await user('c',join(second.code),time+86400000)).error,'unavailable')
 assert.equal((await user('b',join(second.code))).parties[0].count,2)
 assert.deepEqual((await user('b',{action:'report',id})).parties,[])
 assert.equal((await host('unlock')).error,'forbidden')
 assert.equal((await host('rotate')).error,'forbidden')
 assert.equal((await user('a')).parties[0].locked,true)
})

test('deployment gate blocks other accounts even with an unexpired invite',async()=>{
 const {user}=fixture(false)
 const {code}=await user('a',plan)
 assert.equal((await user('b',{action:'join',code})).error,'forbidden')
 assert.deepEqual((await user('b')).parties,[])
 assert.equal((await user('a')).parties[0].count,1)
})
