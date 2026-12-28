// Local calendar totals only. No identifiers, events, fixes, frames or currency.
export const bookKey='mm.afterclass.journal.1'
export const budgets=[240,465,600]
const cap=86400000
const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=cap
export function dayKey(date=new Date(),offset=0){
 const d=new Date(date)
 d.setHours(12,0,0,0);d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const blank=()=>({on:false,goal:240,days:{}})
export function journal(getStore=()=>localStorage,clock=()=>new Date()){
 function read(){
  try{
   const raw=getStore().getItem(bookKey)
   if(raw===null)return blank()
   const data=JSON.parse(raw),now=clock(),days={}
   if(data?.on!==true||!budgets.includes(data.goal)||typeof data.days!=='object'||!data.days)throw Error()
   for(let n=0;n<30;n++){
    const k=dayKey(now,-n),r=data.days[k]
    if(!r)continue
    if(!integer(r.warm)||!integer(r.camera)||!budgets.includes(r.goal))throw Error()
    days[k]={warm:r.warm,camera:r.camera,goal:r.goal}
   }
   return {on:true,goal:data.goal,days}
  }catch{return {...blank(),error:true}}
 }
 function write(next){
  try{
   const store=getStore(),value=JSON.stringify(next)
   store.setItem(bookKey,value)
   return store.getItem(bookKey)===value
  }catch{return false}
 }
 return {
  read,
  enable(goal){
   const old=read()
   if(old.error||!budgets.includes(goal))return false
   const k=dayKey(clock())
   if(old.days[k])old.days[k].goal=goal
   return write({on:true,goal,days:old.days})
  },
  erase(){
   try{const store=getStore();store.removeItem(bookKey);return store.getItem(bookKey)===null}catch{return false}
  },
  add(kind,ms,date){
   if(!['warm','camera'].includes(kind)||!integer(ms)||!ms||ms>10000)return false
   const old=read(),k=dayKey(clock())
   if(!old.on||date!==k)return false
   const item=old.days[k]??{warm:0,camera:0,goal:old.goal}
   item[kind]=Math.min(cap,item[kind]+ms)
   old.days[k]=item
   return write(old)
  }
 }
}
// Batch short intervals to avoid storage on every inference frame. No passive timer.
export function meter(kind,host=window,doc=document,book=journal(),date=()=>dayKey()){
 let enabled=false,last=null,held=0,key=''
 function reset(){held=0;last=null;key=''}
 function load(){reset();enabled=book.read().on}
 function flush(){
  const ms=Math.floor(held+1e-6)
  if(!ms||!enabled)return
  if(!book.add(kind,ms,key)){
   enabled=false
   const el=doc.getElementById('journalNotice')
   if(el){el.hidden=false;el.textContent=doc.documentElement.lang==='en'?'Journal paused. Check device storage.':'บันทึกหยุดชั่วคราว ตรวจพื้นที่ว่างในเครื่อง'}
  }
  held-=ms
 }
 function stop(){flush();reset()}
 function count(ms){
  if(!enabled||!Number.isFinite(ms)||ms<=0||ms>1500||doc.hidden||doc.hasFocus?.()===false)return
  const now=date()
  if(key&&key!==now){held=0;last=null;key=now;return}
  key=now;held+=ms
  if(held>=3000)flush()
 }
 function frame(stamp,valid){
  if(!enabled)return
  const prior=last
  last=valid&&!doc.hidden&&doc.hasFocus?.()!==false?stamp:null
  if(last!==null&&prior!==null&&last>prior&&last-prior<=250)count(last-prior)
 }
 load()
 host.addEventListener('storage',e=>{if(!e.key||e.key===bookKey)load()})
 host.addEventListener('pagehide',stop)
 host.addEventListener('pageshow',e=>{if(e.persisted)load()})
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();else load()})
 return {count,frame,stop}
}
export function summary(data,now=new Date()){
 const days=Array.from({length:7},(_,i)=>{
  const key=dayKey(now,i-6),row=data.days[key]||{warm:0,camera:0,goal:data.goal}
  const seconds=Math.floor((row.warm+row.camera)/1000)
  return {...row,key,seconds,percent:Math.min(100,Math.floor(100*seconds/row.goal))}
 })
 return {days,today:days[6],total:days.reduce((n,r)=>n+r.seconds,0)}
}

