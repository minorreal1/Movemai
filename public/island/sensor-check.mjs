// Short, user-initiated probes. Keep no samples, device IDs or streams after a check.
import {headingOf} from '../relay/north.mjs'

export function support(kind,host){
 if(!host.isSecureContext)return 'insecure'
 const nav=host.navigator
 if(kind==='gps'&&(!nav.geolocation?.watchPosition||!nav.geolocation?.clearWatch))return 'missing'
 if(kind==='heading'&&!host.DeviceOrientationEvent)return 'missing'
 if(kind==='camera'&&!nav.mediaDevices?.getUserMedia)return 'missing'
 return 'idle'
}

export function check(kind,notify,host=window){
 let live=true,timer,cleanup=()=>{}
 const finish=(status,metres)=>{
  if(!live)return
  live=false
  host.clearTimeout(timer)
  cleanup()
  notify(status,metres)
 }
 const cancel=()=>finish('stopped')
 const deadline=(ms,code='timeout')=>{
  host.clearTimeout(timer)
  timer=host.setTimeout(()=>finish(code),ms)
 }
 const unavailable=support(kind,host)
 if(unavailable!=='idle'){finish(unavailable);return cancel}
 notify('checking')
 deadline(15000)

 function gps(){
  const geo=host.navigator.geolocation
  let watch
  cleanup=()=>{if(watch!=null)geo.clearWatch(watch)}
  watch=geo.watchPosition(sample=>{
   if(!live)return
   // Same age and precision criteria as the field pilot. Never read lat/lon.
   const age=Date.now()-sample.timestamp,a=sample.coords?.accuracy
   if(!Number.isFinite(age)||age>8000||age< -1000)return finish('oldFix')
   if(!Number.isFinite(a)||a<=0)return finish('noFix')
   finish(a<=10?'fix':'weak',Math.ceil(a))
  },error=>finish(error.code===1?'denied':error.code===3?'timeout':'noFix'),
  {enableHighAccuracy:true,maximumAge:0,timeout:12000})
  if(!live)cleanup()
 }
 async function heading(){
  const api=host.DeviceOrientationEvent
  if(typeof api.requestPermission==='function'){
   const permission=await api.requestPermission(true)
   if(!live)return
   if(permission!=='granted')return finish('denied')
  }
  let failure='noNorth'
  const sample=e=>{
   if(!live||(!e.absolute&&e.webkitCompassHeading==null))return
   const age=e.timeStamp>1e12?Date.now()-e.timeStamp:host.performance.now()-e.timeStamp
   if(!Number.isFinite(age)||age>4500||age< -1000){failure='oldNorth';return}
   if(headingOf(e,host.screen?.orientation?.angle??host.orientation??0)===null){
    failure='uncertain';return
   }
   finish('north')
  }
  const names=['deviceorientationabsolute','deviceorientation']
  cleanup=()=>names.forEach(key=>host.removeEventListener(key,sample))
  names.forEach(key=>host.addEventListener(key,sample))
  host.clearTimeout(timer)
  timer=host.setTimeout(()=>finish(failure),6000)
 }
 async function camera(){
  const stream=await host.navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:320},height:{ideal:240}}})
  // A browser permission prompt can outlive the page, cancel or timeout.
  const release=()=>stream.getTracks().forEach(track=>track.stop())
  if(!live){release();return}
  cleanup=release
  const track=stream.getVideoTracks()[0]
  if(!track||track.readyState!=='live')return finish('interrupted')
  const video=host.document.createElement('video')
  video.muted=true;video.playsInline=true
  const lost=()=>finish('interrupted')
  const ready=()=>{
   if(!live||video.readyState<2||!video.videoWidth||!video.videoHeight||track.muted||track.readyState!=='live')return
   finish(host.Worker&&host.OffscreenCanvas&&host.createImageBitmap?'frame':'frameOnly')
  }
  cleanup=()=>{
   track.removeEventListener('ended',lost)
   track.removeEventListener('unmute',ready)
   video.onloadeddata=video.onplaying=video.onerror=null
   release()
   video.pause()
   video.srcObject=null
  }
  track.addEventListener('ended',lost)
  track.addEventListener('unmute',ready)
  video.onloadeddata=video.onplaying=ready
  video.onerror=lost
  video.srcObject=stream
  deadline(6000,'noFrame')
  await video.play()
  ready()
 }
 const failed=e=>{
  if(['SecurityError','NotAllowedError'].includes(e?.name))finish('denied')
  else if(kind==='camera')finish(e?.name==='NotFoundError'?'absent':'busy')
  else finish(kind==='heading'?'noNorth':'noFix')
 }
 try{
  if(kind==='gps')gps()
  else (kind==='heading'?heading():camera()).catch(failed)
 }catch(e){failed(e)}
 return cancel
}

