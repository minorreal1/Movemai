import {loadSensor} from './sensors.mjs';
// Keep one frame in flight. No queued captures and no stored frame history.
export async function createSensor(kind,signal,options={}){
 if(typeof Worker==='function'&&typeof createImageBitmap==='function'&&typeof OffscreenCanvas==='function'){
  let worker,pending=null,seq=0,closed=false;
  const close=()=>{closed=true;worker?.terminate();pending?.reject(Error('closed'));pending=null;signal?.removeEventListener('abort',close)};
  const rpc=(type,fields={},transfer=[])=>new Promise((resolve,reject)=>{
   if(closed||pending){reject(Error('worker unavailable'));return}
   const id=++seq;pending={id,resolve,reject};
   try{worker.postMessage({type,id,...fields},transfer)}catch(e){pending=null;reject(e)}
  });
  try{
   worker=new Worker(new URL('./motion-worker.js',import.meta.url),{name:'MoveMAI-local-motion'});
   worker.onmessage=({data})=>{
    if(!pending||data.id!==pending.id)return;
    const p=pending;pending=null;if(data.error)p.reject(Error(data.error));else p.resolve(data);
   };
   worker.onerror=()=>{pending?.reject(Error('worker failed'));pending=null};
   signal?.addEventListener('abort',close,{once:true});
   if(signal?.aborted)throw Error('cancelled');
   let timer;try{await Promise.race([rpc('init',{kind,blink:!!options.blink}),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('worker init timeout')),18000))])}finally{clearTimeout(timer)}
   if(closed)throw Error('cancelled');
   return {path:'worker',async sample(video,stamp){
    const bitmap=await createImageBitmap(video);
    if(closed){bitmap.close();throw Error('closed')}
    try{return (await rpc('frame',{bitmap,stamp},[bitmap]))}
    catch(e){try{bitmap.close()}catch{}throw e}
   },close};
  }catch(e){close();if(signal?.aborted)throw e}
 }
 const model=await loadSensor(kind,signal,options);
 try{
  const blank=document.createElement('canvas');blank.width=128;blank.height=128;blank.getContext('2d').fillRect(0,0,128,128);
  model.detectForVideo(blank,0);
  if(signal?.aborted)throw Error('cancelled');
 }catch(e){model.close();throw e}
 return {path:'main',detectForVideo:(v,t)=>model.detectForVideo(v,t),close:()=>model.close()};
}
