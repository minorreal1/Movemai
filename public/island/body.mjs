import {PREF,VERSION,KEY,read,choose,derive,transact,PRACTICE_REWARD} from '/relay/buddy-room/save-slot.mjs'
function credit(){
 try{
  const raw=localStorage.getItem(KEY),buddy=localStorage.getItem(PREF);
  if(raw){const old=JSON.parse(raw);if(old.version!==VERSION||!derive(old.events))return null}
  const s=choose(read(raw,buddy),buddy),d=new Date(),day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const tx=transact(s,{type:'practice',id:crypto.randomUUID(),day,buddy:s.buddy});
  if(!tx.ok)return tx.code==='cap'?0:null;
  if(localStorage.getItem(KEY)!==raw)return null;
  localStorage.setItem(KEY,JSON.stringify(tx.state));return PRACTICE_REWARD
 }catch{return null}
}
const $=sel=>document.querySelector(sel), th=new URLSearchParams(location.search).get('lang')!=='en',t=(en,thai)=>th?thai:en
document.documentElement.lang=th?'th':'en'
$('#lang').href='?lang='+t('th','en');$('#lang').textContent=t('TH','EN')
$('#menu').textContent=t('‹ Games','‹ เกม')
$('#subtitle').textContent=t('Play with your body, touch or keys. Take it at your pace.','ขยับตัว แตะจอ หรือใช้แป้นพิมพ์ เล่นได้ตามจังหวะของคุณ')
const games=[
 ['Sky Wings','cockatiel','#ffdf82',t('Shoulder lifts','ขยับไหล่'),t('Raise both hands to chest level, then lower them to fly up a cloud.','ยกมือทั้งสองระดับอกแล้วลดลง พานกขึ้นไปบนเมฆ')],
 ['Bloom Valley','lop','#ffd5e8',t('Arm stretches','กางแขน'),t('Open both arms gently to grow the flower. Hold briefly, then relax.','กางแขนเบา ๆ ค้างสักครู่ให้ดอกไม้โตแล้วผ่อนแขน')],
 ['Pond Steps','corgi','#99ebc9',t('March in place','ยกเข่าสลับ'),t('Seated or standing, lift the indicated knee a little, then lower it.','นั่งหรือยืน ยกเข่าข้างที่บอกขึ้นเล็กน้อยแล้ววางลง')],
 ['Mirror Magic','british','#decaff',t('Copy gestures','ทำท่าตาม'),t('Copy the highlighted paw or paws. Lower your hands between poses.','ยกมือตามอุ้งเท้าที่สว่าง แล้ววางมือลงก่อนท่าถัดไป')],
 ['River Ride','hamster','#a6e8ff',t('Side bends','เอนซ้ายขวา'),t('Lean slightly toward the star. Hold the direction until it lands.','เอนตัวเล็กน้อยไปทางดาว ค้างไว้จนดาวตกถึงเรือ')],
 ['Moon Sweep','fox','#ffbdaa',t('Hand tracking','วาดมือ'),t('Move either hand through the glowing moons. Reach only as far as comfortable.','เลื่อนมือข้างไหนก็ได้ผ่านดวงจันทร์ ขยับเท่าที่สบาย')]
]
const imgs=games.map(([title,id,color,sub],i)=>{
 const b=document.createElement('button')
 b.className='tile';b.style.setProperty('--tone',color)
 b.innerHTML='<i>0'+(i+1)+'</i><img alt="" src="'+id+'.webp"><b>'+title+'</b><span>'+sub+'</span>'
 b.onclick=()=>select(i);$('.grid').append(b);return b.querySelector('img')
})
const video=$('video'),stage=$('#stage'),c=$('canvas'),ctx=c.getContext('2d'),status=$('#status'),actions=$('#actions')
let index=0,mode='off',ticket=0,stream,detector,points,frame=0,prev=0,seen=-1,sincePose=0,w,h,score=0,lastHit=-10,clock=0,wait=0,armed=true,base=null,hold=0,side=0,gesture='',aim=[.5,.5],lane=0,boat=0,fall=0,stable=0,cal=[],lastSign='',target=0,finished=false
const left=t('Left','ซ้าย'),right=t('Right','ขวา'),both=t('Both','สองมือ'),low=t('Lower hands','ลดมือลง'),rest=t('Relax arms','ผ่อนแขน'),stop=t('End round','จบรอบ')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function action(label,cb,id=''){
 const el=document.createElement('button');el.textContent=label;el.onclick=cb;if(id)el.id=id;actions.append(el)
}
function msg(s){if(status.textContent!==s)status.textContent=s}
function shutdown(){
 ++ticket;mode='off';cancelAnimationFrame(frame)
 stream?.getTracks().forEach(a=>a.stop());stream=null;video.pause();video.srcObject=null;video.hidden=true;stage.classList.remove('live')
 detector?.close();detector=null;points=base=null;seen=-1
}
function home(){
 shutdown();$('#room').hidden=true;$('#gallery').hidden=false;$('#lang').hidden=false
}
$('#menu').onclick=home
function select(i,notice=''){
 shutdown();index=i;score=clock=hold=lane=boat=fall=stable=0;armed=true;finished=false;lastHit=-10;cal=[];aim=[.5,.5];target=0
 $('#gallery').hidden=true;$('#room').hidden=false;$('#lang').hidden=true
 $('h2').textContent=games[i][0];$('#hint').textContent=games[i][4]
 $('#notice').textContent=t('Clear space. Rest if uncomfortable. Camera mode processes video locally without recording, uploading or microphone access.','เว้นพื้นที่ให้โล่ง พักเมื่อรู้สึกไม่สบาย โหมดกล้องประมวลผลในเครื่อง ไม่บันทึก ไม่ส่งภาพ และไม่ใช้ไมค์')
 actions.replaceChildren();action(t('Play with touch','เล่นแบบแตะ'),practice);action(t('Enable camera','เปิดกล้อง'),camera)
 msg(notice||t('8 stars · No time limit','เก็บ 8 ดาว • ไม่จำกัดเวลา'));count();size();draw()
}
function count(){$('#count').textContent='★ '+score+' / 8'}
function practice(){
 mode='practice';actions.replaceChildren()
 const labels=[[t('Flap','กระพือปีก')],[t('Grow','เบ่งบาน')],[left,right],[left,both,right],[left,right],[t('Collect','เก็บดาว')]][index]
 labels.forEach((label,k)=>action(label,()=>control(labels.length===1?0:labels.length===2?k*2-1:k-1)))
 action(stop,()=>select(index),'stop');start()
}
const resetCamera=t('Camera unavailable. Check permissions or try touch.','กล้องไม่พร้อม ตรวจสอบสิทธิ์หรือเล่นแบบแตะ')
async function camera(){
 const token=++ticket;actions.replaceChildren();action(t('Cancel','ยกเลิก'),()=>select(index),'stop');mode='loading'
 msg(t('Loading local motion model…','กำลังเตรียมระบบตรวจการเคลื่อนไหว…'))
 try{
 const vendor='/relay/arcade/vendor/'
 const {PoseLandmarker,FilesetResolver}=await import(vendor+'vision_bundle.mjs')
 if(ticket!==token)return
 const engine=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(vendor+'wasm'),{baseOptions:{modelAssetPath:'/island/pose.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.45,minTrackingConfidence:.45})
 if(ticket!==token){engine.close();return}
 detector=engine;msg(t('Allow camera access to play.','อนุญาตการใช้กล้องเพื่อเริ่มเกม'))
 const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
 if(ticket!==token){source.getTracks().forEach(a=>a.stop());return}
 stream=source;video.srcObject=source;video.hidden=false;await video.play();if(ticket!==token)return
 stage.classList.add('live');mode='camera';actions.replaceChildren();action(stop,()=>select(index),'stop')
 action(t('Recenter','ตั้งท่าใหม่'),()=>{base=null;cal=[];armed=true;hold=0})
 source.getVideoTracks()[0].onended=()=>{if(token===ticket)select(index,resetCamera)}
 start()
 }catch(e){if(ticket===token)select(index,resetCamera)}
}
function start(){prev=performance.now();frame=requestAnimationFrame(loop)}
function win(){
 if(finished)return
 finished=true;shutdown();draw()
 msg(t('All eight stars collected!','ครบ 8 ดาวแล้ว!'));actions.replaceChildren()
 action(t('Again','อีกครั้ง'),()=>select(index));action(t('Next game','เกมต่อไป'),()=>select((index+1)%6))
 const amount=credit()
 $('#notice').textContent=amount?t('+20 practice coins · +10 buddy XP','+20 เหรียญฝึกเล่น · +10 XP ให้คู่หู'):amount===0?t('Daily coin limit reached','ครบโควตาเหรียญวันนี้แล้ว'):t('Local save unavailable','บันทึกในเครื่องไม่ได้')
}
const mirror=[-1,1,0,1,-1,0,-1,1]
function desired(){return index===3?mirror[score]:index===4?[-1,1,1,-1,1,-1,-1,1][score]:score%2?1:-1}
const dir=v=>v<0?left:v>0?right:both
function hit(){
 if(score>=8||clock-lastHit<.22)return
 score++;count();lastHit=clock;hold=0;armed=false;stable=0
 if(score===8)win()
}
function cue(){
 if(mode==='camera'&&!armed&&index<4)return index===2?t('Lower knee','วางเข่าลง'):index===1?rest:low
 if(mode==='practice'&&index===1)return t("Tap four times per bloom","แตะ 4 ครั้งให้ดอกไม้บาน")
 if(mode==='practice'&&index<2)return t('Tap or press Space','แตะหรือกด Space')
 return [t('Lift both hands','ยกสองมือ'),t('Spread arms','กางแขน'),dir(desired()),dir(desired()),dir(desired()),mode==='camera'?t('Touch the moon','แตะดวงจันทร์'):t('Tap the moon or press Space','แตะดวงจันทร์หรือกด Space')][index]
}
function control(v){
 if(mode!=='practice')return
 if(index===4){lane=v;return}
 if(index===1){hold+=.25;if(hold>=1)hit();return}
 if(index===2||index===3){if(v!==desired()){msg(t('Try ','ลอง')+dir(desired()));return}}
 hit()
}
function moon(){
 const [x,y]=[[.34,.48],[.65,.36],[.43,.29],[.68,.5],[.53,.43],[.35,.35],[.59,.31],[.4,.49]][score%8]
 if(base)return [Math.max(.14,Math.min(.86,base.x+(x-.5)*base.span*4.4)),Math.max(.14,Math.min(.86,base.sy+(y-.4)*base.torso*3))]
 return [x,y]
}
c.onpointerdown=e=>{
 if(mode!=='practice')return
 const rect=c.getBoundingClientRect(),x=(e.clientX-rect.left)/w,y=(e.clientY-rect.top)/h
 if(index===5){const [mx,my]=moon();if(Math.hypot((x-mx)*w,(y-my)*h)<Math.max(38,h*.12))hit();return}
 control(index<2?0:index===3&&Math.abs(x-.5)<.17?0:x<.5?-1:1)
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(mode!=='off')select(index);else home();return}
 if(mode!=='practice'||e.repeat||!['ArrowLeft','ArrowRight',' ','ArrowUp'].includes(e.key))return
 if(e.target.id==='stop'&&e.key===' ')return
 e.preventDefault();control(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)
})
function size(){
 w=stage.clientWidth;h=stage.clientHeight;const d=Math.min(2,devicePixelRatio)
 c.width=w*d;c.height=h*d;ctx.setTransform(d,0,0,d,0,0)
}
new ResizeObserver(()=>{if(!$('#room').hidden){size();base=null;cal=[];draw()}}).observe(stage)
function processPose(lm,dt){
 const ok=[11,12,23,24,...(index===2?[25,26]:index===4?[]:[15,16])].every(i=>lm?.[i]&&lm[i].visibility>.42&&lm[i].x>0&&lm[i].x<1&&lm[i].y>0&&lm[i].y<1)
 if(!ok){points=null;stable=0;cal=[];hold=0;msg(index===2?t('Show shoulders, hips and knees','ให้เห็นไหล่ สะโพก และเข่า'):t('Step back until your torso and arms are visible','ถอยให้เห็นลำตัวและแขน'));return}
 const k=Math.min(w/video.videoWidth,h/video.videoHeight),sx=video.videoWidth*k/w,sy=video.videoHeight*k/h
 points=lm.map(p=>({x:.5+(.5-p.x)*sx,y:.5+(p.y-.5)*sy,v:p.visibility}))
 const [rs,ls,,,rw,lw,,,,,,,rh,lh,rk,lk]=points.slice(11)
 const span=Math.abs(rs.x-ls.x),center=(rs.x+ls.x)/2,shoulder=(rs.y+ls.y)/2,torso=(rh.y+lh.y)/2-shoulder
 if(!base){
 msg(t('Face forward, arms relaxed. Hold still…','หันหน้าหากล้อง ปล่อยแขนสบาย ๆ ค้างไว้…'))
 if(torso<.09||span<.07){cal=[];return}
 const sample={x:center,sy:shoulder,torso,span,l:lk.y,r:rk.y,lean:center-(rh.x+lh.x)/2}
 if(cal.length&&Math.abs(center-cal[0].x)>.04)cal=[]
 cal.push(sample)
 if(cal.length>=8){base={};for(const key of Object.keys(sample))base[key]=cal.reduce((n,p)=>n+p[key],0)/cal.length}
 return
 }
 const highL=lw.y<ls.y+.38*base.torso,highR=rw.y<rs.y+.38*base.torso,down=lw.y>ls.y+.53*base.torso&&rw.y>rs.y+.53*base.torso
 const wide=(rw.x-lw.x)/base.span
 if(index===4){
 const lean=(center-(rh.x+lh.x)/2-base.lean)/base.span
 lane=lean<-.105?-1:lean>.105?1:Math.abs(lean)<.065?0:lane
 }else if(index===5){
 const [x,y]=moon()
 if([lw,rw].some(p=>Math.hypot((p.x-x)*w,(p.y-y)*h)<Math.max(24,base.span*w*.33)))hit()
 }else if(!armed){
 if(index===2?lk.y>base.l-.065*base.torso&&rk.y>base.r-.065*base.torso:index===1?wide<1.46:down)armed=true
 }else if(index===1){
 hold=Math.min(1,Math.max(0,hold+(wide>1.74?dt:-dt*.7)))
 if(hold>=1)hit()
 }else{
 const check=index===2?(desired()<0?base.l-lk.y:base.r-rk.y)>.128*base.torso:index===0?highL&&highR:desired()<0?highL&&!highR:desired()>0?highR&&!highL:highL&&highR
 stable=check?stable+dt:0;if(stable>.12)hit()
 }
}
function loop(now){
 const dt=Math.max(0,Math.min(.1,(now-prev)/1000));prev=now;clock+=dt
 if(mode==='camera'&&video.readyState>=2&&video.currentTime!==seen){
 seen=video.currentTime
 try{processPose(detector.detectForVideo(video,now).landmarks[0],Math.min(.18,(now-sincePose)/1000));sincePose=now}catch{select(index,resetCamera);return}
 }
 if(finished||mode==='off')return
 if(mode==='camera'&&now-sincePose>1300){points=null;msg(t("Waiting for the camera…","กำลังรอภาพจากกล้อง…"))}
 if(mode==='practice'||base&&points){
 msg(cue())
 if(index===4){
 boat+=(lane-boat)*Math.min(1,dt*10);fall+=dt*.42
 if(fall>=1){fall=0;if(Math.abs(boat-desired())<.56)hit()}
 }
 }
 if(finished)return
 draw();frame=requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode!=='off')select(index,t('Paused. Start a fresh round when ready.','หยุดแล้ว เริ่มรอบใหม่เมื่อพร้อม'))})
window.addEventListener('pagehide',shutdown)
const X=ctx
function oval(x,y,a,b,color){X.beginPath();X.ellipse(x,y,Math.max(0,a),Math.max(0,b),0,0,Math.PI*2);X.fillStyle=color;X.fill()}
function path(pts,color,width){X.beginPath();for(const p of pts)X.lineTo(...p);X.lineCap='round';X.lineJoin='round';X.strokeStyle=color;X.lineWidth=width;X.stroke()}
function star(x,y,r){
 X.beginPath();for(let i=0;i<10;i++){let s=i*Math.PI/5,l=r*(i%2?.55:1);X.lineTo(x+Math.sin(s)*l,y-Math.cos(s)*l)}
 X.closePath();X.fillStyle='#ffcf28';X.strokeStyle='white';X.lineWidth=3;X.stroke();X.fill()
}
function draw(){
 if(!w||!h)return
 X.clearRect(0,0,w,h)
 const live=mode==='camera',unit=Math.min(w,h),g=games[index],img=imgs[index],p=score/8,bounce=reduced.matches?0:Math.max(0,Math.sin(Math.min(1,(clock-lastHit)*2.6)*Math.PI)),u=unit/360
 const pet=(x,y,d)=>{
 if(img.naturalWidth){const side=d*unit,scale=side/Math.max(img.naturalWidth,img.naturalHeight);X.save();X.translate(x*w,y*h);X.rotate(bounce*.094);X.shadowColor='#14376044';X.shadowBlur=10;X.shadowOffsetY=u*5;X.drawImage(img,-img.naturalWidth*scale/2,-img.naturalHeight*scale/2,img.naturalWidth*scale,img.naturalHeight*scale);X.restore()}}
 if(!live){
 const grad=X.createLinearGradient(0,0,0,h);grad.addColorStop(0,['#54bafb','#ffc6d0','#69dfdf','#8e7ded','#7fd5fc','#2e236a'][index]);grad.addColorStop(1,index===5?'#69509f':'#fff9df')
 X.fillStyle=grad;X.fillRect(0,0,w,h)
 for(let j=0;j<23;j++){let x=(j*.371%1)*w,y=(j*.233%1)*h;oval(x,y,(j%4+1)*u,(j%4+1)*u,'#ffffff97')}
 if(index===1||index===2||index===4){
 oval(w*.24,h*.91,w*.68,h*.39,'#97dc88');oval(w*.86,h*.91,w*.58,h*.34,'#59cb9b')
 if(index!==1){X.fillStyle='#33bbdc';X.fillRect(0,h*.62,w,h*.38);for(let i=0;i<14;i++)oval((i*.371%1)*w,(.64+i*.022)*h,w*.039,2*u,'#b8faff91')}
 }
 if(index===3)for(let j=0;j<5;j++)oval((.1+.2*j)*w,.98*h,w*.19,h*.194,'#efeaff')
 }
 if(live&&points){
 for(const [a,b] of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28]]){
 const l=points[a],r=points[b]
 if(l.v>.42&&r.v>.42)path([[l.x*w,l.y*h],[r.x*w,r.y*h]],'#9efbebc5',4*u)
 }
 for(const j of [15,16,25,26]){
 const a=points[j];if(a.v>.42){oval(a.x*w,a.y*h,11*u,11*u,'white');oval(a.x*w,a.y*h,8*u,8*u,'#19bbaf')}
 }
 }
 if(index===0){
 const y=.75-p*.46-bounce*.081,x=live?.193:.5
 for(let j=0;j<6;j++){
 const cx=w*(j%2?.793:.17),cy=h*((j*.233+p)%1)
 oval(cx,cy,w*.11,h*.05,'#ffffffbc');oval(cx,cy-h*.037,w*.065,h*.054,'#ffffffbc')
 }
 star(x*w,h*.126,30*u);pet(x,y,live?.23:.4)
 }else if(index===1){
 const x=w*(live?.21:.63),y=h*(.61-.3*p-.068*hold)
 path([[x,h],[x,y]],'#238965',11*u);oval(x-.045*w,.742*h,.06*w,.04*h,'#3eab66')
 for(let j=0;j<8;j++){let angle=j*Math.PI/4,r=unit*(.06+.047*hold+.04*p)
 oval(x+Math.sin(angle)*r,y+Math.cos(angle)*r,r*.51,r*.51,j<score?'#ff6594':'#fff7ec')}
 star(x,y,unit*.084);pet(live?.84:.28,.731-bounce*.08,live?.24:.37)
 }else if(index===2||index===3){
 for(let j of [-1,1]){
 const x=w*(.5+j*.284),y=h*(index===2?.82:.39)
 const on=desired()===j||desired()===0,fill=on?'#ffcc40':'#9bccca'
 if(index===2){oval(x,y,.177*w,h*.078,'#288f7b');oval(x,y-h*.014,.177*w,h*.078,on?'#bbf24a':'#60dc94')}
 else{
 oval(x,y,34*u,28*u,fill);for(let k=-1;k<=1;k++)oval(x+k*25*u,y-(45-9*k*k)*u,11*u,14*u,fill)
 }
 if(on)star(x,y-(index===2?.18*h:0),22*u)
 }
 pet(index===2?.5-.284*desired():.5,(index===2?.63:.678)-bounce*.135,live?.2:.334)
 }else if(index===4){
 const x=w*(.5+.285*boat)
 star(w*(.5+.285*desired()),h*(.11+.68*fall),29*u)
 pet(x/w,.69,.26)
 oval(x,.805*h,unit*.177,unit*.05,'#b96943');path([[x-.17*unit,.78*h],[x+.17*unit,.78*h]],'#ffc044',12*u)
 }else{
 const [x,y]=moon()
 if(!live)pet(.5,.79,.34)
 X.save();X.shadowBlur=28;X.shadowColor='#ffe072';oval(x*w,y*h,32*u,32*u,'#ffe56f')
 oval(x*w+11*u,y*h-9*u,24*u,24*u,'#6654a1');star(x*w+14*u,y*h-12*u,13*u);X.restore()
 }
 if(bounce>0)for(let i=0;i<7;i++){const a=2*Math.PI*i/7;star(w*.5+unit*.33*Math.sin(a),h*.49+unit*.33*Math.cos(a),bounce*12*u)}
 if(finished){
 X.fillStyle='#143253ba';X.fillRect(0,0,w,h);pet(.5,.55,.54)
 for(let j=-1;j<=1;j++)star(w*.5+j*unit*.169,h*.129+Math.abs(j)*unit*.051,(38-Math.abs(j)*10)*u)
 }
}
