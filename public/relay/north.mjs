// The top edge of a sufficiently flat screen. Never use GPS travel direction for this.
const wrap=n=>(n+360)%360
export function headingOf(event,rotation=0){
 const {webkitCompassHeading:ios,webkitCompassAccuracy:error,alpha,beta,gamma,absolute}=event
 if(!Number.isFinite(rotation)||Math.abs(beta)>45||Math.abs(gamma)>45)return null
 if(Number.isFinite(ios)&&ios>=0&&ios<=360){
  if(Number.isFinite(error)&&(error<0||error>35))return null
  return wrap(ios+rotation)
 }
 if(!absolute||![alpha,beta,gamma].every(Number.isFinite)||alpha<0||alpha>=360)return null
 return wrap(360-alpha+rotation)
}
export function compass(host,notify){
 let token=0,bearing=null,timer,started=false
 const event=e=>{
  if(!started)return
  const n=headingOf(e,host.screen?.orientation?.angle??host.orientation??0)
  if(n===null)return
  clearTimeout(timer);timer=setTimeout(()=>stop('lost'),4500)
  const delta=bearing===null?360:(n-bearing+540)%360-180
  if(Math.abs(delta)<2)return
  bearing=n;notify('on',n)
 }
 function stop(why='off'){
  token++;bearing=null;started=false;clearTimeout(timer)
  for(const key of ['deviceorientationabsolute','deviceorientation'])host.removeEventListener?.(key,event)
  notify(why,null)
 }
 async function start(){
  stop('waiting')
  const mine=token,api=host.DeviceOrientationEvent
  if(!api)return stop('missing')
  try{
   if(typeof api.requestPermission==='function'){
    const permission=await api.requestPermission(true)
    if(token!==mine)return
    if(permission!=='granted')return stop('denied')
   }
   started=true
   for(const key of ['deviceorientationabsolute','deviceorientation'])host.addEventListener(key,event)
   timer=setTimeout(()=>stop('lost'),5000)
  }catch{if(token===mine)stop('denied')}
 }
 return {start,stop}
}
