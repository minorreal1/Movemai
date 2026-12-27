const localFiles={
 hand:{name:'hand_landmarker.task',bytes:7819105,sha:'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'},
 face:{name:'face_landmarker.task',bytes:3758596,sha:'64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'}
};
export async function loadSensor(kind,signal,{blink=false}={}){
 const m=localFiles[kind];if(!m)throw Error('unknown sensor');
 const url=new URL('./vendor/'+m.name,import.meta.url);if(url.origin!==location.origin)throw Error('same-origin only');
 const response=await fetch(url,{credentials:'same-origin',redirect:'error',signal});if(!response.ok)throw Error('missing model');
 const bytes=await response.arrayBuffer();if(bytes.byteLength!==m.bytes)throw Error('invalid size');
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(sha!==m.sha)throw Error('model integrity');if(signal?.aborted)throw Error('cancelled');
 const sdk=await import('./vendor/vision_bundle.mjs');const path=new URL('./vendor/wasm/',import.meta.url).href.replace(/\/$/,'');const files=await sdk.FilesetResolver.forVisionTasks(path);
 if(signal?.aborted)throw Error('cancelled');const baseOptions={modelAssetBuffer:new Uint8Array(bytes),delegate:'CPU',crossOriginStorage:false};
 const canvas=typeof document==='undefined'&&typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):undefined;
 return kind==='hand'?sdk.HandLandmarker.createFromOptions({...files,crossOriginStorage:false},{baseOptions,...(canvas?{canvas}:{}),runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.75,minHandPresenceConfidence:.75,minTrackingConfidence:.75}):sdk.FaceLandmarker.createFromOptions({...files,crossOriginStorage:false},{baseOptions,...(canvas?{canvas}:{}),runningMode:'VIDEO',numFaces:2,minFaceDetectionConfidence:.75,minFacePresenceConfidence:.75,minTrackingConfidence:.75,outputFaceBlendshapes:!!blink,outputFacialTransformationMatrixes:false});
}
