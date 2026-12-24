import {fingertip,startGame,advance,targetFor} from './move-play-engine.mjs';
import {startRhythm,rhythmStep,rhythmTarget} from './rhythm-reach-engine.mjs';
import {torsoPose,startSide,sideStep,sideTarget} from './side-step-engine.mjs';
import {mirrorArms,startMirror,mirrorStep,mirrorTarget,skipMirror} from './mirror-pose-engine.mjs';
import {TARGETS,startBloom,bloomView,advanceBloom} from './sequence-bloom.mjs';

export const games=Object.freeze({
 tap:{model:'hand',start:(t,o)=>startGame(t,{...o,fixture:true}),step:advance,read:fingertip,view:(s,t)=>({target:targetFor(s),score:s.score,status:s.status})},
 rhythm:{model:'hand',start:startRhythm,step:rhythmStep,read:fingertip,view:(s,t)=>({beat:rhythmTarget(s,t),score:s.score,status:s.status})},
 side:{model:'pose',start:startSide,step:sideStep,read:torsoPose,view:(s,t)=>({side:sideTarget(s,t),score:s.score,status:s.status})},
 mirror:{model:'pose',start:startMirror,step:mirrorStep,read:mirrorArms,skip:skipMirror,view:(s,t)=>({pose:mirrorTarget(s,t),score:s.score,status:s.status})},
 bloom:{model:'hand',start:(t,o)=>startBloom(t,{...o,fixture:false,length:2}),step:advanceBloom,read:fingertip,view:(s,t)=>{const {phase:bloomPhase,...view}=bloomView(s,t);return {...view,bloomPhase,targets:TARGETS,score:s.index}}}
});
const stopTracks=s=>{for(const track of s?.getTracks?.()??[])try{track.stop()}catch{}};
const close=m=>{try{m?.close?.()}catch{}};
const cameraOptions={audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:20,max:24}}};
const active=new Set(['preparing','requesting-camera','playing']);
export function createSession({video,media,secure,loadModel,clock,raf,caf,setTimer,clearTimer,onState=()=>{},isVisible=()=>true}){
 let generation=0,phase='idle',chosen=null,engine=null,game=null,stream=null,model=null,frame=null,timer=null,abort=null,trackEnds=[],lastDecode=-1,lastStamp=null,score=0;
 function emit(status=phase,payload={}){onState({game:chosen,score,...payload,phase:status})}
 function cleanup(status='paused'){
   generation++;phase=status;abort?.abort();abort=null;
   if(frame!==null){caf(frame);frame=null}if(timer!==null){clearTimer(timer);timer=null}
   for(const [t,f] of trackEnds)try{t.removeEventListener('ended',f)}catch{}trackEnds=[];
   stopTracks(stream);stream=null;try{video.pause()}catch{}video.srcObject=null;
   close(model);model=null;game=null;engine=null;lastStamp=null;lastDecode=-1;
   emit(status);
 }
 function select(id){if(!games[id])throw Error('unknown game');cleanup('idle');chosen=id;score=0;emit('idle')}
 function publish(now,cursor){let view=engine.view(game,now);score=view.score??0;emit('playing',{...view,cursor,remaining:Math.max(0,game.end-now)})}
 function completed(){return game?.status==='finished'||game?.phase==='finished'}
 function finish(){if(!game||!engine)return;const t=Math.max(clock(),game.end);if(!completed()){game=engine.step(game,t,null).state;score=engine.view(game,t).score??0}cleanup('finished')}
 async function start({consented=false,seated=true}={}){
   if(!consented||!chosen||!isVisible()||active.has(phase))return false;
   cleanup('idle');score=0;
   if(!secure||!media?.getUserMedia){phase='unsupported';emit();return false}
   const token=++generation,kind=games[chosen];engine=kind;abort=new AbortController();phase='preparing';emit();timer=setTimer(()=>{if(generation===token)cleanup('timeout')},35000);
   try{
      const mdl=await loadModel(kind.model,abort.signal);
      if(generation!==token){close(mdl);return false}model=mdl;
      if(!isVisible()){cleanup('paused');return false}
      phase='requesting-camera';emit();
      const s=await media.getUserMedia(cameraOptions);
      if(generation!==token){stopTracks(s);return false}
      stream=s;
      if(s.getAudioTracks?.().length||s.getVideoTracks?.().length!==1)throw Error('unexpected stream');
      for(const track of s.getVideoTracks()){if(track.readyState==='ended'){cleanup('camera-ended');return false}const ended=()=>{if(generation===token)cleanup('camera-ended')};track.addEventListener?.('ended',ended);trackEnds.push([track,ended])}
      if(!isVisible()){cleanup('paused');return false}
      video.muted=true;video.playsInline=true;video.srcObject=s;await video.play();
      if(generation!==token)return false;
      if(!isVisible()){cleanup('paused');return false}
      const aspect=video.videoWidth/video.videoHeight;
      game=kind.start(clock(),{duration:30000,seated,aspect,fixture:true});phase='playing';
      clearTimer(timer);timer=setTimer(()=>{if(generation===token)finish()},30000);publish(clock(),null);
      const loop=()=>{
        if(generation!==token)return;if(!isVisible()){cleanup('paused');return}
        const now=clock();if(now>=game.end){finish();return}
        try{
          let cursor=null;
          if(video.readyState>=2&&video.currentTime!==lastDecode&&(lastStamp===null||now-lastStamp>=55)){
            lastDecode=video.currentTime;lastStamp=now;
            const result=model.detectForVideo(video,now);cursor=kind.read(result,true);game=kind.step(game,now,cursor).state;publish(now,cursor);
          }else if(lastStamp!==null&&now-lastStamp>300){game=kind.step(game,now,null).state;publish(now,null)}
          else if(lastStamp===null&&now-(game.start??game.begin)>300){game=kind.step(game,now,null).state;publish(now,null)}
          if(completed()){cleanup('finished');return}
          frame=raf(loop);
        }catch{cleanup('error')}
      };
      frame=raf(loop);return true;
   }catch(e){if(generation!==token)return false;cleanup(e?.name==='NotAllowedError'?'denied':e?.name==='NotFoundError'?'no-camera':'error');return false}
 }
 function skip(){if(phase==='playing'&&game&&engine?.skip){game=engine.skip(game,clock());publish(clock(),null)}}
 return {select,start,stop:()=>cleanup('paused'),destroy:()=>cleanup('closed'),skip};
}
