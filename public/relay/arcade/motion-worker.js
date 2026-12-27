// Classic worker: MediaPipe's current WASM loader uses importScripts.
let model=null,kind=null;
self.onmessage=async ({data})=>{
 const {type,id}=data||{};
 try{
  if(type==='init'){
   kind=data.kind;
   const {loadSensor}=await import('./sensors.mjs');
   model=await loadSensor(kind,undefined,{blink:!!data.blink});
   // Validate the worker's graphics/inference path before any camera request.
   const warm=new OffscreenCanvas(128,128);warm.getContext('2d').fillRect(0,0,128,128);const blank=warm.transferToImageBitmap();
   try{model.detectForVideo(blank,0)}finally{blank.close()}
   self.postMessage({id,ready:true});
   return;
  }
  if(type==='frame'){
   const bitmap=data.bitmap;
   try{
    if(!model)throw Error('model missing');
    const {handInput,faceInput}=await import('./motion-engine.mjs');
    const st=performance.now(),result=model.detectForVideo(bitmap,data.stamp);
    // Only the minimal normalized game input crosses the worker boundary.
    const input=kind==='hand'?handInput(result,bitmap.width/bitmap.height):faceInput(result);
    self.postMessage({id,input,inferenceMs:performance.now()-st});
   }finally{bitmap?.close()}
  }
 }catch(e){self.postMessage({id,error:String(e?.message||e).slice(0,160)})}
};
