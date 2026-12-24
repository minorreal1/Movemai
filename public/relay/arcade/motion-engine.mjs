const finite=x=>typeof x==='number'&&Number.isFinite(x),unit=x=>finite(x)&&x>=0&&x<=1,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const good=p=>p&&unit(p.x)&&unit(p.y)&&finite(p.z);
const dist=(a,b,aspect=4/3)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
export const MODES=Object.freeze({orchard:{model:'hand',duration:24000},courier:{model:'face',duration:24000}});
export function handInput(result,aspect=4/3){
 const h=result?.landmarks,side=result?.handednesses??result?.handedness;
 if(!Array.isArray(h)||h.length!==1||!Array.isArray(h[0])||h[0].length!==21||!Array.isArray(side)||side.length!==1||!(side[0]?.[0]?.score>=.8))return null;
 const [thumb,index,a,b]=[4,8,5,17].map(i=>h[0][i]);if(![thumb,index,a,b].every(good))return null;
 const scale=dist(a,b,aspect);if(scale<.035||scale>.58)return null;
 const pinch=dist(thumb,index,aspect)/scale;if(!finite(pinch)||pinch>3)return null;
 return {x:1-(thumb.x+index.x)/2,y:(thumb.y+index.y)/2,pinch};
}
export function faceInput(result){
 const faces=result?.faceLandmarks;if(!Array.isArray(faces)||faces.length!==1||!Array.isArray(faces[0])||faces[0].length!==478)return null;
 const [nose,left,right,forehead,chin]=[1,234,454,10,152].map(i=>faces[0][i]);if(![nose,left,right,forehead,chin].every(good))return null;
 const width=Math.abs(left.x-right.x),height=Math.abs(chin.y-forehead.y);if(width<.12||width>.65||height<.13||height>.83||nose.x<.15||nose.x>.85)return null;
 const groups=result?.faceBlendshapes,cats=groups?.length===1?groups[0]?.categories:undefined;
 const l=cats?.find?.(c=>c.categoryName==='eyeBlinkLeft')?.score,r=cats?.find?.(c=>c.categoryName==='eyeBlinkRight')?.score;
 return {x:1-nose.x,y:nose.y,width,blink:unit(l)&&unit(r)?Math.min(l,r):null,eyesOpen:unit(l)&&unit(r)?Math.max(l,r)<.28:false};
}
export function calibrate(previous,mode,now,input){
 const valid=input&&(mode==='orchard'?unit(input.x)&&unit(input.y)&&input.x>.24&&input.x<.76&&input.y>.18&&input.y<.85&&input.pinch>=.55:unit(input.x)&&input.x>.31&&input.x<.69&&input.width>=.12);
 if(!valid)return {state:null,ready:false};
 if(!previous||now<=previous.last||now-previous.last>300||Math.max(previous.max,input.x)-Math.min(previous.min,input.x)>.045)
   return {state:{start:now,last:now,min:input.x,max:input.x,count:1,sum:input.x,width:input.width??0},ready:false};
 const s={...previous,last:now,min:Math.min(previous.min,input.x),max:Math.max(previous.max,input.x),count:previous.count+1,sum:previous.sum+input.x,width:previous.width+(input.width??0)};
 return {state:s,ready:s.count>=6&&now-s.start>=450,neutral:{x:s.sum/s.count,width:s.width/s.count}};
}
const fruitTypes=['SUN','BERRY','LEAF','SUN','BERRY','LEAF','SUN','BERRY'];
const lanes=[-1,1,0,-1,1,0];
export const basket={x:.5,y:.79};
export function fruitFor(s,now){
 const age=Math.max(0,now-s.born),i=s.fruitIndex;
 return{x:clamp(.5+Math.sin(age/900+i*1.94)*.19,.28,.72),y:.31+((i%3)-1)*.045+Math.sin(age/1050)*.026,type:fruitTypes[i%fruitTypes.length]};
}
export function parcelFor(s,now){
 const age=now-s.start;if(age<0||age>=s.duration)return null;
 const slot=Math.floor(age/4000),p=(age-slot*4000)/4000;
 return {slot,lane:lanes[slot%lanes.length],x:.5+lanes[slot%lanes.length]*.18,y:.14+p*.67,hazard:slot===3};
}
export function startGame(mode,now,neutral={x:.5,width:.30},{blink=false,duration=24000}={}){
 if(!MODES[mode]||!finite(now)||!finite(duration)||duration<1000||duration>30000)throw Error('invalid round');
 if(mode==='courier'&&(!unit(neutral.x)||!finite(neutral.width)||neutral.width<.12||neutral.width>.65))throw Error('invalid neutral');
 return {mode,start:now,end:now+duration,duration,last:now,score:0,streak:0,best:0,finished:false,status:'ready',neutral,fruitIndex:0,born:now,held:false,armed:false,pinch:false,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,lane:0,lastMotion:-Infinity,resolved:-1,blinkEnabled:!!blink,blinkArmed:false,blinkSamples:0,shieldUsed:false,shieldUntil:-Infinity,feedback:null};
}
const loseHand=s=>({...s,held:false,armed:false,pinch:false,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,status:'tracking-lost'});
const feedback=(s,text,now)=>({...s,feedback:{text,until:now+1000}});
function nextFruit(s,now){return {...s,fruitIndex:s.fruitIndex+1,born:now,held:false,armed:false,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null}}
export function advance(s,now,input){
 if(s.finished||!finite(now)||now<=s.last)return s;
 if(now>=s.end)return {...s,last:now,finished:true,status:'finished',held:false};
 let n={...s,last:now},gap=now-s.last>300;
 if(n.mode==='orchard'){
   if(gap||!input||!unit(input.x)||!unit(input.y)||!finite(input.pinch)){n=loseHand(n);return {...n,streak:0}}
   const fruit=fruitFor(n,now);
   if(now-n.born>4500){n=nextFruit({...n,streak:0},now);n=feedback(n,'miss',now)}
   if(input.pinch>=.57){
     n={...n,gripSamples:0,gripAt:null,releaseSamples:n.releaseSamples+1,releaseAt:n.releaseAt??now,status:n.held?'carry':'open'};
     if(n.releaseSamples>=2&&now-n.releaseAt>=45){
       if(n.held){const success=dist(input,basket)<=.115;let streak=success?n.streak+1:0;n=nextFruit({...n,score:n.score+(success?1:0),streak,best:Math.max(n.best,streak),pinch:false},now);n=feedback(n,success?'delivered':'drop',now)}
       n={...n,armed:true,pinch:false,status:'open'};
     }return n;
   }
   if(input.pinch<=.33){
     n={...n,releaseSamples:0,releaseAt:null,gripSamples:n.gripSamples+1,gripAt:n.gripAt??now,status:n.held?'carry':'pinch'};
     if(n.gripSamples>=2&&now-n.gripAt>=45&&!n.pinch){
       const hit=n.armed&&dist(input,fruitFor(n,now))<=.094;
       n={...n,pinch:true,armed:false,held:hit,status:hit?'carry':'miss'};if(hit)n=feedback(n,'caught',now);
     }return n;
   }
   return {...n,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,status:n.held?'carry':'open'};
 }
 // Courier only receives a calibrated nose position and optional blink scalar. No gaze / identity.
 const p=parcelFor(n,now),ok=input&&unit(input.x)&&finite(input.width)&&input.width/n.neutral.width>=.73&&input.width/n.neutral.width<=1.35;
 if(gap||!ok)return {...n,lane:0,lastMotion:-Infinity,blinkArmed:false,blinkSamples:0,status:'tracking-lost',streak:0};
 const shift=(input.x-n.neutral.x)/n.neutral.width;
 let lane=n.lane;if(shift>.12)lane=1;else if(shift<-.12)lane=-1;else if(Math.abs(shift)<.065)lane=0;
 if(lane!==n.lane)n={...n,lane,lastMotion:now};
 n={...n,status:'steer'};
 if(n.blinkEnabled&&!n.shieldUsed){
   if(input.eyesOpen){if(n.blinkArmed&&n.blinkSamples>=2){n={...n,shieldUsed:true,shieldUntil:now+2500,blinkArmed:false,blinkSamples:0};n=feedback(n,'shield',now)}else n={...n,blinkArmed:true,blinkSamples:0}}
   else if(input.blink!==null&&input.blink>=.67&&n.blinkArmed){n={...n,blinkSamples:n.blinkSamples+1}}
   else n={...n,blinkSamples:0};
 }
 if(p&&p.y>=.72&&p.slot!==n.resolved){
   n={...n,resolved:p.slot};const aligned=n.lane===p.lane&&now-n.lastMotion<3600;
   if(p.hazard){if(aligned&&now<n.shieldUntil)n=feedback({...n,shieldUntil:-Infinity},'shielded',now);else if(aligned)n=feedback({...n,streak:0},'cloud',now);else n=feedback(n,'clear',now)}
   else{const scored=aligned;let streak=scored?n.streak+1:0;n=feedback({...n,score:n.score+(scored?1:0),streak,best:Math.max(n.best,streak)},scored?'delivered':'miss',now)}
 }
 return n;
}
export function gameView(s,now,input){
 if(!s)return null;return {mode:s.mode,score:s.score,streak:s.streak,best:s.best,remaining:Math.max(0,s.end-now),status:s.status,finished:s.finished,held:s.held,fruit:s.mode==='orchard'?fruitFor(s,now):null,basket,parcel:s.mode==='courier'?parcelFor(s,now):null,lane:s.lane,shield:s.shieldUntil>now,shieldUsed:s.shieldUsed,feedback:s.feedback&&s.feedback.until>now?s.feedback.text:null,cursor:input&&s.status!=='tracking-lost'?{x:input.x,y:input.y}:null};
}
