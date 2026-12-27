import {MODES,handInput,faceInput,calibrate,startGame,advance,gameView} from './motion-engine.mjs';
const active=new Set(['preparing','requesting','calibrate','playing']);
const stopTracks=s=>{for(const t of s?.getTracks?.()??[])try{t.stop()}catch{}};
const dispose=m=>{try{m?.close?.()}catch{}};
export function session({video,media,secure,loadSensor,clock,raf,caf,setTimer,clearTimer,onState=()=>{},onFrame=()=>{},visible=()=>true}){
 let mode='orchard',phase='idle',gen=0,model=null,stream=null,frame=null,videoFrame=null,timer=null,abort=null,endListeners=[],lastFrame=-1,lastStamp=null,lastResult=null,busy=false,lastInput=null,game=null,cal=null,score=0,best=0,metrics=null;
 const freshMs=300;
 function emit(stage=phase,view=null){onState({phase:stage,mode,score,best,view,metrics})}
 function cleanup(status){gen++;phase=status;abort?.abort();abort=null;if(frame!==null)caf(frame);frame=null;if(videoFrame!==null)video.cancelVideoFrameCallback?.(videoFrame);videoFrame=null;if(timer!==null)clearTimer(timer);timer=null;
  for(const [t,fn] of endListeners)try{t.removeEventListener('ended',fn)}catch{}endListeners=[];
  stopTracks(stream);stream=null;try{video.pause()}catch{}video.srcObject=null;dispose(model);model=null;game=null;cal=null;lastFrame=-1;lastStamp=null;lastResult=null;lastInput=null;busy=false;metrics=null;emit(status);
 }
 function select(id){if(!MODES[id])throw Error('unknown game');cleanup('idle');mode=id;score=0;best=0;emit('idle')}
 async function start({consented=false,blink=false,style='reach',duration=45000}={}){
  if(!consented||!visible()||active.has(phase))return false;
  if(!['reach','pinch'].includes(style)||![24000,45000,60000].includes(duration))return false;
  cleanup('idle');score=0;best=0;
  if(!secure||!media?.getUserMedia){phase='unsupported';emit();return false}
  if(mode==='glow'||mode==='circuit')style='reach';
  const token=++gen,kind=MODES[mode].model;abort=new AbortController();phase='preparing';emit();timer=setTimer(()=>{if(gen===token)cleanup('timeout')},35000);
  try{
   const next=await loadSensor(kind,abort.signal,{blink:kind==='face'&&!!blink});if(gen!==token){dispose(next);return false}model=next;
   metrics={path:model.path??'main',samples:0,inferenceMs:null,sampleHz:null,ageMs:null,dropped:0};
   if(!visible()){cleanup('paused');return false}phase='requesting';emit();
   const cam=await media.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:30,max:30}}});
   if(gen!==token){stopTracks(cam);return false}stream=cam;
   if(cam.getAudioTracks?.().length||cam.getVideoTracks?.().length!==1)throw Error('unexpected stream');
   for(const track of cam.getVideoTracks()){if(track.readyState==='ended'){cleanup('camera-ended');return false}let ended=()=>{if(gen===token)cleanup('camera-ended')};track.addEventListener?.('ended',ended);endListeners.push([track,ended])}
   if(!visible()){cleanup('paused');return false}
   video.muted=true;video.playsInline=true;video.srcObject=cam;await video.play();
   if(gen!==token)return false;if(!visible()){cleanup('paused');return false}
   if(!video.videoWidth||!video.videoHeight)throw Error('invalid frame dimensions');
   const aspect=video.videoWidth/video.videoHeight;phase='calibrate';emit();clearTimer(timer);timer=setTimer(()=>{if(gen===token)cleanup('calibration-timeout')},12000);
   const nextRound=neutral=>{game=startGame(mode,clock(),neutral,{blink,duration,style});phase='playing';clearTimer(timer);timer=setTimer(()=>{if(gen===token)cleanup('finished')},game.end-clock());emit('playing',gameView(game,clock(),null))};
   const publish=(input,captured,inferenceMs)=>{
    if(gen!==token)return;if(!visible()){cleanup('paused');return}busy=false;const now=clock(),age=Math.max(0,now-captured);
    const delta=lastResult===null?null:now-lastResult;lastResult=now;
    metrics={...metrics,samples:metrics.samples+1,inferenceMs:Math.round(inferenceMs),ageMs:Math.round(age),sampleHz:delta>0?Math.round(metrics.sampleHz===null?1000/delta:metrics.sampleHz*.75+250/delta):metrics.sampleHz};
    // Never grant score from frames whose inference finished too late.
    lastInput=age<=freshMs?input:null;
    if(phase==='calibrate'){const r=calibrate(cal,mode,now,lastInput,style);cal=r.state;emit('calibrate',{found:!!lastInput,position:lastInput?{x:lastInput.x,y:lastInput.y}:null,progress:cal?Math.min(1,(now-cal.start)/450):0});if(r.ready)nextRound(r.neutral)}
    else if(game){const priorEnd=game.end;game=advance(game,now,lastInput);if(game.end!==priorEnd){clearTimer(timer);timer=setTimer(()=>{if(gen===token)cleanup('finished')},Math.max(0,game.end-clock()))}score=game.score;best=game.best;emit('playing',gameView(game,now,lastInput));if(game.finished)cleanup('finished')}
   };
   const sample=(metadata)=>{
    if(gen!==token)return;
    if(!visible()){cleanup('paused');return}
    const now=clock();
    if(video.readyState<2)return;
    // rVFC identifies actual decoded frames. A millisecond throttle aliases the
    // 33.33ms cadence of 30fps into 15fps, so never clock-throttle a fresh frame.
    const presented=metadata?.presentedFrames;
    const quality=metadata?null:video.getVideoPlaybackQuality?.();
    const key=Number.isFinite(presented)?'r:'+presented:
      Number.isFinite(metadata?.mediaTime)?'t:'+metadata.mediaTime:
      quality?.totalVideoFrames>0?'q:'+quality.totalVideoFrames:'t:'+video.currentTime;
    if(key===lastFrame)return;
    // Record each observed frame before checking busy; a dropped frame is
    // never re-queued or counted repeatedly by subsequent display RAFs.
    lastFrame=key;
    if(busy||(lastStamp!==null&&now<=lastStamp)){metrics.dropped++;return}
    lastStamp=now;busy=true;
    try{
     if(typeof model.sample==='function')model.sample(video,now).then(r=>publish(r.input,now,r.inferenceMs),()=>{if(gen===token)cleanup('error')});
     else{const result=model.detectForVideo(video,now),input=kind==='hand'?handInput(result,aspect):faceInput(result);publish(input,now,clock()-now)}
    }catch{cleanup('error')}
   };
   // Camera frame callbacks process only the newest frame; visual RAF is independent.
   const hasVideoCallback=typeof video.requestVideoFrameCallback==='function';
   const videoLoop=(_timestamp,metadata)=>{if(gen!==token)return;sample(metadata);if(gen===token)videoFrame=video.requestVideoFrameCallback(videoLoop)};
   if(hasVideoCallback)videoFrame=video.requestVideoFrameCallback(videoLoop);
   const loop=()=>{
    if(gen!==token)return;if(!visible()){cleanup('paused');return}let now=clock();if(game&&now>=game.end){cleanup('finished');return}
    if(!hasVideoCallback)sample();
    if(gen!==token)return;
    if(lastResult!==null&&now-lastResult>freshMs){
      lastInput=null;if(phase==='calibrate'&&cal){cal=null;emit('calibrate',{found:false,progress:0})}
      else if(game&&game.status!=='tracking-lost'){game=advance(game,now,null);score=game.score;best=game.best;emit('playing',gameView(game,now,null))}
    }
    // No simulation or score on a paint frame. Temporal scene positions can paint at display cadence.
    if(game)onFrame({phase,mode,score,best,view:gameView(game,now,lastInput),metrics});
    frame=raf(loop);
   };frame=raf(loop);return true;
  }catch(e){if(gen!==token)return false;cleanup(e?.name==='NotAllowedError'?'denied':e?.name==='NotFoundError'?'no-camera':'error');return false}
 }
 return {select,start,stop:()=>cleanup('paused'),destroy:()=>cleanup('closed')};
}
