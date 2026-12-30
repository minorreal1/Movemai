import {backdrop} from './scenery.mjs'
// Cover sprites are drawn once, at low resolution, on top of the in-game worlds.
const runner=[
'              00000000',
'            00rrrrrrro00',
'           0rrrppprrrrro0',
'          0rrrrooooooooo00',
'         0ooo00000000000000',
'         0000bbbbbbbaaaayyy0',
'        0rro0bbaaaayyyywwww0',
'        0pro0bbaaaaayywwyya0',
'        0rro0000000000000000',
'   00    0ooo0pffffffffff0',
'  0rr00000000rrrroooo0000',
' 0oyyrrrrrrrryyyyyyyyyr0',
'  000ooooooo0rrrooooo00',
'     0000000bbbb0rrr0 0000',
'        00r0abaa0oro00offf0',
'       0rr00aab0orroooofff0',
'      0oo00bba0rrrrr000000',
'    00ff00bba0oyyyo0',
'    0ff00bbb0000000',
'     00 0bbaaabbba0',
'       0bbbb00bbba0',
'  00000bbaa0 0bbba0',
' 0rrrobbb00  0bbba0',
' 0rr00000     0rro00',
'0ww0          0rrrrr0',
' 00           0wwwww0',
'               00000']
const pix={0:'#151335',r:'#ff4558',o:'#a52251',b:'#30326d',a:'#3f76be',w:'#fffcd9',f:'#ffbc87',p:'#ff9879',y:'#65ffe4'}
export function cover(id){
 const c=document.createElement('canvas'),hero=id==='runner',ctx=c.getContext('2d')
 c.width=hero?438:320;c.height=hero?198:218
 c.setAttribute('aria-hidden','true')
 ctx.imageSmoothingEnabled=false
 ctx.save()
 ctx.translate(hero?122:0,hero?-13:-14);ctx.scale(.5,.5)
 backdrop(ctx,id,false)
 ctx.restore()
 if(hero)ctx.drawImage(c,122,0,122,198,0,0,122,198)
 const ink=pix[0],white=pix.w,gold='#ffda47',mint=pix.y
 function box(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function disc(x,y,r,col){
  for(let j=-r;j<=r;j+=2){
   const w=Math.round(Math.sqrt(r*r-j*j))
   box(x-w,y+j,w*2,2,col)
  }
 }
 function beam(x,y,a,b,w,col){
  const n=Math.hypot(x-a,y-b)
  for(let i=0;i<=n;i+=2)box(x+(a-x)*i/n-w/2,y+(b-y)*i/n-w/2,w,w,col)
 }
 function glint(x,y,r,col){
  box(x-r,y-1,r*2,3,col);box(x-1,y-r,3,r*2,col);box(x-3,y-3,7,7,col)
 }
 if(hero){
  for(const [x,y] of [[230,114],[203,137],[361,94],[391,118]]){
   disc(x,y,9,ink);disc(x,y,7,'#ff862f');disc(x-1,y-1,6,gold);box(x-3,y-5,3,8,white)
  }
  for(let i=0;i<8;i++)box(166+i*8,93+i*9,60-i*4,2,i%2?mint:'#ffa387')
  runner.forEach((row,y)=>[...row].forEach((p,x)=>{if(p!==' ')box(228+x*5,23+y*5,5,5,pix[p])}))
  for(const [x,y] of [[225,55],[354,163],[401,72],[204,96],[333,23]])glint(x,y,4,white)
 }else if(id==='orbit'){
  for(const [x,y,col] of [[108,116,mint],[214,90,'#ff659a']]){
   for(const [r,v] of [[41,ink],[37,col],[31,'#242064']])disc(x,y,r,v)
   for(let i=0;i<3;i++)beam(x-14+i*14,y+7+i%2*14,x+i*14,y-7+i%2*14,8,col)
  }
  for(const [x,y,dx,dy,col] of [[58,172,126,30,mint],[260,160,184,18,'#ff537c']]){
   beam(x,y,dx,dy,15,ink);beam(x,y,dx,dy,10,col);beam(x,y,dx,dy,4,white);glint(dx,dy,8,col)
  }
 }else if(id==='court'){
  ctx.translate(170,126);ctx.rotate(-.27)
  for(const [x,y,r,col] of [[0,0,54,ink],[0,0,49,'#bb3347'],[-4,-5,44,'#ff762e'],[-10,-16,29,'#ffac37']])disc(x,y,r,col)
  for(let k=-43;k<=43;k+=2){
   const w=Math.sqrt(49**2-k*k)
   box(k,-6+k*k*.004,4,5,ink);box(-9+k*k*.004,k,5,4,ink)
   if(Math.abs(k)<39)for(const s of [-1,1])box(s*(w-18+Math.abs(k)*.42),k,5,4,ink)
  }
  glint(-26,-32,9,white);ctx.resetTransform()
 }else if(id==='relay'){
  for(const x of [71,160,249]){
   for(const [w,color] of [[22,ink],[13,x===160?mint:'#ffb9e5']]){
    const s=x===160?0:Math.sign(x-160)
    disc(x,81,w-2,color);beam(x,110,x,144,w,color)
    for(const d of [-1,1]){
     beam(x,110,x+d*31,(!s||s===d)?70:126,w-2,color)
     beam(x,144,x+d*19,172,w,color)
    }
   }
  }
 }else if(id==='bloom'){
  for(const [r,col] of [[24,ink],[19,'#f54d90'],[14,'#ff98bd']]){
   for(let i=0;i<6;i++)disc(160+35*Math.cos(i*Math.PI/3),110+35*Math.sin(i*Math.PI/3),r,col)
  }
  disc(160,110,27,ink);disc(160,110,21,gold);glint(155,105,10,white)
 }else{
  for(const [w,col] of [[16,ink],[8,'#95ed57']])beam(160,151,160,104,w,col)
  for(const d of [-1,1]){
   for(let k=0;k<3;k++){
    const color=[ink,'#5fc847','#c6ff57'][k],r=[24,19,12][k]
    for(let j=0;j<31;j++)disc(179+(d-1)*19+j*d,104-j+(d-1)*7-k*2,r-Math.abs(j-12)*.37|0,color)
   }
  }
  disc(160,162,37,ink);disc(160,162,30,'#fba345');disc(154,157,21,gold)
  for(let i of [-1,1])box(157+12*i,154,6,10,ink)
 }
 if(!hero)for(const [x,y] of [[59,93],[248,45],[104,57],[231,148],[77,165]])glint(x,y,6,white)
 return c
}
