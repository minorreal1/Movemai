import {createSession} from './session.mjs';
import {loadModel} from './model.mjs';
const $=id=>document.getElementById(id),video=$('video'),stage=$('stage'),canvas=$('overlay'),c=canvas.getContext('2d');
const icon=(paths)=>'<svg viewBox="0 0 180 104" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#173a37" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
const dot='<circle cx="91" cy="51" r="37" fill="#f7bf62"/><circle cx="91" cy="51" r="24" fill="#fff3ce"/><circle cx="91" cy="51" r="10" fill="#ef8266"/><path d="M35 84l39-25" stroke="#f9e9b8" stroke-width="7"/>';
const swipe='<rect x="18" y="34" width="49" height="38" rx="15" fill="#a7ddc5"/><circle cx="141" cy="53" r="23" fill="#f5ca62"/><path d="M75 53h29m-10-10 10 10-10 10" stroke="#fff4ce" stroke-width="6"/>';
const side='<rect x="19" y="14" width="52" height="77" rx="5" fill="#c4d5ef"/><rect x="109" y="14" width="52" height="77" rx="5" fill="#f1ad93"/><path d="M90 17v70" stroke="#fff3ce" stroke-dasharray="5 7"/><circle cx="90" cy="31" r="11" fill="#efc974"/><path d="M90 44v35m-14-22 14-12 16 12" stroke="#fff3ce" stroke-width="8"/>';
const pose='<circle cx="90" cy="17" r="11" fill="#ffcd6a"/><rect x="75" y="35" width="30" height="50" rx="10" fill="#f1ad93"/><path d="M74 38l-15 30-16-10m63-20 15 30 16-10" stroke="#f6ecd2" stroke-width="9"/>';
const bloom='<path d="M51 16l22 22-22 22-22-22z" fill="#8bd3ad"/><circle cx="124" cy="38" r="22" fill="#f6bf62"/><rect x="29" y="70" width="44" height="25" rx="3" fill="#a8c4f0"/><path d="M124 63l23 32h-46z" fill="#f1abd0"/>';
const info={
 tap:{n:'01',name:'Target Tap',short:'แตะเป้า',desc:'ขยับปลายนิ้วชี้เข้าวงกลม ค้างสั้น ๆ แล้วออกจากวงก่อนหาเป้าถัดไป',guide:'วงกลม = เป้าหมาย • จุดเล็ก = ปลายนิ้ว',model:'HAND',tone:'#ffd077',image:dot},
 rhythm:{n:'02',name:'Rhythm Reach',short:'เอื้อมตามจังหวะ',desc:'เลื่อนปลายนิ้วจากวงต้นทางไปวงปลายทางตามจังหวะสลับซ้าย–ขวา',guide:'เริ่มจากวงเล็ก แล้วเอื้อมไปวงสีเหลือง',model:'HAND',tone:'#9fd6bd',image:swipe},
 side:{n:'03',name:'Side Step',short:'ขยับซ้ายขวา',desc:'ให้กล้องเห็นไหล่และสะโพก กลับตรงกลาง แล้วเลื่อนตัวเล็กน้อยไปด้านที่บอก',guide:'เริ่มตรงกลาง • เคลื่อนไปฝั่งสีส้มเมื่อมีสัญญาณ',model:'POSE',tone:'#abc9e9',image:side},
 mirror:{n:'04',name:'Mirror Pose',short:'เลียนแบบท่า',desc:'เริ่มแขนผ่อนคลาย จากนั้นเลียนท่ามือที่ต่ำกว่าไหล่ ค้าง และกลับท่าพัก',guide:'มองตัวอย่างท่าบนจอ • ข้ามท่าที่ไม่สบายได้',model:'POSE',tone:'#f3a88e',image:pose},
 bloom:{n:'05',name:'Sequence Bloom',short:'จำแล้วเอื้อม',desc:'จำลำดับรูปทรงสองรูป แล้วขยับนิ้วเข้ารูปตามลำดับ',guide:'จำรูปที่สว่างทีละรูป ก่อนแตะด้วยมือ',model:'HAND',tone:'#d9b8e7',image:bloom}
};
let chosen='tap',phase='idle',lastView=null,consent=$('consent'),seated=$('seated');
const statusText={idle:'กล้องยังปิดอยู่ • เลือกเกมและอ่านวิธีเล่นก่อนเริ่ม',preparing:'ตรวจสอบไฟล์โมเดลในเครื่องและเตรียมการประมวลผล', 'requesting-camera':'รอการอนุญาตเปิดกล้อง',playing:'กำลังเล่น',paused:'หยุดรอบและปิดกล้องแล้ว',finished:'จบรอบแล้ว • ปิดกล้องแล้ว',closed:'ปิดกล้องแล้ว',denied:'ไม่ได้รับอนุญาตเปิดกล้อง', 'no-camera':'ไม่พบกล้อง', 'camera-ended':'กล้องหยุดทำงานแล้ว',unsupported:'ต้องเปิดผ่าน HTTPS หรือ localhost ในเบราว์เซอร์ที่รองรับ',timeout:'การเตรียมเกมใช้เวลานานเกินไป ปิดกล้องแล้ว',error:'เริ่มเกมหรืออ่านภาพไม่สำเร็จ ปิดกล้องแล้ว'};
const gameStatus={
 waiting:'รอสัญญาณ',ready:'พร้อมขยับ',playing:'ขยับอย่างสบาย ๆ', 'tracking-lost':'ตรวจท่าไม่ชัด • คะแนนไม่เพิ่ม', calibrate:'อยู่กลางจอและนิ่งสั้น ๆ', 'center-yourself':'จัดตัวให้อยู่กลางภาพ', center:'กลับตรงกลาง', rest:'พักสั้น ๆ', recenter:'กลับมาจุดเริ่ม', neutral:'ผ่อนแขนกลับท่าพัก', swiping:'เอื้อมตามแนว', retry:'ลองเป้าถัดไป', shift:'ขยับไปด้านที่กำหนด', holding:'ค้างท่าสั้น ๆ', hit:'สำเร็จหนึ่งครั้ง', skipped:'ข้ามท่าแล้ว', show:'ดูและจำรูป', dwelling:'ค้างในรูปสั้น ๆ', matched:'ถูกต้อง', 'try-again':'ลองลำดับใหม่', complete:'จำลำดับสำเร็จ', 'time-ended':'หมดเวลา'
};
const busy=()=>['preparing','requesting-camera','playing'].includes(phase);
function controls(){
 $('start').disabled=!consent.checked||busy();$('stop').disabled=!busy();$('skip').hidden=!(chosen==='mirror'&&phase==='playing');seated.disabled=busy();$('quickStop').hidden=phase!=='playing';
}
function setStatus(text){if($('status').textContent!==text)$('status').textContent=text}
function onState(s){
 const prev=phase;phase=s.phase;lastView=s;stage.dataset.playing=String(phase==='playing');
 $('sensor').textContent=phase==='playing'?'CAMERA ON':phase==='requesting-camera'?'CAMERA REQUEST':phase==='preparing'?'LOCAL MODEL':'CAMERA OFF';$('sensor').classList.toggle('live',phase==='playing');
 if(!busy()&&['preparing','requesting-camera','playing'].includes(prev))consent.checked=false;
 $('score').textContent=phase==='playing'||phase==='finished'?String(s.score):'—';$('score').setAttribute('aria-label','คะแนนรอบนี้');
 $('time').textContent=phase==='playing'?Math.ceil(s.remaining/1000)+'s':phase==='finished'?'0s':'30s';
 setStatus(phase==='playing'?(gameStatus[s.status]||statusText.playing):statusText[phase]||statusText.error);
 controls();draw();
}
const session=createSession({video,media:navigator.mediaDevices,secure:isSecureContext,loadModel,clock:()=>performance.now(),raf:requestAnimationFrame,caf:cancelAnimationFrame,setTimer:setTimeout,clearTimer:clearTimeout,onState,isVisible:()=>!document.hidden});
function show(id){
 chosen=id;consent.checked=false;session.select(id);const i=info[id];
 $('number').textContent='STATION '+i.n;$('name').textContent=i.name;$('type').textContent=i.model;$('desc').textContent=i.desc;$('guide').innerHTML=icon(i.image);$('instruction').textContent=i.guide;
 for(const b of $('chooser').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.game===id));
 controls();draw();
}
$('chooser').innerHTML=Object.entries(info).map(([key,i])=>'<button class="game" style="--color:'+i.tone+'" data-game="'+key+'" aria-pressed="false"><span class="glyph">'+icon(i.image)+'</span><span><span class="s">'+i.name+'</span><small>'+i.short+'</small></span><span class="num">'+i.n+'</span></button>').join('');
for(const b of $('chooser').querySelectorAll('button'))b.onclick=()=>{show(b.dataset.game);if(matchMedia('(max-width:760px)').matches)document.querySelector('.console').scrollIntoView({block:'start'});};;
consent.onchange=()=>{if(!consent.checked&&busy())session.stop();controls()};
$('start').onclick=()=>{if(consent.checked&&!busy())session.start({consented:true,seated:seated.checked})};$('stop').onclick=()=>session.stop();$('quickStop').onclick=()=>session.stop();$('skip').onclick=()=>session.skip();
document.addEventListener('visibilitychange',()=>{if(document.hidden){consent.checked=false;if(busy())session.stop();controls()}});window.addEventListener('pagehide',()=>{consent.checked=false;session.destroy()});window.addEventListener('beforeunload',()=>session.destroy());
function draw(){
 const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(w<=0||h<=0)return;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);if(phase!=='playing'||!video.videoWidth||!video.videoHeight||!lastView)return;
 const fit=Math.min(w/video.videoWidth,h/video.videoHeight),vw=video.videoWidth*fit,vh=video.videoHeight*fit,ox=(w-vw)/2,oy=(h-vh)/2,m=Math.min(vw,vh),map=p=>[ox+p.x*vw,oy+p.y*vh];
 function round(p,r,fill='#ffcd65',stroke='#173a37'){const [x,y]=map(p);c.beginPath();c.arc(x,y,r*m,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=3;c.stroke()}
 function line(p,q,col='#fff5cc'){const [a,b]=map(p),[d,e]=map(q);c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=col;c.lineWidth=4;c.stroke()}
 function label(p,s){const[x,y]=map(p);c.font='bold '+Math.max(12,m*.045)+'px Arial';c.textAlign='center';c.fillStyle='#173a37';c.strokeStyle='#fff4dd';c.lineWidth=5;c.strokeText(s,x,y);c.fillText(s,x,y)}
 function shape(p,active){const[x,y]=map(p),r=m*.075;c.beginPath();if(p.shape==='circle')c.arc(x,y,r,0,Math.PI*2);else if(p.shape==='square')c.rect(x-r*.8,y-r*.8,r*1.6,r*1.6);else{let n=p.shape==='triangle'?3:4;for(let j=0;j<n;j++){let a=-Math.PI/2+j*2*Math.PI/n,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;j?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath()}c.fillStyle=active?'#ffe66d':p.color;c.fill();c.lineWidth=active?6:3;c.strokeStyle='#fff4db';c.stroke()}
 const s=lastView;let text='';
 if(chosen==='tap'&&s.target){round(s.target,.11,'#ffdf6b30','#f9e9a7');round(s.target,.075,'#ffdc67a8','#173a37');text='ค้างในวง แล้วออกก่อนหาเป้าต่อไป'}
 if(chosen==='rhythm'){if(s.beat){line(s.beat.from,s.beat.to);round(s.beat.from,s.beat.radius,'#a9dec5','#173a37');round(s.beat.to,s.beat.radius,'#ffcf67','#173a37');label(s.beat.from,'1');label(s.beat.to,'2');text='เอื้อม 1 ไป 2 อย่างสบาย'}else text='พัก รอจังหวะถัดไป'}
 if(chosen==='side'){if(s.side){let x=s.side.center+s.side.sign*s.side.threshold;line({x:s.side.center,y:.2},{x:s.side.center,y:.8},'#fff2cc');round({x,y:.5},.055,'#f7a66a','#173a37');text=s.side.sign<0?'ขยับไปซ้ายของภาพ แล้วกลับกลาง':'ขยับไปขวาของภาพ แล้วกลับกลาง';if(s.cursor){let px=seated.checked?.75*s.cursor.sx+.25*s.cursor.hx:(s.cursor.sx+s.cursor.hx)/2;round({x:px,y:.55},.016,'#ffffff','#173a37')}}else text='อยู่กลางจอ ให้เห็นไหล่และสะโพก'}
 if(chosen==='mirror'){const p=s.pose?.pattern;const x=.5;let wrists=p==='chest'?[.46,.54]:p==='one-out'?[.31,.54]:p==='both-out'?[.31,.69]:[.42,.58];const y=p ? .53 : .72;const a={x:.42,y:.42},b={x:.58,y:.42};line(a,{x:Math.min(a.x,wrists[0]),y:.59});line({x:Math.min(a.x,wrists[0]),y:.59},{x:wrists[0],y});line(b,{x:Math.max(b.x,wrists[1]),y:.59});line({x:Math.max(b.x,wrists[1]),y:.59},{x:wrists[1],y});round({x,y:.31},.035,'#ffcf67','#173a37');round({x:wrists[0],y},.022);round({x:wrists[1],y},.022);text=p==='chest'?'มือทั้งสองบริเวณอก':p==='one-out'?'มือซ้ายของภาพออกเล็กน้อย อีกมือบริเวณอก':p==='both-out'?'มือทั้งสองออกด้านข้างเล็กน้อย':'ผ่อนแขนให้สบาย';if(s.status==='neutral'||s.status==='calibrate')text='กลับท่าพัก แขนผ่อนคลาย'}
 if(chosen==='bloom'){for(const p of s.targets||[])shape(p,s.flash?.id===p.id);if(s.bloomPhase==='show')text='จำรูปที่สว่าง ยังไม่ต้องแตะ';else text='ทำตามลำดับ: '+Math.min((s.step??0)+1,s.total??2)+' / '+(s.total??2)}
 if((chosen==='tap'||chosen==='rhythm'||chosen==='bloom')&&s.cursor&&Number.isFinite(s.cursor.x))round(s.cursor,.018,'#fff','#173a37');
 $('cue').textContent=text;
}
new ResizeObserver(draw).observe(stage);show('tap');
