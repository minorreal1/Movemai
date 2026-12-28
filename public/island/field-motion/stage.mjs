// Browsers, embedded previews and Quick Play can refuse fullscreen.
// The same stage always fills the available visual viewport without it.
export function gameStage(doc, paused){
 const root=doc.documentElement
 let owned=false, playing=false
 function release(){
  if(owned&&doc.fullscreenElement===root){
   owned=false
   try{doc.exitFullscreen()?.catch(()=>{})}catch{}
  }
 }
 doc.addEventListener('fullscreenchange',()=>{
  if(doc.fullscreenElement===root){
   if(!playing)release()
  }else if(owned){
   owned=false
   if(playing)paused()
  }
 })
 return {
  enter(type,gesture){
   root.dataset.playing=type
   playing=true
   if(!gesture||!doc.fullscreenEnabled||doc.fullscreenElement||!root.requestFullscreen)return
   owned=true
   try{
    root.requestFullscreen({navigationUI:'hide'}).then(()=>{
     if(!playing)release()
    }).catch(()=>{owned=false})
   }catch{owned=false}
  },
  leave(){playing=false;delete root.dataset.playing;release()}
 }
}
