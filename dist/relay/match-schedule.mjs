// This is an offline rehearsal. A local code is not an identity or an online invite.
export const storeKey = 'mm-match-schedule-v3'
const stamp = x => x.date+'T'+x.time
export const instant = x => Date.parse(stamp(x)+':00+07:00')
export const localStamp = ms => new Date(ms+7*3600000).toISOString().slice(0,16)
export function valid(x,venues,now=Date.now()){
  if(!x || !venues.some(r=>r.id===x.venue && r.sports.includes(x.sport)))return false
  if(typeof x.date!=='string'||typeof x.time!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(stamp(x)))return false
  return instant(x)>now && localStamp(instant(x))===stamp(x)
    && Number.isInteger(x.capacity) && x.capacity>=2 && x.capacity<=20
}
function code(rows){
  let invite
  do {invite=crypto.randomUUID().slice(0,8).toUpperCase()} while(rows.some(x=>x.code===invite))
  return invite
}
// Local headcount counts the host once. A code rehearsal occupies a separate seat.
const occupied=x=>1+Number(x.joined===true)+(x.guests??0)
export function clean(rows,venues){
  const result=[]
  if(!Array.isArray(rows)) return result
  for(const x of rows) {
    if(!valid(x,venues)||typeof x.party!=='boolean')continue
    const {venue,sport,date,time,capacity,party}=x
    const id=typeof x.id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(x.id)&&!result.some(y=>y.id===x.id)?x.id:crypto.randomUUID()
    const item={venue,sport,date,time,capacity,party,id}
    if(party)Object.assign(item,{
      code:typeof x.code==='string'&&/^[A-F0-9]{8}$/.test(x.code)&&!result.some(r=>r.code===x.code)?x.code:code(result),
      joined:x.joined===true,locked:x.locked===true,
      guests:Number.isInteger(x.guests)&&x.guests>=0&&occupied(x)<=capacity?x.guests:0
    })
    result.push(item)
  }
  return result.sort((a,b)=>instant(a)-instant(b))
}
export function planner(venues,getStore=()=>localStorage){
  let misses=[] // In-tab practice guard only. Online invitations need server enforcement.
  let rows=[],temporary=false,stale=false,revision=null
  // Keep both v2 records intact as a rollback source. A saved empty array is authoritative.
  function save(){
    try {
      const store=getStore()
      if(store.getItem(storeKey)!==revision){stale=true;return false}
      const next=JSON.stringify(rows)
      store.setItem(storeKey,next)
      revision=next
      temporary=false
    }catch{temporary=true}
    return true
  }
  try {
    const store=getStore()
    revision=store.getItem(storeKey)
    if(revision===null){
      const draft=JSON.parse(store.getItem('mm-match-private-plan-v1')||'null')
      const demos=JSON.parse(store.getItem('mm-match-demo-parties-v1')||'[]')
      rows=clean([{...draft,party:false},...(Array.isArray(demos)?demos:[]).map(x=>({...x,party:true}))],venues)
      if(rows.length)save()
    }else {
      const json=JSON.parse(revision)
      if(!Array.isArray(json))throw Error()
      rows=clean(json,venues)
    }
  }catch{temporary=true;stale=revision!==null}
  const snapshot=()=>clean(rows,venues)
  function act(action,id,input){
    if(stale)return 'stale'
    const list=snapshot()
    const item=list.find(x=>x.id===id)
    if(action==='join'){
      const now=Date.now()
      misses=misses.filter(t=>now-t<30000)
      if(misses.length>=5)return 'cooldown'
      const key=String(input).trim().toUpperCase()
      const target=list.find(x=>x.party&&x.code===key)
      if(!target||target.locked){misses.push(now);return 'invalid'}
      misses=[]
      if(target.joined)return 'joined'
      if(occupied(target)>=target.capacity)return 'full'
      target.joined=true
    }else if(action==='save'){
      if(!valid(input,venues))return 'invalid'
      if(id&&!item)return 'expired'
      if(!item&&list.length>=36)return 'limit'
      if(list.some(x=>x.id!==id&&x.venue===input.venue&&x.sport===input.sport&&instant(x)===instant(input)&&x.party===input.party))return 'duplicate'
      if(item){
        if(item.venue!==input.venue||item.party!==input.party)return 'invalid'
        const {sport,date,time,capacity}=input
        if(item.party&&capacity<occupied(item))return 'occupied'
        Object.assign(item,{sport,date,time,capacity})
      }else list.push({...input,id:crypto.randomUUID(),joined:false,locked:false,guests:0,code:code(list)})
    }else if(!item)return 'expired'
    else if(action==='delete')list.splice(list.indexOf(item),1)
    else if(!item.party)return 'invalid'
    else if(action==='add-seat'){
      if(item.locked)return 'closed'
      if(occupied(item)>=item.capacity)return 'full'
      item.guests++
    }else if(action==='drop-seat'){
      if(!item.guests)return 'empty'
      item.guests--
    }else if(action==='leave')item.joined=false
    else if(action==='rotate')item.code=code(list)
    else if(action==='lock')item.locked=!item.locked
    else return 'invalid'
    const old=rows
    rows=clean(list,venues)
    if(!save()){rows=old;return 'stale'}
    return 'ok'
  }
  // A tab can keep its agenda open while another tab edits the same session.
  // Recheck only fields exported to the calendar. Seat changes do not change an event.
  function canExport(x){
    const matches=row=>row.id===x.id && row.date===x.date && row.time===x.time &&
      row.venue===x.venue && row.sport===x.sport && row.party===x.party
    if(!snapshot().some(matches))return false
    let latest
    try{latest=getStore().getItem(storeKey)}
    catch{return temporary && revision===null}
    if(latest===revision)return true
    try{return clean(JSON.parse(latest),venues).some(matches)}
    catch{return false}
  }
  return {snapshot,act,occupied,canExport,get temporary(){return temporary},get stale(){return stale}}
}
