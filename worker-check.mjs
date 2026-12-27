import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Miniflare} from 'miniflare'
import {readFileSync,readdirSync} from 'node:fs'
// Only in an isolated test worker. The live platform owns visitor identity.
test('built worker API entry with isolated D1 and synthetic platform identity fixtures',async t=>{
 const modules=['index.js',...readdirSync('dist/server',{recursive:true}).filter(x=>x.endsWith('.js')&&x!=='index.js')].map(f=>({type:'ESModule',path:'dist/server/'+f}))
 const mf=new Miniflare({modules,modulesRoot:'dist/server',d1Databases:['DB'],compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],cf:false,outboundService:()=>new Response(null,{status:403})})
 t.after(async()=>mf.dispose())
 const db=await mf.getD1Database('DB')
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+f,'utf8').split('--> statement-breakpoint'))await db.prepare(sql.trim()).run()
 const origin='https://fixture.invalid'
 async function call(name,body){
  const headers=name?{'oai-authenticated-user-id':name,'oai-authenticated-user-email':name+'@example.invalid'}:{}
  const req=await mf.dispatchFetch(origin+'/api/club',{headers:{...headers,origin,'content-type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
  assert.equal(req.status,name?200:401)
  return req.json()
 }
 assert.deepEqual(await call(),{error:'auth'})
 const date=new Date(Date.now()+2*86400000).toISOString().slice(0,10)
 const created=await call('test-owner',{action:'create',venue:'sithan',sport:'walking',date,time:'10:00',capacity:3})
 assert.equal(created.parties.length,1)
 assert.deepEqual((await call('test-owner')).parties,created.parties)
 assert.deepEqual(await call('other-test'),{parties:[]})
 assert.deepEqual(await call('test-owner',{action:'cancel',id:created.parties[0].id}),{parties:[]})
})
