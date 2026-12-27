import {handTarget,resolveHandTarget} from './hand-arcade-games.mjs';
const finite=x=>typeof x==='number'&&Number.isFinite(x),unit=x=>finite(x)&&x>=0&&x<=1,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const good=p=>p&&unit(p.x)&&unit(p.y)&&finite(p.z);
const dist=(a,b,aspect=4/3)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
export const MODES=Object.freeze({orchard:{model:'hand',duration:24000},courier:{model:'face',duration:24000},glow:{model:'hand',duration:24000},circuit:{model:'hand',duration:24000}});
export const mirrorX=x=>1-x;
export function handInput(result,aspect=4/3){
 const h=result?.landmarks,side=result?.handednesses??result?.handedness;
 if(!Array.isArray(h)||h.length!==1||!Array.isArray(h[0])||h[0].length!==21||!Array.isArray(side)||side.length!==1||!(side[0]?.[0]?.score>=.8))return null;
 const [thumb,index,a,b]=[4,8,5,17].map(i=>h[0][i]);if(![thumb,index,a,b].every(good))return null;
 const scale=dist(a,b,aspect);if(scale<.035||scale>.58)return null;
 const pinch=dist(thumb,index,aspect)/scale;if(!finite(pinch)||pinch>3)return null;
 const wrist=h[0][0];if(!good(wrist))return null;
 return {x:mirrorX((thumb.x+index.x)/2),y:(thumb.y+index.y)/2,pinch,palmX:mirrorX((wrist.x+a.x+b.x)/3),palmY:(wrist.y+a.y+b.y)/3};
}
export function faceInput(result){
 const faces=result?.faceLandmarks;if(!Array.isArray(faces)||faces.length!==1||!Array.isArray(faces[0])||faces[0].length!==478)return null;
 const [nose,left,right,forehead,chin]=[1,234,454,10,152].map(i=>faces[0][i]);if(![nose,left,right,forehead,chin].every(good))return null;
 const width=Math.abs(left.x-right.x),height=Math.abs(chin.y-forehead.y);if(width<.12||width>.65||height<.13||height>.83||nose.x<.15||nose.x>.85)return null;
 const groups=result?.faceBlendshapes,cats=groups?.length===1?groups[0]?.categories:undefined;
 const l=cats?.find?.(c=>c.categoryName==='eyeBlinkLeft')?.score,r=cats?.find?.(c=>c.categoryName==='eyeBlinkRight')?.score;
 const center=(left.x+right.x)/2;
 return {x:mirrorX(center),noseX:mirrorX(nose.x),y:nose.y,width,blink:unit(l)&&unit(r)?Math.min(l,r):null,eyesOpen:unit(l)&&unit(r)?Math.max(l,r)<.28:false};
}
// Camera coordinates are normalized before applying the mirror exactly once.
// Learn a comfortable neutral and jitter envelope; never assume camera center == head center.
export function calibrationInput(mode,input,style='pinch'){
 if(!input)return null;
 return mode!=='courier'&&style==='reach'?{...input,x:input.palmX??input.x,y:input.palmY??input.y}:input;
}
export function calibrate(previous,mode,now,raw,style='pinch'){
 const input=calibrationInput(mode,raw,style);
 const valid=input&&(mode!=='courier'?unit(input.x)&&unit(input.y)&&input.x>.16&&input.x<.84&&input.y>.15&&input.y<.88&&(style==='reach'||input.pinch>=.55):unit(input.x)&&input.x>.20&&input.x<.80&&input.width>=.12);
 if(!valid)return {state:null,ready:false};
 const reset=()=>({state:{start:now,last:now,min:input.x,max:input.x,count:1,sum:input.x,sumY:input.y??.5,width:input.width??0},ready:false});
 if(!previous||now<=previous.last||now-previous.last>350||Math.max(previous.max,input.x)-Math.min(previous.min,input.x)>(mode==='courier'?.028:.075))return reset();
 const s={...previous,last:now,min:Math.min(previous.min,input.x),max:Math.max(previous.max,input.x),count:previous.count+1,sum:previous.sum+input.x,sumY:previous.sumY+(input.y??.5),width:previous.width+(input.width??0)};
 return {state:s,ready:s.count>=5&&now-s.start>=450,neutral:{x:s.sum/s.count,y:s.sumY/s.count,width:s.width/s.count,jitter:(s.max-s.min)/2}};
}
export function reachCursor(input,neutral){
 if(!input)return null;
 const x=input.palmX??input.x,y=input.palmY??input.y;
 if(!unit(x)||!unit(y))return null;
 return {x:clamp(.5+(x-neutral.x)*1.65,.06,.94),y:clamp(.5+(y-(neutral.y??.5))*1.5,.08,.92)};
}
export function steering(input,neutral,lane){
 const shift=(input.x-neutral.x)/neutral.width;
 // Intentional lateral motion, adaptive dead zone, wider entry than exit.
 const enter=clamp(Math.max(.18,3*(neutral.jitter??0)/neutral.width),.18,.32),exit=enter*.46;
 let desired=lane;
 if(shift>enter)desired=1;else if(shift< -enter)desired=-1;
 else if(Math.abs(shift)<exit)desired=0;
 return {shift,desired,position:clamp(shift/(enter*1.3),-1,1),enter,exit};
}
const fruitTypes=['SUN','BERRY','LEAF','SUN','BERRY','LEAF','SUN','BERRY'];
const lanes=[-1,1,0,-1,1,0];
export const basket={x:.5,y:.79};
export function fruitFor(s,now){
 if(s.mode==='glow'||s.mode==='circuit')return handTarget(s);
 if(s.style==='reach'){const pos=[[.70,.36],[.30,.39],[.67,.65],[.33,.65],[.50,.27],[.73,.51],[.27,.51],[.50,.74]][s.fruitIndex%8]; const level=Math.min(3,Math.floor(s.score/3));return {x:pos[0],y:pos[1],radius:.152-level*.014,type:fruitTypes[s.fruitIndex%fruitTypes.length],level:level+1};}
 const age=Math.max(0,now-s.born),i=s.fruitIndex;
 return{x:clamp(.5+Math.sin(age/2400+i*1.94)*.10,.38,.62),y:.37+((i%3)-1)*.025,type:fruitTypes[i%fruitTypes.length],radius:.14};
}
export function parcelFor(s,now){
 const age=now-s.start;if(age<0||age>=s.duration)return null;
 const slot=Math.floor(age/4000),p=(age-slot*4000)/4000;
 return {slot,lane:lanes[slot%lanes.length],x:.5+lanes[slot%lanes.length]*.18,y:.14+p*.67,hazard:slot%6===3};
}
export function startGame(mode,now,neutral={x:.5,width:.30},{blink=false,duration=24000,style='pinch'}={}){
 if(!MODES[mode]||!finite(now)||!finite(duration)||duration<1000||duration>60000)throw Error('invalid round');
 if(mode==='courier'&&(!unit(neutral.x)||!finite(neutral.width)||neutral.width<.12||neutral.width>.65))throw Error('invalid neutral');
 if(mode==='glow'||mode==='circuit')style='reach';
 return {mode,style,start:now,end:now+(mode==='glow'?15000:duration),warmupLeft:mode==='glow'?3:0,duration,last:now,score:0,streak:0,best:0,finished:false,status:'ready',neutral,fruitIndex:0,born:now,held:false,armed:false,pinch:false,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,reachAt:null,reachSamples:0,reachProgress:0,lane:0,targetLane:0,laneSince:now,laneSamples:0,headPosition:0,lastMotion:-Infinity,resolved:-1,blinkEnabled:!!blink,blinkArmed:false,blinkSamples:0,shieldUsed:false,shieldUntil:-Infinity,feedback:null};
}
const loseHand=s=>({...s,held:false,armed:false,pinch:false,reachAt:null,reachSamples:0,reachProgress:0,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,status:'tracking-lost'});
const feedback=(s,text,now)=>({...s,feedback:{text,until:now+1000}});
function nextFruit(s,now){return {...s,fruitIndex:s.fruitIndex+1,born:now,held:false,armed:false,reachAt:null,reachSamples:0,reachProgress:0,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null}}
export function advance(s,now,input){
 if(s.finished||!finite(now)||now<=s.last)return s;
 if(now>=s.end)return {...s,last:now,finished:true,status:'finished',held:false};
 let n={...s,last:now},gap=now-s.last>300;
 if(n.mode!=='courier'){
   if(gap||!input||!unit(input.x)||!unit(input.y)||!finite(input.pinch)){n=loseHand(n);return {...n,streak:0}}
   const fruit=fruitFor(n,now);
   if(n.style==='reach'){
     const cursor=reachCursor(input,n.neutral);if(!cursor)return loseHand(n);
     const hit=dist(cursor,fruit)<=fruit.radius;
     if(!hit)return {...n,armed:true,reachAt:null,reachSamples:0,reachProgress:0,status:'reach'};
     if(!n.armed)return {...n,status:'move-away'};
     const at=n.reachAt??now,samples=n.reachSamples+1,progress=clamp((now-at)/(fruit.hold??110),0,1);
     if(samples>=2&&progress>=1){if(n.mode==='glow'||n.mode==='circuit'){const next=resolveHandTarget(n,now);return feedback(next,next.warmupLeft<n.warmupLeft?'practice-hit':next.score>n.score?'delivered':'checkpoint',now)}let streak=n.streak+1;return feedback(nextFruit({...n,score:n.score+1,streak,best:Math.max(n.best,streak)},now),'delivered',now)}
     return {...n,reachAt:at,reachSamples:samples,reachProgress:progress,status:'hold-reach'};
   }
   if(now-n.born>7000){n=nextFruit({...n,streak:0},now);n=feedback(n,'miss',now)}
   if(input.pinch>=.50){
     n={...n,gripSamples:0,gripAt:null,releaseSamples:n.releaseSamples+1,releaseAt:n.releaseAt??now,status:n.held?'carry':'open'};
     if(n.releaseSamples>=2&&now-n.releaseAt>=45){
       if(n.held){const success=dist(input,basket)<=.18;let streak=success?n.streak+1:0;n=nextFruit({...n,score:n.score+(success?1:0),streak,best:Math.max(n.best,streak),pinch:false},now);n=feedback(n,success?'delivered':'drop',now)}
       n={...n,armed:true,pinch:false,status:'open'};
     }return n;
   }
   if(input.pinch<=.40){
     n={...n,releaseSamples:0,releaseAt:null,gripSamples:n.gripSamples+1,gripAt:n.gripAt??now,status:n.held?'carry':'pinch'};
     if(n.gripSamples>=2&&now-n.gripAt>=45&&!n.pinch){
       const hit=n.armed&&dist(input,fruitFor(n,now))<=.14;
       n={...n,pinch:true,armed:false,held:hit,status:hit?'carry':'miss'};if(hit)n=feedback(n,'caught',now);
     }return n;
   }
   return {...n,gripSamples:0,gripAt:null,releaseSamples:0,releaseAt:null,status:n.held?'carry':'open'};
 }
 // Courier only receives a calibrated nose position and optional blink scalar. No gaze / identity.
 const p=parcelFor(n,now),ok=input&&unit(input.x)&&finite(input.width)&&input.width/n.neutral.width>=.73&&input.width/n.neutral.width<=1.35;
 if(gap||!ok)return {...n,headPosition:0,targetLane:n.lane,laneSamples:0,laneSince:now,lastMotion:-Infinity,blinkArmed:false,blinkSamples:0,status:'tracking-lost',streak:0};
 const steer=steering(input,n.neutral,n.lane);
 // Two fresh agreeing samples, and 55ms minimum, prevent noisy edge oscillation.
 if(steer.desired!==n.targetLane)n={...n,targetLane:steer.desired,laneSince:now,laneSamples:1};
 else n={...n,laneSamples:n.laneSamples+1};
 if(n.targetLane!==n.lane&&n.laneSamples>=2&&now-n.laneSince>=55)n={...n,lane:n.targetLane,lastMotion:now};
 n={...n,headPosition:steer.position,status:'steer'};
 if(n.blinkEnabled&&!n.shieldUsed){
   if(input.eyesOpen){if(n.blinkArmed&&n.blinkSamples>=2){n={...n,shieldUsed:true,shieldUntil:now+2500,blinkArmed:false,blinkSamples:0};n=feedback(n,'shield',now)}else n={...n,blinkArmed:true,blinkSamples:0}}
   else if(input.blink!==null&&input.blink>=.67&&n.blinkArmed){n={...n,blinkSamples:n.blinkSamples+1}}
   else n={...n,blinkSamples:0};
 }
 if(p&&p.y>=.70&&p.slot!==n.resolved){
   n={...n,resolved:p.slot};const aligned=n.lane===p.lane&&n.lastMotion> -Infinity;
   if(p.hazard){if(aligned&&now<n.shieldUntil)n=feedback({...n,shieldUntil:-Infinity},'shielded',now);else if(aligned)n=feedback({...n,streak:0},'cloud',now);else n=feedback(n,'clear',now)}
   else{const scored=aligned;let streak=scored?n.streak+1:0;n=feedback({...n,score:n.score+(scored?1:0),streak,best:Math.max(n.best,streak)},scored?'delivered':'miss',now)}
 }
 return n;
}
export function gameView(s,now,input){
 if(!s)return null;return {mode:s.mode,score:s.score,streak:s.streak,best:s.best,remaining:Math.max(0,s.end-now),status:s.status,finished:s.finished,held:s.held,fruit:s.mode!=='courier'?fruitFor(s,now):null,warmupLeft:s.warmupLeft,checkpoint:s.mode==='circuit'?s.fruitIndex%4:undefined,basket,parcel:s.mode==='courier'?parcelFor(s,now):null,lane:s.lane,shield:s.shieldUntil>now,shieldUsed:s.shieldUsed,feedback:s.feedback&&s.feedback.until>now?s.feedback.text:null,style:s.style,reachProgress:s.reachProgress,headPosition:s.headPosition,targetLane:s.targetLane,cursor:input&&s.status!=='tracking-lost'?(s.style==='reach'&&s.mode!=='courier'?reachCursor(input,s.neutral):{x:input.x,y:input.y}):null};
}
