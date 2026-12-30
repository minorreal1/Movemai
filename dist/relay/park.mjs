import {points,edges,stops,direction,session} from './park-game.mjs'
const $=id=>document.getElementById(id),en=new URLSearchParams(location.search).get('lang')==='en',t=(a,b)=>en?b:a
document.documentElement.lang=en?'en':'th'
$('back').href='/?lang='+document.documentElement.lang
$('lead').textContent=t('สวนสมมติ · ไม่ใช้ GPS · ไม่ใช่แผนที่นำทาง','Fictional park · No GPS or real directions')
$('fine').textContent=t('เกมบนจอเท่านั้น ไม่ต้องเดินจริง ไม่มีรางวัล','Play on screen only. No real walk or rewards.')
function shape(parent,tag,attrs){
 const element=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [key,val] of Object.entries(attrs))element.setAttribute(key,val)
 $(parent).append(element)
}
for(const [x,y] of [[9,35],[29,30],[69,107],[152,110],[7,109],[35,110],[91,24],[158,71]])shape('grove','use',{href:'#tree',x,y})
for(const id of ['road','path'])$(id).setAttribute('d',edges.map(([a,b])=>'M'+points[a]+'L'+points[b]).join(' '))
for(const i of stops){
 const [cx,cy]=points[i]
 shape('stops','circle',{cx,cy,r:5,fill:'#ffc53d',stroke:'#7e3234','stroke-width':2})
}
const game=session(),dirs=[['←','ซ้าย','Left'],['↑','ขึ้น','Up'],['↓','ลง','Down'],['→','ขวา','Right']]
const names=[t('ริมบึง','Pond'),t('เนินลม','Breeze Hill'),t('ประตูตะวัน','Sun Gate'),t('ลานกลาง','Plaza'),t('สวนส้ม','Orange Grove')]
const place=i=>names[stops.indexOf(i)]
const move=(id,[x,y])=>$(id).style.transform='translate('+x+'px,'+y+'px)'
const note=$('note'),keys=$('keys')
function button(text,label,handler){
 const b=document.createElement('button')
 b.textContent=text;b.ariaLabel=label;b.onclick=handler;keys.append(b)
}
function show(focus=false){
 const {status,path}=game.read()
 const first=status==='idle',playing=status==='playing'
 move('token',points[path[0]])
 $('flag').style.display=playing?'':'none'
 $('dash').setAttribute('d',playing?'M'+path.map(i=>points[i]).join(' L'):'')
 if(!playing){
  note.textContent=first?t('เริ่มที่ทางเข้า แล้วไปธงที่ใกล้ที่สุด','Start at the gate and find the nearest flag.'):t('ถึงแล้วในเกม · ','Demo arrival · ')+place(path[0])
  keys.replaceChildren()
  const label=first?t('เริ่ม','Start'):t('สุ่มจุดถัดไป','Random next stop')
  button(label,label,()=>{if(game.start()){keys.replaceChildren();show(true)}})
  if(focus)keys.firstChild.focus({preventScroll:true})
  return
 }
 const goal=path.at(-1)
 move('flag',points[goal])
 const answer=direction(path[0],path[1])
 note.textContent=place(goal)+' · '+t('เหลือ ','Steps left: ')+(path.length-1)+t(' ก้าว','')+' · '+dirs[answer][en?2:1]+' '+dirs[answer][0]
 if(!keys.childElementCount)dirs.forEach(([icon,th,eng],i)=>button(icon,t(th,eng),()=>{
   if(game.step(i))show(game.read().status==='arrived')
   else{show();note.textContent=t('ลองใหม่ · ','Retry · ')+note.textContent}
 }))
 if(focus)keys.children[answer].focus({preventScroll:true})
}
show()
