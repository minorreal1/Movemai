import {MODES,handInput,faceInput,calibrate,startGame,advance,gameView} from './motion-engine.mjs';
const active=new Set(['preparing','requesting','calibrate','playing']);
const stopTracks=s=>{for(const t of s?.getTracks?.()??[])try{t.stop()}catch{}};
const dispose=m=>{try{m?.close?.()}catch{}};
export function session({video,media,secure,loadSensor,clock,raf,caf,setTimer,clearTimer,onState=()=>{},visible=()=>true}){
 let mode='orchard',phase='idle',gen=0,model=null,stream=null,frame=null,timer=null,abort=null,endListeners=[],lastFrame=-1,lastStamp=null,game=null,cal=null,score=0,best=0;
 function emit(stage=phase,view=null){onState({phase:stage,mode,score,best,view})}
 function cleanup(status){gen++;phase=status;abort?.abort();abort=null;if(frame!==null)caf(frame);frame=null;if(timer!==null)clearTimer(timer);timer=null;
  for(const [t,fn] of endListeners)try{t.removeEventListener('ended',fn)}catch{}endListeners=[];
  stopTracks(stream);stream=null;try{video.pause()}catch{}video.srcObject=null;dispose(model);model=null;game=null;cal=null;lastFrame=-1;lastStamp=null;emit(status);
 }
 function select(id){if(!MODES[id])throw Error('unknown game');cleanup('idle');mode=id;score=0;best=0;emit('idle')}
 async function start({consented=false,blink=false}={}){
  if(!consented||!visible()||active.has(phase))return false;cleanup('idle');score=0;best=0;
  if(!secure||!media?.getUserMedia){phase='unsupported';emit();return false}
  const token=++gen,kind=MODES[mode].model;abort=new AbortController();phase='preparing';emit();timer=setTimer(()=>{if(gen===token)cleanup('timeout')},35000);
  try{
   const next=await loadSensor(kind,abort.signal,{blink:kind==='face'&&!!blink});if(gen!==token){dispose(next);return false}model=next;
   if(!visible()){cleanup('paused');return false}phase='requesting';emit();
   const cam=await media.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:24}}});
   if(gen!==token){stopTracks(cam);return false}stream=cam;
   if(cam.getAudioTracks?.().length||cam.getVideoTracks?.().length!==1)throw Error('unexpected stream');
   for(const track of cam.getVideoTracks()){if(track.readyState==='ended'){cleanup('camera-ended');return false}let ended=()=>{if(gen===token)cleanup('camera-ended')};track.addEventListener?.('ended',ended);endListeners.push([track,ended])}
   if(!visible()){cleanup('paused');return false}
   video.muted=true;video.playsInline=true;video.srcObject=cam;await video.play();
   if(gen!==token)return false;if(!visible()){cleanup('paused');return false}
   if(!video.videoWidth||!video.videoHeight)throw Error('invalid frame dimensions');
   const aspect=video.videoWidth/video.videoHeight;phase='calibrate';emit();clearTimer(timer);timer=setTimer(()=>{if(gen===token)cleanup('calibration-timeout')},12000);
   const nextRound=neutral=>{game=startGame(mode,clock(),neutral,{blink});phase='playing';clearTimer(timer);timer=setTimer(()=>{if(gen===token)cleanup('finished')},game.duration);emit('playing',gameView(game,clock(),null))};
   const loop=()=>{
    if(gen!==token)return;if(!visible()){cleanup('paused');return}let now=clock();if(game&&now>=game.end){cleanup('finished');return}
    try{
     if(video.readyState>=2&&video.currentTime!==lastFrame&&(lastStamp===null||now-lastStamp>=55)){
      lastFrame=video.currentTime;lastStamp=now;const result=model.detectForVideo(video,now);const input=kind==='hand'?handInput(result,aspect):faceInput(result);
      if(phase==='calibrate'){const r=calibrate(cal,mode,now,input);cal=r.state;emit('calibrate',{found:!!input,progress:cal?Math.min(1,(now-cal.start)/450):0});if(r.ready)nextRound(r.neutral)}
      else if(game){game=advance(game,now,input);score=game.score;best=game.best;emit('playing',gameView(game,now,input));if(game.finished){cleanup('finished');return}}
     }else if(lastStamp!==null&&now-lastStamp>300){
       if(phase==='calibrate'){cal=null;emit('calibrate',{found:false,progress:0})}
       else if(game){game=advance(game,now,null);score=game.score;best=game.best;emit('playing',gameView(game,now,null))}
     }
     frame=raf(loop);
    }catch{cleanup('error')}
   };frame=raf(loop);return true;
  }catch(e){if(gen!==token)return false;cleanup(e?.name==='NotAllowedError'?'denied':e?.name==='NotFoundError'?'no-camera':'error');return false}
 }
 return {select,start,stop:()=>cleanup('paused'),destroy:()=>cleanup('closed')};
}
