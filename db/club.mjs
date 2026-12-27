// Only for an owner-private Sites project. Identity comes from getChatGPTUser,
// never request JSON, query params, browser storage or an invitation alone.
const venues=new Map([
 ['kk-paostadium',['football']],['thung-sang',['walking','running','basketball']],
 ['sithan',['walking','running','cycling']],['kku-basket4',['basketball']],['kku-tennis',['tennis']]
])
const day=86400000, hour=3600000
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const hash=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))
const startOf=x=>Date.parse(x.date+'T'+x.time+':00+07:00')
const stamp=start=>new Date(start+7*hour).toISOString().slice(0,16)
const keys=(x,fields)=>Object.keys(x).sort().join(',')===fields
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const error=(error,status=400)=>reply({error},status)
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||'')||!req.body)return null
 const reader=req.body.getReader()
 let text='',size=0
 const decoder=new TextDecoder()
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.length
   if(size>1024){await reader.cancel();return null}
   text+=decoder.decode(value,{stream:true})
  }
  const data=JSON.parse(text+decoder.decode())
  return data&&typeof data==='object'&&!Array.isArray(data)?data:null
 }catch{return null}
}
export async function serve(req,db,uid,now=Date.now(),allowTestGuests=false){
 if(!uid)return error('auth',401)
 if(!db)return error('offline',503)
 if(!['GET','POST'].includes(req.method))return error('forbidden',405)
 if(req.method==='POST'&&(req.headers.get('origin')!==new URL(req.url).origin||
  !['same-origin',null].includes(req.headers.get('sec-fetch-site'))))return error('forbidden',403)
 try{
  const who=await hash('member/'+uid)
  const query=(sql,...values)=>db.prepare(sql).bind(...values)
  // Authenticated owner or existing member only. Counts never reveal a roster.
  async function schedule(code){
   const {results}=await query(`SELECT p.id,venue,sport,start,capacity,locked,
    owner=? AS host,1+(SELECT count(*) FROM members WHERE party=p.id) AS total
    FROM parties p WHERE start>? AND (owner=? OR id IN (SELECT party FROM members WHERE guest=?))
    ORDER BY start LIMIT 12`,who,now,who,who).all()
   return reply({parties:results.map(({start,host,total,locked,...row})=>{
    const [date,time]=stamp(start).split('T')
    return {...row,date,time,host:!!host,count:total,locked:!!locked}
   }),...(code?{code}:{})})
  }
  if(req.method==='GET')return await schedule()
  const x=await body(req)
  if(!x||typeof x.action!=='string')return error('invalid')
  const {action,id}=x
  const bucket=Math.floor(now/60000)
  const rate=await query(`INSERT INTO limits (actor,bucket,attempts) VALUES (?,?,1)
   ON CONFLICT(actor,bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`,
   who+(action==='join'?'/join':'/write'),bucket).first()
  if(rate.attempts>(action==='join'?5:24))return error('rate',429)
  if(rate.attempts===1)await db.batch([
   query('DELETE FROM limits WHERE bucket<?',bucket-1),
   query('DELETE FROM parties WHERE start<=?',now)
  ])
  const capacityCheck='(SELECT count(*) FROM parties WHERE start>? AND (owner=? OR id IN (SELECT party FROM members WHERE guest=?)))<12'
  const code=()=>hex(crypto.getRandomValues(new Uint8Array(6))).toUpperCase()
  if(action==='create'){
   if(!keys(x,'action,capacity,date,sport,time,venue')||!venues.get(x.venue)?.includes(x.sport)
    ||!Number.isInteger(x.capacity)||x.capacity<2||x.capacity>20
    ||typeof x.date!=='string'||typeof x.time!=='string'||!/^\d{4}-\d\d-\d\d$/.test(x.date)||!/^\d\d:\d\d$/.test(x.time))return error('invalid')
   const time=startOf(x)
   if(!Number.isFinite(time)||time<=now||time>now+30*day||stamp(time)!==x.date+'T'+x.time)return error('invalid')
   const key=code()
   const made=await query(`INSERT INTO parties (id,owner,venue,sport,start,capacity,invite,expiry)
    SELECT ?,?,?,?,?,?,?,? WHERE ${capacityCheck}
    AND NOT EXISTS(SELECT 1 FROM parties WHERE abs(start-?)<? AND (owner=? OR id IN (SELECT party FROM members WHERE guest=?)))
    ON CONFLICT DO NOTHING RETURNING id`,
    crypto.randomUUID(),who,x.venue,x.sport,time,x.capacity,await hash('invite/'+key),Math.min(now+day,time),
    now,who,who,time,hour,who,who).first()
   if(!made)return error('conflict',409)
   return await schedule(key)
  }
  if(action==='join'){
   if(!keys(x,'action,code')||typeof x.code!=='string'||!/^[0-9A-F]{12}$/i.test(x.code))return error('invalid')
   const digest=await hash('invite/'+x.code.toUpperCase())
   const target=await query('SELECT owner=? AS self FROM parties WHERE invite=? AND locked=0 AND expiry>? AND start>?',who,digest,now,now).first()
   if(!target)return error('unavailable',404)
   if(target.self)return error('self',409)
   // The deployed handler never enables multi-account tests. Opening a Site
   // policy by mistake must not open invitations to other people.
   if(!allowTestGuests)return error('forbidden',403)
   // One conditional insert, including all restrictions. No check-then-insert capacity race.
   const joined=await query(`INSERT INTO members(party,guest)
    SELECT p.id,? FROM parties p WHERE invite=? AND expiry>? AND start>? AND locked=0 AND owner<>?
    AND 1+(SELECT count(*) FROM members WHERE party=p.id)<capacity AND ${capacityCheck}
    AND NOT EXISTS(SELECT 1 FROM parties q WHERE abs(q.start-p.start)<? AND (q.owner=? OR q.id IN (SELECT party FROM members WHERE guest=?)))
    ON CONFLICT DO NOTHING RETURNING party`,who,digest,now,now,who,now,who,who,hour,who,who).first()
   if(!joined)return error('conflict',409)
   return await schedule()
  }
  if(!keys(x,'action,id')||typeof id!=='string'||!/^[-0-9a-f]{36}$/.test(id))return error('invalid')
  const leave=query('DELETE FROM members WHERE party=? AND guest=?',id,who)
  if(action==='report'){
   const [result]=await db.batch([
    query('UPDATE parties SET reported=1,locked=1 WHERE id=? AND start>? AND EXISTS(SELECT 1 FROM members WHERE party=? AND guest=?)',id,now,id,who),leave])
   if(!result.meta.changes)return error('forbidden',403)
   return await schedule()
  }
  let statement,key
  const host=' WHERE id=? AND owner=? AND start>?'
  if(action==='leave')statement=leave
  else if(action==='cancel')statement=query('DELETE FROM parties'+host,id,who,now)
  else if(action==='lock'||action==='unlock')statement=query('UPDATE parties SET locked=?'+host+' AND reported=0',Number(action==='lock'),id,who,now)
  else if(action==='rotate'){
   key=code()
   statement=query('UPDATE parties SET invite=?,expiry=min(?,start)'+host+' AND reported=0',await hash('invite/'+key),now+day,id,who,now)
  }else return error('invalid')
  const result=await statement.run()
  if(!result.meta.changes)return error('forbidden',403)
  return await schedule(key)
 }catch{return error('offline',503)}
}
