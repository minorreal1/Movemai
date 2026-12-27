import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {Miniflare} from 'miniflare'
import {serve} from './db/club.mjs'
test('D1 runtime: same owner on separate requests, isolation, atomic last slot, lock and cascade',async t=>{
 const mf=new Miniflare({modules:true,script:'export default {}',d1Databases:['DB'],cf:false})
 t.after(async()=>mf.dispose())
 const db=await mf.getD1Database('DB')
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
  for(const sql of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))await db.prepare(sql.trim()).run()
 }
 const origin='https://test.example'
 const invoke=async(uid,payload,guests=false)=>{
  const req=new Request(origin+'/api/club',payload?{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(payload)}:{})
  return (await serve(req,db,uid,Date.parse('2027-01-01T01:00:00Z'),guests)).json()
 }
 const x=await invoke('owner',{action:'create',venue:'sithan',sport:'walking',date:'2027-01-02',time:'10:00',capacity:2})
 assert.equal(x.error,undefined)
 const id=x.parties[0].id
 assert.deepEqual((await invoke('owner')).parties,x.parties)
 const join={action:'join',code:x.code}
 assert.equal((await invoke('other',join)).error,'forbidden')
 const result=await Promise.all(['one','two'].map(user=>invoke(user,join,true)))
 assert.equal(result.filter(x=>x.parties).length,1)
 assert.equal((await invoke('owner',{action:'lock',id})).parties[0].count,2)
 assert.equal((await invoke('other',{action:'cancel',id})).error,'forbidden')
 assert.deepEqual((await invoke('owner',{action:'cancel',id})).parties,[])
 assert.equal((await db.prepare('SELECT count(*) AS total FROM members').first()).total,0)
})
