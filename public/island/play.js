// MoveMAI · Move Play. Camera-free arcade practice.
(function(){
"use strict";
window.openPlay=function(container,exit,reward,begin,offer){
const th=/^th/i.test(document.documentElement.lang),t=(en,thai)=>th?thai:en;
const games=[
 ['Pocket Orchard',t('Catch apples in your basket.','รับแอปเปิลที่ร่วงลงมาให้ทัน'),t('Tap or drag to steer • ← →','ลากหรือแตะเพื่อเลื่อนตะกร้า • ← →'),'#f8ffcb'],
 ['Cloud Courier',t('Fly into the stars. Switch lanes to collect them.','บินรับดาว สลับช่องให้ตรงกับดาว'),t('Tap a lane • ← →','แตะช่องที่อยากบินไป • ← →'),'#d8f8ff'],
 ['Glow Grid',t('Find the glowing bunny before it hides.','แตะกระต่ายตัวที่โผล่มาก่อนจะหลบไป'),t('Tap a tile • keys 1–9','แตะช่องที่สว่าง • ปุ่ม 1–9'),'#f1e9ff'],
 ['Circuit Sweep',t('Catch the comet inside the bright arc.','จับดาวหางตอนอยู่ในแถบสีสว่าง'),t('Tap anywhere to catch • Space','แตะตรงไหนก็ได้ตอนดาวเข้าแถบ • Space'),'#fff1bd']
];
const root=document.createElement('section');
root.className='mmplay';root.setAttribute('aria-label','Move Play');container.replaceChildren(root);
root.innerHTML=`<style>
.mmplay,.mmplay *{box-sizing:border-box}
.mmplay{--ink:#18344d;color:var(--ink);font:600 15px/1.45 "Nunito",Thai,Tahoma,system-ui,sans-serif;background:#edf6fb radial-gradient(#bbd9e077 1px,transparent 1.5px) 0 0/16px 16px;width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;isolation:isolate;text-align:center;position:relative;-webkit-tap-highlight-color:transparent}
.mmplay [hidden]{display:none!important}
.mmplay :is(button,a){display:inline-flex;align-items:center;justify-content:center;gap:7px;appearance:none;cursor:pointer;font:inherit;font-weight:800;line-height:1.3;text-transform:none;letter-spacing:0;text-decoration:none;position:relative;color:var(--ink);background:white;border:2px solid #18344d14;box-shadow:0 3px 0 #18344d1f;border-radius:18px;padding:9px 14px;margin:0;min-height:44px;min-width:44px;touch-action:manipulation}
.mmplay button:active{transform:translateY(2px);box-shadow:none}
.mmplay :focus-visible{outline:3px solid #145aee;outline-offset:3px}
.mmplay button:hover{border-color:#18344d77}
.mmplay .mp-shell{margin:auto;width:min(100%,540px);padding:max(12px,env(safe-area-inset-top)) 14px max(22px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;min-height:min(100%,860px);justify-content:center}
.mmplay .mp-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmplay .mp-round{border-radius:50%;padding:8px;font-size:20px}
.mmplay .mp-title{font-size:clamp(18px,4.5vw,23px);letter-spacing:-.6px;font-weight:1000}
.mmplay .mp-best{font-size:13px;text-align:right}
.mmplay .mp-choices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.mmplay .mp-choices button{font-size:clamp(11px,3.3vw,14px);border-radius:16px;flex-direction:column;gap:0;padding:5px 2px 8px;font-weight:850}
.mmplay .mp-choices button[aria-pressed=true]{background:var(--tone);border:2px solid var(--ink);box-shadow:0 3px 0 var(--ink)}
.mmplay .mp-choices canvas{height:42px;width:60px;max-width:100%;border:0;padding:0;display:block}
.mmplay .mp-stage{position:relative;isolation:isolate;border-radius:30px;width:100%;overflow:hidden;box-shadow:0 6px 0 #18344d17,0 8px 20px #18344d12;background:var(--tone);border:3px solid white}
.mmplay .mp-art{display:block;width:100%;height:clamp(155px,33dvh,300px);margin:0;border:0;touch-action:pan-y;background:transparent}
.mmplay[data-live] .mp-art{height:clamp(280px,calc(100dvh - 218px),600px);touch-action:none}
.mmplay .mp-desc{background:white;padding:13px 8px 14px;line-height:1.45;font-size:14px}
.mmplay .mp-desc strong{display:block;font-size:clamp(22px,6vw,28px);line-height:1.25;letter-spacing:-.6px;font-weight:1000;margin-bottom:4px}
.mmplay .mp-hint{font-size:14px;color:#3f5771;line-height:1.5}
.mmplay .mp-opts{display:grid;gap:12px}
.mmplay .mp-row{display:flex;gap:8px;align-items:center;justify-content:center}
.mmplay .mp-times button{flex:1;font-variant-numeric:tabular-nums}
.mmplay .mp-times [aria-pressed=true]{background:var(--ink);color:white}
.mmplay .mp-action{background:#ffe361;border:2px solid var(--ink);box-shadow:0 4px 0 var(--ink);min-height:52px;font-size:18px;flex:1}
.mmplay .mp-camera{min-height:52px;font-size:14px}
.mmplay .mp-shade{background:#14305577;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto}
.mmplay .mp-panel{border-radius:24px;background:#fff;padding:18px 15px 20px;display:grid;gap:10px;max-width:345px;width:100%;margin:auto;box-shadow:0 5px 0 #0d253591}
.mmplay .mp-panel strong{font-size:24px;line-height:1.3}
.mmplay .mp-panel p{margin:0;font:inherit;font-size:14px}
.mmplay .mp-hud{display:flex;align-items:center;gap:12px;font-weight:900;font-variant-numeric:tabular-nums}
.mmplay .mp-track{background:#cedee7;border-radius:10px;height:10px;flex:1;overflow:hidden}
.mmplay .mp-track i{display:block;width:100%;height:100%;background:#148e7b;border-radius:inherit;transform-origin:left}
.mmplay .mp-footer{font-size:12px;color:#48637e}
@media(max-height:690px){.mmplay .mp-shell{gap:9px;padding-top:7px}.mmplay .mp-art{height:24dvh}.mmplay .mp-choices canvas{height:31px;width:45px}.mmplay .mp-desc{padding:9px 5px}}
@media(max-height:480px) and (orientation:landscape){.mmplay .mp-shell{width:100%;max-width:920px;display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;align-content:center}.mmplay .mp-bar{grid-column:1}.mmplay .mp-stage{grid-column:2;grid-row:1/span 4}.mmplay .mp-art{height:55dvh}.mmplay[data-live] .mp-art{height:92dvh}.mmplay .mp-opts{gap:8px}}
</style>
<div class="mp-shell">
<div class="mp-bar"><button data-do="back" class="mp-round" aria-label="${t('Back','กลับ')}">←</button><span class="mp-title">Move Play</span><span class="mp-best"></span><button class="mp-round" data-do="pause" hidden aria-label="${t('Pause','พักเกม')}">Ⅱ</button></div>
<div class="mp-choices">${games.map((g,i)=>`<button data-do="mode" data-i="${i}" aria-label="${g[0]}" style="--tone:${g[3]}"><canvas aria-hidden="true"></canvas>${g[0].replace(' ','<br>')}</button>`).join('')}</div>
<div class="mp-hud" hidden><span class="mp-count"></span><div class="mp-track"><i></i></div><span class="mp-time"></span></div>
<div class="mp-stage"><canvas class="mp-art" tabindex="0"></canvas><div class="mp-desc" aria-live="polite"></div><div class="mp-shade" hidden><div class="mp-panel" role="dialog" aria-modal="true"></div></div></div>
<div class="mp-opts"><div class="mp-row mp-times">${[24,45,60].map(n=>`<button data-do="time" data-i="${n}">${n} ${t('sec','วิ')}</button>`).join('')}</div>
<div class="mp-row"><button class="mp-action" data-do="start">▶ ${t('Play','เริ่มเล่น')}</button><a class="mp-camera" href="/island/field-motion/index.html?lang=${th?'th':'en'}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/></svg>${t('Camera games','เกมกล้อง')}</a></div>
<a style="width:100%;background:#cbf7dc;padding:11px;border-radius:18px" href="/island/body.html?lang=${th?'th':'en'}">${t("6 full-body games  →","อีก 6 เกมขยับทั้งตัว  →")}</a><div class="mp-footer">${t('Practice mode · Play without a camera.','โหมดฝึกเล่น • เล่นได้โดยไม่เปิดกล้อง')}</div></div>
<div class="mp-hint" hidden></div></div>`;
const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)], doEl=s=>$('[data-do="'+s+'"]');
const cv=$('.mp-art'), c=cv.getContext('2d'), shade=$('.mp-shade'), panel=$('.mp-panel');
let mode=0,duration=24,phase='menu',active=true,raf,last=0,tick=0,round=0,points=0,chain=0,target=200,px=200,lane=1,fruit=[],sparks=[],next=0,glow=4,spin=0,arc=4,cool=0,held=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, PI=Math.PI,tau=2*PI,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let width=400,height=400,ratio=1;
function resize(){
 const rect=cv.getBoundingClientRect();
 width=Math.max(rect.width,1);height=Math.max(rect.height,1);ratio=Math.min(2,window.devicePixelRatio||1);
 cv.width=Math.round(width*ratio);cv.height=Math.round(height*ratio);draw()
}
let k=c;
function paint(f,w=0,l='#21374a'){if(f){k.fillStyle=f;k.fill()}if(w){k.lineWidth=w;k.strokeStyle=l;k.stroke()}}
function oval(x,y,a,b,f,w=0,r=0){k.beginPath();k.ellipse(x,y,a,b,r,0,tau);paint(f,w)}
function box(x,y,w,h,r,f,l=0){k.beginPath();k.roundRect(x,y,w,h,r);paint(f,l)}
function path(d,f,w=0,line){const p=new Path2D(d);if(f){k.fillStyle=f;k.fill(p)}if(w){k.lineWidth=w;k.strokeStyle=line||'#21374a';k.stroke(p)}}
function at(x,y,s,r,fn){k.save();k.translate(x,y);k.scale(s,s);k.rotate(r);fn();k.restore()}
function grad(y,h,a,b){const g=k.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function star(x,y,size,f,stroke=0,rot=0,n=5){
 at(x,y,size,rot,()=>{k.beginPath();for(let i=0;i<n*2;i++){let a=i*PI/n-PI/2,d=i%2?(n===5?.56:.28):1;k.lineTo(d*Math.cos(a),d*Math.sin(a))}k.closePath();paint(f,stroke/size,'#61362a')})
}
function face(y,w=1){
 for(let s of [-1,1]){oval(s*16*w,y+6*w,5*w,3*w,'#ff937d');oval(s*12*w,y,2.6*w,3.5*w,'#253447');oval(s*12*w+.7*w,y-w,.8*w,.8*w,'white')}
 at(0,y,w,0,()=>path('M-4 4Q0 10 4 4',null,2.2))
}
function apple(){
 path('M-1 -15Q-1 -27 -7 -30',null,4);
 path('M-1 -20Q4 -37 19 -30Q14 -16 -1 -20','#71df76',2.3);
 path('M0 -17C-32 -33 -31 13 -13 22Q-8 25 0 22Q8 25 13 22C31 13 32 -33 0 -17',grad(-19,40,'#ff8e66','#f6434d'),2.8);
 oval(-13,-10,3,5,'#fff5d5',0,.7);face(2,.78)
}
function bunny(){
 for(let i of [-1,1]){oval(13*i,-17,8,17,'#fff7e8',2.7,i*.25);oval(13*i,-18,3.5,10,'#f9afba',0,i*.25)}
 oval(0,4,25,21,grad(0,26,'#fffef7','#ffdcbf'),2.8);face(5);
 oval(-16,22,8,5,'#fff9ec',2.2);oval(16,22,8,5,'#fff9ec',2.2)
}
function plane(){
 path('M-19 -4L-62 3Q-69 10 -62 15L-17 19H17L62 15Q69 10 62 3L19 -4','#ff8052',3);
 box(-26,-8,52,40,20,'#ff6949',3);box(-20,0,40,25,12,'#fff2c9',2.7);
 oval(0,13,13,13,'#fdb430',2.6);oval(0,13,5,5,'#774233');
 at(0,-15,.74,0,bunny);path('M-55 7L-38 5M38 5L55 7',null,4,'#fff1a0')
}
function basket(){
 path('M-32 -3Q-26 -39 0 -39Q26 -39 32 -3',null,8,'#573c31');path('M-32 -3Q-26 -39 0 -39Q26 -39 32 -3',null,3,'#ffce6a');
 path('M-52 -8L-42 20Q-41 26 -30 26H30Q41 26 42 20L52 -8',grad(0,25,'#f7a63d','#ec762b'),3);
 box(-56,-15,112,14,6,'#ffda6f',3);face(9,1.16);
 for(let s of [-1,1])path('M'+(s*34)+' 4l'+(-s*4)+' 14',null,4,'#ffd368')
}
function comet(){
 path('M-13 17Q-31 2 -6 -16L28 -30L20 -11L30 -14Q20 9 11 16','#ff882c',3);
 oval(-4,5,18,18,'#ffeb70',2.5);face(4,.71)
}
function gem(){star(0,0,28,'#ffde45',3);face(0,.65)}
const icons=[apple,plane,bunny,comet];
all('.mp-choices canvas').forEach((cc,i)=>{cc.width=180;cc.height=126;k=cc.getContext('2d');k.lineJoin=k.lineCap='round';at(90,70,i===1?1.25:1.8,-.08,icons[i])});k=c;
function cloud(x,y,s,f){
 at(x,y,s,0,()=>{box(-51,-7,102,20,10,f);oval(-20,-6,18,18,f);oval(5,-12,21,21,f);oval(26,-5,14,14,f)})
}
function backdrop(time){
 const colors=[['#65d9ef','#fffbb9'],['#49b5fe','#fffff8'],['#432c80','#a081ee'],['#162350','#4842a4']][mode];
 c.fillStyle=grad(0,400,...colors);c.fillRect(-700,-600,1800,1600);
 if(mode<2){
  oval(322,65,47,47,'#fff6ab77');oval(322,65,35,35,'#ffed97');
  for(let i=0;i<7;i++)cloud(((i*161+time*(i%2?6:12))%580)-80,55+(i*75)%300,.54+(i*7%11)/13,'#ffffffce');
  if(!mode){
   for(let i=-1;i<4;i++){oval(i*174,404,152,122+i*11,'#90d778');oval(i*174+57,447,152,116,'#53bf7c')}
   for(let i=0;i<2;i++)at(i?405:-5,273,.87,0,()=>{
    box(-10,-80,20,134,9,'#bb7847');oval(0,-72,47,70,'#359d64');oval(0,-84,45,64,'#61cd6f');
    for(let a of [-1,1]){oval(a*17,-85+a*19,9,10,'#ed5850');oval(a*17-2,-88+a*19,3,3,'#ffb89e')}
   });
   for(let i=0;i<10;i++)oval(i*51,352+(i*27)%50,7,3,i%2?'#8ee384':'#eafa99');
  }else for(let i=-1;i<7;i++)cloud(i*86,404-i%2*23,1.85,'#fefefe');
 }else{
  for(let i=0;i<58;i++)star((i*173)%409,(i*43)%401,1+(i%4)+Math.sin(i+time)*.7,'#fffbdd99',0,.2,4);
  for(let i=0;i<5;i++){c.beginPath();c.arc(200,200,92+i*48,0,tau);paint(null,1.7,'#d8ccff24')}
 }
}
function label(s,x,y,f='#fff',sz=18){
 c.textAlign='center';c.textBaseline='middle';c.font='900 '+sz+'px system-ui,sans-serif';c.fillStyle=f;c.fillText(s,x,y)
}
function ring(r,a,b,line,w){
 c.beginPath();c.arc(200,200,r,a,b);paint(null,w,line)
}
function pos(i){return [80+(i%3)*120,80+Math.floor(i/3)*120]}
function draw(){
 const menu=phase==='menu',time=reduced?0:tick,s=menu?Math.min(height/285,width/400):Math.min(width/400,height/400);
 c.setTransform(ratio,0,0,ratio,0,0);c.lineJoin=c.lineCap='round';
 c.save();c.scale(width/400,height/400);backdrop(time);c.restore();
 c.translate(width/2,height/2);c.scale(s,s);c.translate(-200,-200);
 if(menu){
  const bounce=Math.sin(time*2)*8;
  for(let i=0;i<12;i++){let a=i*tau/12;star(200+Math.cos(a)*(i%2?140:190),200+Math.sin(a)*(i%2?88:119),i%2?8:16,'#fffee8',0,a+time*.3,4)}
  if(!mode){
   oval(200,314,89,9,'#2546303a');at(200,274,1.54,-.04,basket);
   at(201,159+bounce,2.34,.12,apple);at(91,209-bounce,1.12,-.35,apple);at(310,133-bounce,1.3,.35,apple);
  }else if(mode===1){
   at(200,208+bounce,2,.1+Math.sin(time)*.04,plane);at(89,130-bounce,1.24,-.2,gem);at(307,276-bounce,.93,.25,gem)
  }else if(mode===2){
   box(99,117,202,193,48,'#6d4ca0',5);box(99,100,202,192,48,'#ffe488',5);at(200,207+bounce,2.99,-.05,bunny)
  }else{
   ring(107,0,tau,'#b7a2ff',17);ring(107,3.2,4.7,'#8bffe3',23);at(200,198+bounce,2.96,.15,comet);at(304,227,1.04,.3,gem)
  }
 }else if(mode<2){
  if(mode===1){
   c.setLineDash([10,12]);c.lineDashOffset=-(round*140)%22;
   path('M133 0V400M267 0V400',null,4,'#ffffffcf');c.setLineDash([]);
   for(let i=0;i<3;i++)box(13+i*133,330,108,48,21,i===lane?'#ffffffa8':'#ffffff54')
  }
  for(const a of fruit)at(a.x,a.y,1+Math.sin(a.y/48)*.06,Math.sin(a.y/28)*.16,mode?gem:apple);
  oval(px,380,48,7,'#21466436');at(px,344,.98,clamp((target-px)*.002,-.22,.22),mode?plane:basket)
 }else if(mode===2){
  for(let i=0;i<9;i++){
   const [x,y]=pos(i),lit=glow===i;
   box(x-53,y-46,106,103,25,'#382571',3);box(x-53,y-53,106,103,25,lit?'#ffdf69':'#7451b6',3);
   if(lit)at(x,y,1.37,Math.sin(time*4)*.07,bunny);
   else label(i+1,x,y,'#e1d6ff',24)
  }
 }else{
  ring(139,0,tau,'#271d69',41);ring(139,0,tau,'#7769c6',31);ring(139,arc-.62,arc+.62,'#67f8cd',33);
  for(let i=0;i<36;i++)oval(200+139*Math.cos(i*tau/36),200+139*Math.sin(i*tau/36),2,2,'#fff9df');
  label(points,200,193,'white',54);
  label(t('CATCH','จับดาว'),200,241,'#bff5ff',18);
  at(200+139*Math.cos(spin),200+139*Math.sin(spin),1,spin-.8,comet)
 }
 for(const p of sparks){
  c.save();c.globalAlpha=clamp(p.life*2,0,1);
  if(p.txt){box(p.x-32,p.y-16,64,32,15,'#173552');label(p.txt,p.x,p.y,'#fff489',17)}
  else star(p.x,p.y,9,p.f,0,p.life*6,4);c.restore()
 }
}
function hit(x,y,ok=true){
 chain=ok?chain+1:0;
 if(ok){
  points+=1;
  if(!reduced)for(let i=0;i<8;i++)sparks.push({x,y,vx:Math.cos(i*PI/4)*115,vy:Math.sin(i*PI/4)*115,life:.42,f:i%2?'#fff18c':'#fff'})
 }
 sparks.push({x:clamp(x,37,363),y:Math.max(y-20,62),vx:0,vy:-60,life:.64,txt:ok?(chain>=3?'×'+chain:'+1'):t('Miss','พลาด')})
}
function nextTile(){glow=(glow+1+Math.floor(Math.random()*8))%9;next=round+1.75-Math.min(.65,points*.035)}
function act(x,y){
 if(phase!=='live')return;
 if(mode===0)target=clamp(x,52,348);
 if(mode===1){lane=clamp(Math.floor(x/133.34),0,2);target=200+(lane-1)*133}
 if(mode===2&&cool<=0&&x>=20&&x<380&&y>=20&&y<380){
  const i=Math.floor((x-20)/120)+3*Math.floor((y-20)/120);
  hit(...pos(i),i===glow);if(i===glow)nextTile();cool=.11
 }
 if(mode===3&&cool<=0){
  const ok=Math.cos(spin-arc)>=Math.cos(.68);
  hit(200,168,ok);cool=.28;
  if(ok)arc=(spin+1.6+Math.random()*2.8)%tau;
 }
}
function update(d){
 round+=d;cool-=d;
 if(mode<2){
  if(mode===0&&held)target=clamp(target+held*550*d,52,348);
  px+=(target-px)*(1-Math.exp(-d*23));
  if(round>=next){
   const x=mode===1?67+133*Math.floor(Math.random()*3):45+Math.random()*310;
   fruit.push({x,y:-22});next=round+1.18-.45*round/duration
  }
  for(let i=fruit.length-1;i>=0;i--){
   const a=fruit[i];a.y+=d*(164+round/duration*102);
   if(a.y>=315&&Math.abs(a.x-px)<(mode?59:69)){
    hit(a.x,a.y);fruit.splice(i,1)
   }else if(a.y>374){chain=0;fruit.splice(i,1)}
  }
 }else if(mode===2&&round>=next){chain=0;nextTile()}
 else if(mode===3)spin=(spin+d*(1.98+Math.min(1.4,points*.12)))%tau;
 for(let p of sparks){p.x+=p.vx*d;p.y+=p.vy*d;p.life-=d}
 sparks=sparks.filter(p=>p.life>0);hud();
 if(round>=duration)finish()
}
const counter=$('.mp-count'),timer=$('.mp-time'),track=$('.mp-track i');
function hud(){
 let score=t('Score ','คะแนน ')+points,clock=Math.max(0,Math.ceil(duration-round))+'s';
 if(counter.textContent!==score)counter.textContent=score;
 if(timer.textContent!==clock)timer.textContent=clock;
 track.style.transform='scaleX('+Math.max(0,1-round/duration)+')'
}
function frame(now){
 if(!active)return;
 const dt=last?Math.min(.1,(now-last)/1000):0;
 last=now;tick+=dt;
 if(phase==='live'){update(dt);draw()}else if(phase==='menu'&&!reduced)draw();
 raf=requestAnimationFrame(frame)
}
function best(value=0){
 const key='mm.arcade.best.v1.'+mode+'.'+duration;
 try{
  const old=Number(localStorage.getItem(key))||0;
  if(value>old)localStorage.setItem(key,String(value));
  return Math.max(old,value)
 }catch{return value}
}
function layout(menu){
 root.toggleAttribute('data-live',!menu);
 for(const e of ['.mp-best','.mp-choices','.mp-desc','.mp-opts'])$(e).hidden=!menu;
 $('.mp-hud').hidden=$('.mp-hint').hidden=doEl('pause').hidden=menu;
 $('.mp-title').textContent=menu?'Move Play':games[mode][0];shade.hidden=true;
 $('.mp-hint').textContent=games[mode][2];
 cv.setAttribute('aria-label',games[mode].slice(0,3).join(' · '));
 root.style.setProperty('--tone',games[mode][3]);
 doEl('pause').disabled=false;cv.tabIndex=menu?-1:0;resize()
}
function choose(){
 phase='menu';sparks=[];layout(true);
 $('.mp-desc').innerHTML='<strong>'+games[mode][0]+'</strong>'+games[mode][1]+'<br>'+t('Score and finish · ','ทำคะแนนแล้วเล่นให้จบ · ')+(offer?.()||'');
 $('.mp-best').textContent=t('Best ','สูงสุด ')+best();
 for(const b of all('[data-i]'))b.setAttribute('aria-pressed',String(Number(b.dataset.i)===(b.dataset.do==='mode'?mode:duration)))
}
function start(){
 begin?.();
 phase='live';round=points=chain=spin=cool=held=last=0;fruit=[];sparks=[];glow=4;next=mode===2?1.9:0;target=px=200;lane=1;arc=2.7;
 layout(false);hud();root.scrollTop=0;cv.focus({preventScroll:true})
}
function overlay(title,body,action,button){
 panel.innerHTML='<strong id="mp-overlay-title">'+title+'</strong><p>'+body+'</p><button class="mp-action" data-do="'+action+'">'+button+'</button><button data-do="menu">'+t('Choose game','เลือกเกม')+'</button>';
 panel.setAttribute('aria-labelledby','mp-overlay-title');
 shade.hidden=false;doEl('pause').disabled=true;doEl(action).focus({preventScroll:true})
}
function finish(){
 phase='finished';
 const record=best(points);
 const bonus=points?reward?.():t('Score a point to earn practice coins.','ทำคะแนนเพื่อรับเหรียญฝึกซ้อม');
 overlay(t('Score ','คะแนน ')+points,t('Best ','สูงสุด ')+record+'<br>'+bonus,'startAgain',t('Play again','เล่นอีกครั้ง'))
}
function pause(){
 if(phase!=='live')return;phase='paused';held=0;
 overlay(t('Paused','พักเกม'),games[mode][1]+'<br>'+games[mode][2],'resume',t('Resume','เล่นต่อ'))
}
function resume(){phase='live';last=0;shade.hidden=true;doEl('pause').disabled=false;cv.focus({preventScroll:true})}
function back(){
 if(phase==='menu'){destroy();exit()}
 else if(phase==='live')pause();
 else{choose();doEl('start').focus({preventScroll:true})}
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||!active)return;
 switch(b.dataset.do){
  case 'mode':mode=Number(b.dataset.i);choose();break;
  case 'time':duration=Number(b.dataset.i);choose();break;
  case 'back':back();break;
  case 'menu':choose();doEl('start').focus({preventScroll:true});break;
  case 'start':case 'startAgain':start();break;
  case 'pause':pause();break;
  case 'resume':resume();break
 }
});
function pointer(e){
 const r=cv.getBoundingClientRect(),s=Math.min(r.width,r.height)/400;
 act(200+(e.clientX-r.left-r.width/2)/s,200+(e.clientY-r.top-r.height/2)/s)
}
cv.addEventListener('pointerdown',e=>{if(phase==='live'){cv.setPointerCapture(e.pointerId);pointer(e)}});
cv.addEventListener('pointermove',e=>{if(mode<2&&cv.hasPointerCapture(e.pointerId))pointer(e)});
function key(e){
 if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!e.repeat)back();return}
 if(!shade.hidden&&e.key==='Tab'){
  e.preventDefault();const buttons=panel.querySelectorAll('button');buttons[document.activeElement===buttons[0]?1:0].focus();return
 }
 if(phase!=='live')return;
 if(e.key==='p'||e.key==='P'){pause();return}
 if(e.key===' '&&e.target.closest('button'))return;
 if(!['ArrowLeft','ArrowRight',' '].includes(e.key)&&!/^[1-9]$/.test(e.key))return;
 e.preventDefault();if(e.repeat)return;
 const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
 if(mode===0&&dir){held=dir;act(target+dir*45,0)}
 if(mode===1&&dir)act(target+dir*133,0);
 if(mode===2&&/^[1-9]$/.test(e.key))act(...pos(Number(e.key)-1));
 if(mode===3&&e.key===' ')act(0,0)
}
function up(e){if(['ArrowLeft','ArrowRight'].includes(e.key))held=0}
function hidden(){if(document.hidden)pause()}
const observer=new ResizeObserver(resize);observer.observe(cv);
const mo=new MutationObserver(()=>{if(!root.isConnected)destroy()});mo.observe(document.body,{subtree:true,childList:true});
function destroy(){
 if(!active)return;active=false;cancelAnimationFrame(raf);observer.disconnect();mo.disconnect();
 document.removeEventListener('keydown',key,true);document.removeEventListener('keyup',up);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',pause);root.remove()
}
document.addEventListener('keydown',key,true);document.addEventListener('keyup',up);document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',pause);
choose();raf=requestAnimationFrame(frame);
return destroy
};
})();
