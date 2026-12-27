// Classic worker with dynamic ESM imports so the local WASM loader can use importScripts.
let detector, hand
async function loadPose(){
 const response=await fetch('/island/pose.task',{credentials:'same-origin',redirect:'error'})
 if(!response.ok)throw Error('model unavailable')
 const model=await response.arrayBuffer()
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',model)),x=>x.toString(16).padStart(2,'0')).join('')
 if(sha!=='59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a')throw Error('model integrity')
 const vendor='/relay/arcade/vendor/',sdk=await import(vendor+'vision_bundle.mjs')
 const files=await sdk.FilesetResolver.forVisionTasks(new URL(vendor+'wasm',location.origin).href)
 return sdk.PoseLandmarker.createFromOptions({...files,crossOriginStorage:false},{
  baseOptions:{modelAssetBuffer:new Uint8Array(model),delegate:'CPU',crossOriginStorage:false},
  canvas:new OffscreenCanvas(1,1),runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.65,
  minPosePresenceConfidence:.65,minTrackingConfidence:.65
 })
}
self.onmessage=async({data:m})=>{
 try{
  if(m.type==='init'){
   hand=m.hand===true
   detector=hand?await (await import('/relay/arcade/sensors.mjs')).loadSensor('hand'):await loadPose()
   const blank=new OffscreenCanvas(96,96)
   blank.getContext('2d').fillRect(0,0,96,96)
   const image=blank.transferToImageBitmap()
   try{detector.detectForVideo(image,0)}finally{image.close()}
   postMessage({type:'ready'})
  }else if(m.type==='frame'){
   const r=detector.detectForVideo(m.bitmap,m.time)
   const p=r.landmarks?.length===1?r.landmarks[0]:null
   // No facial landmarks leave the worker. Orbit accepts only a single hand.
   const pose=p?.length===(hand?21:33)?p.map(({x,y,visibility,presence},i)=>
     !hand&&i<11?{}:{x,y,visibility,presence}):null
   postMessage({type:'result',time:m.time,pose})
  }
 }catch{postMessage({type:'error'})}
 finally{m.bitmap?.close()}
}
