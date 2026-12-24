import assert from 'node:assert/strict';
import {createSession,games} from './dist/session.mjs';
let checks=0;
const pass=(cond,msg)=>{assert.ok(cond,msg);checks++};
function defer(){let resolve,reject;let promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}}
function rig({load,request,secure=true,media=true}={}){
 let now=1000,seq=0,camCalls=0,modelCalls=[],closed=0,stops=0,visibility=true,last=null,video={readyState:2,currentTime:0,videoWidth:640,videoHeight:480,srcObject:null,muted:false,playsInline:false,play:async()=>{},pause:()=>{}},timers=new Map,rafs=new Map,listeners={};
 const track={readyState:'live',stop(){stops++;this.readyState='ended'},addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]}};
 const stream={getTracks:()=>[track],getAudioTracks:()=>[],getVideoTracks:()=>[track]};
 const model={close(){closed++},detectForVideo(){return {landmarks:[]}}};
 const m={getUserMedia:async o=>{camCalls++;assert.equal(o.audio,false);return request?request.promise:stream}};
 const sess=createSession({video,media:media?m:null,secure,loadModel:async(k,signal)=>{modelCalls.push(k);return load?load.promise:model},clock:()=>now,raf:f=>{rafs.set(++seq,f);return seq},caf:i=>rafs.delete(i),setTimer:(f,t)=>{timers.set(++seq,{f,t});return seq},clearTimer:i=>timers.delete(i),onState:s=>{last=s},isVisible:()=>visibility});
 return {sess,video,stream,model,status:()=>last,cams:()=>camCalls,models:()=>modelCalls,closed:()=>closed,stops:()=>stops,timers:()=>timers.size,frames:()=>rafs.size,hide:()=>visibility=false,ended:()=>listeners.ended?.(),tick:(dt=70)=>{now+=dt;video.currentTime+=dt/1000;let f=[...rafs.entries()];for(let[i,v]of f){rafs.delete(i);v()}},timeout:()=>{let a=[...timers.values()];for(const t of a)t.f()}};
}
for(const [id,g] of Object.entries(games)){
 let r=rig();r.sess.select(id);pass(r.cams()===0&&r.models().length===0,id+' idle');
 pass(!(await r.sess.start({consented:false})),id+' consent blocks');
 pass(await r.sess.start({consented:true}),id+' start');
 pass(r.models()[0]===g.model&&r.models().length===1,id+' only required model');
 pass(r.cams()===1&&r.video.srcObject===r.stream,id+' camera local only');
 for(let n=0;n<20;n++)r.tick();
 pass(r.status().phase==='playing'&&r.status().score===0,id+' absent result earns nothing');
 r.sess.stop();pass(r.stops()===1&&r.closed()===1&&r.video.srcObject===null&&r.timers()===0&&r.frames()===0,id+' stop clears all');
}
let r=rig({secure:false});r.sess.select('tap');pass(!(await r.sess.start({consented:true}))&&r.cams()===0&&r.models().length===0,'insecure context');
r=rig();r.sess.select('tap');r.hide();pass(!(await r.sess.start({consented:true}))&&r.cams()===0,'hidden start');
r=rig();r.sess.select('tap');await r.sess.start({consented:true});r.hide();r.tick();pass(r.status().phase==='paused'&&r.stops()===1,'hidden frame stops');
r=rig();r.sess.select('side');await r.sess.start({consented:true});r.ended();pass(r.status().phase==='camera-ended'&&r.stops()===1&&r.closed()===1,'ended track');
r=rig();r.sess.select('mirror');await r.sess.start({consented:true});r.tick(30000);pass(r.status().phase==='finished'&&r.stops()===1&&r.frames()===0,'30s hard cutoff');
r=rig();r.sess.select('tap');await r.sess.start({consented:true});r.sess.select('bloom');pass(r.status().phase==='idle'&&r.status().game==='bloom'&&r.stops()===1&&r.closed()===1,'selection closes camera');
let d=defer();r=rig({load:d});r.sess.select('tap');let task=r.sess.start({consented:true});r.sess.select('side');d.resolve(r.model);pass(!(await task)&&r.closed()===1&&r.cams()===0,'late model closes, no permission');
d=defer();r=rig({request:d});r.sess.select('tap');task=r.sess.start({consented:true});await Promise.resolve();await Promise.resolve();r.sess.destroy();d.resolve(r.stream);pass(!(await task)&&r.stops()===1&&r.closed()===1,'late stream stopped');
d=defer();r=rig({load:d});r.sess.select('tap');task=r.sess.start({consented:true});r.timeout();d.resolve(r.model);pass(!(await task)&&r.status().phase==='timeout'&&r.closed()===1&&r.cams()===0,'timeout closes late model');
d=defer();r=rig({request:d});r.sess.select('tap');task=r.sess.start({consented:true});await Promise.resolve();await Promise.resolve();d.reject(Object.assign(new Error('denied'),{name:'NotAllowedError'}));pass(!(await task)&&r.status().phase==='denied'&&r.closed()===1,'denial closes model');
console.log(checks+' shared controller assertions passed; fixtures only / no real camera.');
