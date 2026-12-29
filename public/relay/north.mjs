// The top edge of a sufficiently flat screen. Never use GPS travel direction for this.
const wrap=n=>((n%360)+360)%360
// Keep CSS rotations on the shortest arc across north. The map is north up.
export function coneAngle(previous,heading,mapBearing=0){
 if(!Number.isFinite(heading)||!Number.isFinite(mapBearing))return null
 const next=wrap(heading-mapBearing)
 return Number.isFinite(previous)?previous+wrap(next-previous+180)-180:next
}
export function headingOf(event,rotation=0){
 const {webkitCompassHeading:ios,webkitCompassAccuracy:error,alpha,beta,gamma,absolute}=event
 if(!Number.isFinite(rotation)||Math.abs(beta)>45||Math.abs(gamma)>45)return null
 if(Number.isFinite(ios)&&ios>=0&&ios<=360){
  if(error!=null&&(!Number.isFinite(error)||error<0||error>35))return null
  return wrap(ios+rotation)
 }
 if(!absolute||![alpha,beta,gamma].every(Number.isFinite)||alpha<0||alpha>=360)return null
 return wrap(360-alpha+rotation)
}
export function compass(host,notify){
 let token=0,bearing=null,timer,started=false,last=null
 const screen=host.screen?.orientation
 function lose(){
  clearTimeout(timer);last=null;bearing=null;notify('lost',null)
 }
 function display(){
  const angle=headingOf(last,screen?.angle??host.orientation??0)
  if(angle===null){last=null;if(bearing!==null)lose();return}
  if(bearing!==null&&Math.abs(coneAngle(bearing,angle)-bearing)<1)return
  bearing=angle;notify('on',angle)
 }
 function rotate(){if(started&&last)display()}
 function event(e){
  if(!started||(!e.absolute&&e.webkitCompassHeading==null))return
  last=e
  display()
  if(last){clearTimeout(timer);timer=setTimeout(lose,4500)}
 }
 function stop(why='off'){
  token++;last=null;bearing=null;started=false;clearTimeout(timer)
  for(const key of ['deviceorientationabsolute','deviceorientation'])host.removeEventListener?.(key,event)
  screen?.removeEventListener?.('change',rotate)
  host.removeEventListener?.('orientationchange',rotate)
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
   screen?.addEventListener?.('change',rotate)
   host.addEventListener('orientationchange',rotate)
   timer=setTimeout(lose,5000)
  }catch{if(token===mine)stop('denied')}
 }
 return {start,stop}
}
