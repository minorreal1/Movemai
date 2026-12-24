const modelFiles={
 hand:{filename:'hand_landmarker.task',bytes:7819105,sha:'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'},
 pose:{filename:'pose_landmarker_lite.task',bytes:5777746,sha:'59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'}
};
export async function loadModel(kind,signal){
 const d=modelFiles[kind];if(!d)throw Error('unknown model');const url=new URL('./vendor/'+d.filename,import.meta.url);
 if(url.origin!==location.origin)throw Error('same-origin required');const res=await fetch(url,{credentials:'same-origin',redirect:'error',signal});if(!res.ok)throw Error('model unavailable');
 const bytes=await res.arrayBuffer();if(bytes.byteLength!==d.bytes)throw Error('model size');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==d.sha)throw Error('model integrity');if(signal?.aborted)throw Error('cancelled');
 const sdk=await import('./vendor/vision_bundle.mjs');const urlBase=new URL('./vendor/wasm/',import.meta.url).href.replace(/\/$/,'');const files=await sdk.FilesetResolver.forVisionTasks(urlBase);
 if(signal?.aborted)throw Error('cancelled');const baseOptions={modelAssetBuffer:new Uint8Array(bytes),delegate:'CPU',crossOriginStorage:false};
 return kind==='hand'?sdk.HandLandmarker.createFromOptions({...files,crossOriginStorage:false},{baseOptions,runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.7,minHandPresenceConfidence:.7,minTrackingConfidence:.7}):sdk.PoseLandmarker.createFromOptions({...files,crossOriginStorage:false},{baseOptions,runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.75,minPosePresenceConfidence:.75,minTrackingConfidence:.75,outputSegmentationMasks:false});
}
