const santa=[
'      WWW         ',
'     WWWWW        ',
'      WRRRR       ',
'     RRRRRRR      ',
'    RRRRRRRRR     ',
'   WWWWWWWWWWW    ',
'   OOOOOOOOOOO    ',
'   WOOKOOOKOOW    ',
'   WWOOOROOOWW    ',
'   WWWWWWWWWWW    ',
'   RWWWWWWWWWR WW ',
' RRRRWWWWWWWRRRWW ',
' RRRRRRWWWRRRRR   ',
' KKWWKKKYKKKK     ',
' RRRRRRRRRRRR     ',
'  KKK    KKK      ']
const palette={W:'#fff9ed',O:'#ffbd88',R:'#ff5359',K:'#271e41',Y:'#ffcf5f'}
const colors=['#fa504e','#61c9b5','#b98cfb','#ff994e']
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
export function paint(c,r,effect){
 const t=reduce?0:r.time
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function star(x,y,color){rect(x-2,y,5,1,color);rect(x,y-2,1,5,color)}
 const sky=c.createLinearGradient(0,0,0,230)
 sky.addColorStop(0,'#0e2444');sky.addColorStop(.55,'#345882');sky.addColorStop(.8,'#e18b95');sky.addColorStop(1,'#ffcd9a')
 rect(0,0,320,240,sky)
 for(let i=0;i<44;i++)star(i*53%320,i*19%126, i%4?'#cadaee77':'#fffbd9')
 for(let i=-12;i<=12;i++)rect(245-Math.sqrt(144-i*i),48+i,2*Math.sqrt(144-i*i),1,'#fff1b9')
 for(let i=0;i<80;i++){
  const y=130+Math.sin(i*.18)*18+Math.sin(i*.49)*7
  rect(i*4,y,4,100,'#405075')
  rect(i*4,y,4,4,'#8da1c4')
 }
 for(let i=0;i<19;i++){
  const x=i*18,h=18+(i*23)%30,y=181-h
  rect(x,y,16,h,'#182d4e')
  for(let a=0;a<5;a++){
   rect(x+a*2-2,y-a*2,20-a*4,2,'#a9d7ea')
   if(a<h/8-1)rect(x+4,y+a*8+3,4,4,i%3?'#ffc780':'#ade1df')
  }
 }
 for(let i of [8,27,69,158,187,270,307]){
  const s=i%2+1
  for(let j=0;j<14;j++){
   rect(i-j*s,175+(j-14)*s*2,j*s*2,2*s,'#155160')
   if(j%4===0)rect(i-j*s,175+(j-14)*s*2,j*s*2,2,'#bfebf9')
  }
  star(i,173-28*s,'#ffda73')
 }
 rect(0,180,320,60,'#7eb1cb');rect(0,180,320,10,'#c5ecfa')
 for(let i=0;i<64;i++)rect(i*5,211+Math.sin(i*.25)*5,5,40,'#e6f6fa')
 for(let i=0;i<74;i++)rect((i*137+Math.sin(t+i)*5+320)%320,(i*71+t*(12+i%12))%240,i%3?1:2,2,'#ffffffbd')
 const g=r.gift,bob=Math.sin(t*3)*2
 const x=clampX(g.x)
 santa.forEach((row,j)=>[...row].forEach((p,k)=>{if(p!==' ')rect(x+k*2-17,6+j*2+bob,2,2,palette[p])}))
 rect(x-22,38+bob,41,4,'#ff4948');rect(x-18,42+bob,32,2,'#ffdb62')
 if(!r.done){
  const y=g.y+9
  for(let i=y+18;i<188;i+=11)rect(g.x-1,i,2,4,'#fff7d66b')
  rect(g.x-11,y-9,22,20,'#2a203e');rect(g.x-9,y-8,18,17,colors[g.index%4])
  rect(g.x-12,y-8,24,6,'#fff7d9');rect(g.x-2,y-8,4,17,'#ffe764')
  rect(g.x-6,y-12,5,4,'#ffe764');rect(g.x+1,y-12,5,4,'#ffe764')
 }
 const w=r.width,l=r.x-w/2
 rect(l,201,w,13,'#782d44');rect(l-2,199,w+4,6,'#f55348');rect(l,197,w,3,'#fff9d2')
 rect(l+6,214,w-12,3,'#653851');rect(l,217,w,3,'#ffce52')
 for(let i=-1;i<=1;i++)star(r.x+i*14,209,'#ffdb62')
 if(effect){
  const age=r.time-effect.at
  if(age<.58){
   for(let i=0;i<8;i++)star(effect.x+Math.cos(i*.8)*age*70,180-age*96+Math.sin(i*.8)*age*52,effect.caught?'#fbff7a':'#fff')
   c.fillStyle='#102039';c.font='bold 14px monospace';c.textAlign='center'
   c.fillText(effect.caught?'+1':'–',effect.x,181-age*96)
  }
 }
}
function clampX(n){return Math.min(224,Math.max(142,n))}
