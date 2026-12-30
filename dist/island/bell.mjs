// 480 × 236 stage. Draw the school once. Only moving sprites get repainted.
const screen=document.getElementById('fieldStage')
const plate=document.createElement('canvas')
plate.width=screen.width=480
plate.height=screen.height=236
let ctx=plate.getContext('2d'),seed=7
const pick=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n)
const ink='#211b42',deep='#171731',cream='#fff8ce',gold='#ffce57',red='#ec5146'
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function rule(x,y,a,b,c,w=1){
 const n=Math.max(1,Math.abs(x-a),Math.abs(y-b))
 for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,w,w,c)
}
function oval(x,y,w,h,c){
 for(let j=-h;j<=h;j++){const dx=Math.round(w*Math.sqrt(1-(j/h)**2));rect(x-dx,y+j,2*dx+1,1,c)}
}
function clouds(x,y,w,hi,mid,lo){
 for(let i=0;i<14;i++){
  const size=4+pick(10),a=x+pick(w)
  oval(a,y-1,size+6,size,hi)
  oval(a-3,y,size+6,size-2,mid)
 }
 rect(x-17,y-1,w+36,6,mid);rect(x-21,y+4,w+31,3,lo)
 for(let j=0;j<6;j++)rect(x-22+pick(w),y+pick(10),10+pick(w/2),1,lo)
}
function banyan(x,y,h,bright){
 const a=bright?['#352543','#9d4246','#ed7e34','#ffc85c']:['#1e2544','#31395a','#386060','#68965c']
 for(const d of [-1,1]){
  rule(x,y,x+d*3,y-h*.8,ink,5)
  rule(x,y-h*.4,x+d*18,y-h*.8,ink,3)
 }
 for(let j=0;j<20;j++){
  const b=x+pick(h)-h/2,t=y-h*.9+pick(20)+Math.abs(b-x)*.24
  const r=6+pick(12)
  oval(b,t,r,10,a[0]);oval(b+3,t-4,r,9,a[1]);oval(b+6,t-8,r-1,6,a[2])
  for(let k=0;k<15;k++)rect(b+pick(r*2)-r+8,t-8-pick(7),1+pick(4),1+pick(3),a[3])
 }
}
function school(x,y,n){
 rect(x,y-48,20*n,54,'#5a3f57')
 for(let j=0;j<3;j++){
  const t=y-45+17*j
  for(let i=0;i<n;i++){
   const a=x+20*i
   rect(a,t,17,12,'#433853');rect(a+1,t+1,14,10,'#302f4d')
   if(pick(3)){rect(a+1,t+2,14,6,'#ff9861');rect(a+1,t+2,14,2,'#ffe591')}
   for(let u=0;u<3;u++)rect(a+u*5,t,1,11,'#644357')
   rect(a+16,t-1,4,14,'#e98c70');rect(a+19,t-1,1,14,'#ffc882')
  }
  rect(x-2,t+10,20*n+5,4,'#cc6565');rect(x-2,t+9,20*n+5,1,'#ffcf87')
 }
 for(let i=0;i<12;i++)rect(x+12-i*2,y-61+i,20*n-23+i*4,1,i%3?'#a13d53':'#d9584c')
 rect(x+11,y-62,n*20-21,1,gold);rect(x-10,y-49,20*n+21,3,ink)
}
function court(x,y){
 rect(x-1,y,4,37,ink);rect(x-17,y-12,36,22,ink);rect(x-15,y-10,32,18,'#f1b37f')
 rect(x-13,y-8,28,14,'#704b66');rect(x-8,y-3,16,10,cream);rect(x-6,y-1,12,8,'#9d5263')
 for(let i=-3;i<=3;i++)rule(x+i*2,y+5,x+i,y+12,cream,1)
 rect(x-9,y+3,18,2,red);rect(x-9,y+3,18,1,gold)
}
function paint(day){
 seed=314;ctx=plate.getContext('2d')
 const sky=ctx.createLinearGradient(0,0,0,154)
 ;(day?['#417fc3','#72d7dc','#ffe8a0']:['#43336e','#ef7368','#ffd684']).forEach((c,i)=>sky.addColorStop(i/2,c))
 rect(0,0,480,236,sky)
 oval(303,85,39,39,day?'#ffffda':'#ffcb7d');oval(303,85,35,35,cream)
 for(let i=0;i<56;i++)rect(pick(480),25+pick(80),4+pick(46),1,'#fffda837')
 for(const [x,y,w] of [[27,81,89],[192,69,45],[343,34,119],[416,67,97],[284,102,74]])
  clouds(x,y,w,day?'#ffffed':'#ffe18e',day?'#e3f8e6':'#ffa270',day?'#c2eadf':'#fa7c63')
 for(let j=0;j<2;j++)for(let x=0;x<480;){
  const w=6+pick(13),y=108+12*j-pick(25),c=j?'#805570':'#b56c80'
  rect(x,y,w,149-y,c);rect(x+2,y-4,w-5,6,c)
  for(let y1=y+3;y1<129;y1+=4)for(let a=x+2;a<x+w-1;a+=4)if(pick(3))rect(a,y1,2,2,pick(2)?'#ffad7e':'#ec8778')
  x+=w+pick(3)
 }
 school(335,146,8);school(-12,151,8)
 for(let j=0;j<31;j++)oval(j*17,142,16,10+pick(10),'#493852')
 for(const [x,h] of [[155,42],[214,19],[271,21],[330,37],[447,52],[479,69],[26,60]])banyan(x,150,h,x%2)
 rect(371,59,2,91,'#594358');rect(371,58,1,92,cream)
 for(const [i,c] of [red,cream,'#39356d','#39356d',cream,red].entries())for(let j=0;j<26;j++)rect(373+j,60+2*i+2*Math.sin(j/6),1,2,c)
 rect(0,149,480,32,'#b47070')
 for(let i=0;i<440;i++)rect(pick(480),151+pick(30),2+pick(13),1,pick(2)?'#ffbf7d66':'#78385355')
 for(let x=0;x<480;x+=15)rect(x,135,2,20,ink)
 for(let y of [136,148,152])rect(0,y,480,1,ink)
 court(235,124);court(427,130)
 for(let i=0;i<21;i++){
  rect(314+pick(52),158+pick(21),pick(17)+2,1,'#ffda8c')
 }
 rect(0,181,480,55,'#a33e50')
 for(let i=0;i<750;i++)rect(pick(480),182+pick(52),2+pick(10),1,pick(2)?'#ff986524':'#3a1b5029')
 for(let y of [181,187,197,211,232])rect(0,y,480,y===232?2:1,'#ffbd85')
 for(let i=0;i<7;i++)rule(197+i*58,182,151+i*99,235,'#ffbb78',2)
 for(const x of [24,156,451]){
  rect(x,56,3,127,ink)
  for(let i=-2;i<3;i++){rect(x+i*5-1,55,5,8,ink);rect(x+i*5,56,3,5,cream)}
 }
 for(let i=0;i<2;i++)for(let j=0;j<250;j++)rect(227+j,33+i*4+Math.sin(j/250*Math.PI)*22,1,1,ink)
 for(let j=0;j<4;j++){oval(399+j*5,54+(j%2)*2,2,2,ink);rect(399+j*5,55,1,3,ink)}
 // Shade only the text side of the stage.
 const shade=ctx.createLinearGradient(0,0,310,0)
 shade.addColorStop(0,'#12162df0');shade.addColorStop(.53,'#151733b3');shade.addColorStop(1,'#34133900')
 rect(0,0,480,236,shade)
}
const face=[
'     0000000','   0022222220','  022211111120',' 02111111111120',
' 01111111111110',' 011100000000000',' 01000ffwff00',' 010ffff0ff00',
'  00efff0fff0','   0effffrrf0','    00ffff00','     0rrr0']
const palette={0:deep,1:'#333260',2:'#615187',e:'#cd6b4f',f:'#ffb779',w:cream,r:red,a:'#ffcc42',s:'#2a95a4'}
function stamp(rows,x,y,k){
 rows.forEach((row,j)=>[...row].forEach((p,i)=>{if(p!==' ')rect(x+i*k,y+j*k,k,k,palette[p])}))
}
function athlete(x,y,f){
 const swing=Math.sin(f),lift=Math.abs(Math.cos(f))
 oval(x,y,23,3,'#55143892')
 y-=Math.round(lift*4)
 function limb(u,v,a,b,d,e,c,k){
  for(const [w,hue] of [[k+3,deep],[k,c]]){
   rule(u-w/2,v-w/2,a-w/2,b-w/2,hue,w);rule(a-w/2,b-w/2,d-w/2,e-w/2,hue,w)
  }
 }
 for(const side of [-1,1]){
  const s=swing*side,b=x+10*s+4,l=x+17*s-5,h=y-4-Math.max(0,-10*s)
  limb(x,y-23,b,y-14-4*s,l,h,'#f09863',6)
  rect(l-5,h-1,15,7,deep);rect(l-4,h,12,3,red);rect(l-4,h+3,13,2,cream)
  limb(x+4,y-38,x+3-s*10,y-31,x+10-s*14,y-34+s*5,'#fdac6e',6)
 }
 rect(x-9,y-29,19,10,deep);rect(x-7,y-28,15,6,palette[1])
 for(let j=0;j<15;j++){const a=x-6+(15-j)*.32;rect(a-2,y-44+j,20,1,deep);rect(a,y-44+j,16,1,j<5?gold:red)}
 rect(x-10,y-39,11,13,deep);rect(x-9,y-37,8,10,palette.s);rect(x-9,y-36,8,2,'#9effdf')
 stamp(face,x-9,y-66,2)
}
function dog(x,y,f){
 oval(x,y,17,2,'#55143888')
 const n=Math.round(Math.sin(f)*3)
 y-=Math.abs(n)
 rule(x-8,y-7,x-15,y-13+n,cream,3)
 for(const a of [-6,4])rule(x+a,y-7,x+a+n,y,cream,3)
 stamp(['         00000','       00aaaaa0','       0eeaa0a00',' 0000000eeaffff0','0fffffaaeefff00','0faaaaaarrrr0','0ffffffffff0',' 0000000000'],x-12,y-21,2)
}
let timer,frame=0,canSee=false
const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)')
function render(){
 ctx=screen.getContext('2d');ctx.drawImage(plate,0,0)
 const t=frame/15
 for(let i=0;i<13;i++){
  let x=220+(i*77+t*15)%260,y=(i*17+t*9)%180
  rect(x,y,2+Math.sin(t+i),2,gold)
 }
 const x=319+Math.sin(t*.85)*11
 dog(x-46,214,t*11);athlete(x,210,t*9)
 for(let i=0;i<3;i++)rect(x-33-i*6,200+i*4,3+Math.cos(t*9+i)*3,2,cream)
}
function refresh(){
 clearInterval(timer)
 if(!canSee||document.hidden)return
 paint(root.classList.contains('sunrise'));render()
 if(!reduce.matches&&!root.classList.contains('calm'))timer=setInterval(()=>{frame++;render()},1000/15)
}
if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{canSee=e.isIntersecting;refresh()}).observe(screen)
else{canSee=true;refresh()}
new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['class']})
document.addEventListener('visibilitychange',refresh)
reduce.addEventListener('change',refresh)
