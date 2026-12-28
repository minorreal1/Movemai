// Original 320 × 240 scenery. Cache only the active scene; all animation is in arena.
const skies={
 orbit:['#110d3d','#363791','#db74ad'],bloom:['#6051a6','#ffafbf','#ffebaf'],
 city:['#562987','#fa596d','#ffce59'],lift:['#16224b','#187f85','#f8eb80'],
 relay:['#0b1148','#365bbb','#da82f0'],court:['#161535','#323273','#19b0b9']
}
let cached,previous
export function backdrop(ctx,game,camera){
 const id=['skyline','runner'].includes(game)?'city':game
 ctx.save()
 ctx.imageSmoothingEnabled=false
 if(camera)ctx.globalAlpha=.20
 if(id!==previous&&globalThis.document?.createElement){
  const tile=document.createElement('canvas')
  tile.width=320;tile.height=240
  const brush=tile.getContext?.('2d')
  if(brush){paint(brush,id);cached=tile;previous=id}
 }
 if(cached&&previous===id)ctx.drawImage(cached,0,0,640,480)
 else{ctx.scale(2,2);paint(ctx,id)}
 ctx.restore()
 if(camera){ctx.fillStyle='#0a0e3526';ctx.fillRect(0,0,640,480)}
}
function paint(ctx,id){
 let seed=80
 const random=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n)
 const ink='#121334',warm='#ffd184',mint='#53ffe2',rose='#ff6091'
 function box(x,y,w,h,c){
  ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))
 }
 function rule(x,y,a,b,c,w=1){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j+=2){
   const d=Math.round(w*Math.sqrt(1-(j/h)**2))
   box(x-d,y+j,d*2,2,c)
  }
 }
 function mountain(base,amp,c,peak){
  let p=random(40)
  for(let x=0;x<320;x+=3){
   const y=base-amp*Math.abs(.58*Math.cos(x/48+p)+.31*Math.sin(x/17+p)+.12*Math.sin(x/7))+random(3)
   box(x,y,3,180-y,c);if(peak)box(x,y,3,2,peak)
  }
 }
 function leaves(x,y,r,palette){
  const [low,mid,high]=palette
  for(let j=0;j<12;j++){
   const u=x+random(r*2)-r,v=y+random(r)-r/2,k=4+random(r*.48)
   oval(u,v,k,Math.round(.7*k),low);oval(u,v-3,k,Math.round(.56*k),mid)
   for(let i=0;i<7;i++)box(u+random(k*2)-k,v-3-random(k*.53),random(5)+1,2,high)
  }
 }
 function tree(x,s,y,pal){
  for(let j=0;j<y;j+=3){
   const k=x+Math.round(s*(9*Math.sin(j*.044)+.14*j))
   box(k,j,20*s,3,ink);box(k+17*s,j,4*s,3,pal[0])
   if(j%12)box(k+11*s,j,2*s,4,pal[1])
  }
  for(const [h,d] of [[63,63],[84,37],[30,86]]){
   for(let j=0;j<d;j+=3)box(x+s*(j+16),h-.53*j,6*s,Math.ceil(14-j/d*10),ink)
   leaves(x+s*(d+16),h-.53*d,27,pal)
  }
  leaves(x+s*8,47,35,pal)
 }
 function tower(x,y,c,n=3){
  box(x-1,y-30,2,32,c)
  for(let l=0;l<n;l++){
   let w=11+l*3
   box(x-w*.58,y,w*1.16,15,c)
   for(let j=-1;j<=1;j++)box(x+j*5-1,y+6,2,4,warm)
   for(let j=0;j<5;j++)box(x-w*j/4,y+j,w*j/2+1,2,c)
   box(x-w-3,y+2,3,3,c);box(x+w,y+2,3,3,c)
   y+=12
  }
 }
 const colors=skies[id]||skies.relay
 const sky=ctx.createLinearGradient(0,0,0,160)
 colors.forEach((c,i)=>sky.addColorStop(i/2,c));box(0,0,320,240,sky)
 if(id==='court'){
  for(let x=-90;x<410;x+=46){
   rule(x,0,160+(x-160)*.56,88,'#4f418b',3)
   box(x,35,33,8,ink);box(x+2,37,29,3,'#c0fff6')
   rule(x+16,42,x-8,134,'#a7fcff0f',30)
  }
  box(0,79,320,60,ink)
  for(let k=0;k<5;k++){
   box(0,89+k*9,320,2,'#3a3871')
   for(let x=2;x<320;x+=6)if(random(4))box(x,84+k*9,4,4,['#9079ee','#393c86','#e77994','#1f679b'][random(4)])
  }
  for(const x of [31,69,250,288]){
   box(x-12,44,24,35,ink);box(x-10,44,20,33,x<160?rose:mint)
   for(let i=0;i<5;i++)box(x-10+i*2,77+i,20-i*4,1,x<160?rose:mint)
   for(const d of [-1,1])rule(x+7*d,56,x,64,ink,3)
  }
  box(0,130,320,9,'#234289');box(0,130,320,2,mint)
  box(156,72,8,65,ink);box(130,52,60,38,ink);box(133,55,54,32,'#c7faff')
  box(135,57,50,28,'#386187');box(149,68,22,16,'#efffff');box(151,70,18,12,'#386187')
  for(let i=-2;i<=2;i++)rule(160+i*6,84,160+i*4,98,'#fff7d5',1.5)
  box(151,96,18,2,'#fff7d5');box(145,82,30,4,'#ff6740')
  box(0,139,320,101,'#973f51')
  for(let j=0;j<14;j++)for(let x=-random(60);x<320;x+=53)
   box(x,140+j*8,52,7,['#c96352','#ea845c','#d9725c'][random(3)])
  oval(160,176,73,18,'#ffdbab');oval(160,176,70,16,'#0a526a')
  for(let j=0;j<36;j++){
   const w=38+j*.95
   box(160-w,139+j,w*2,1,'#ffdbab');box(163-w,139+j,w*2-6,1,'#14526c')
  }
  box(0,208,320,3,'#ffdbab')
  for(let s of [-1,1])rule(160+95*s,139,160+182*s,239,'#ffdbab',3)
  return
 }
 if(id==='city'){
  for(let j=0;j<26;j++){
   const w=Math.sqrt(676-j*j)
   box(160-w,79-j,w*2,1,'#fffbae')
   if(j%6<4)box(160-w,79+j,w*2,1,'#ffeb85')
  }
  for(let j=0;j<42;j++)box(random(320),25+random(70),random(37),2,'#ffca7d59')
  for(let layer=0;layer<3;layer++){
   const hue=['#c14f75','#6a397b','#25204e'][layer]
   for(let x=-5;x<320;){
    const w=9+random(13),h=Math.round(19+Math.abs(x-160)*(.12+layer*.12)+random(30)-7*layer)
    if(Math.abs(x-155)>29+layer*16){
     box(x,113-h,w,h,hue);box(x+3,106-h,w/2,7,hue)
     box(x+w/2,100-h,1,9,hue);box(x+w/2,99-h,2,2,rose)
     for(let i=2;i<w-2;i+=5)for(let j=4;j<h-3;j+=7)if(random(3))box(x+i,113-h+j,3,3,[warm,'#b579c0',mint][random(3)])
     if(layer===2){box(x,113-h,w,2,rose);box(x,113-h,2,h,mint)}
    }
    x+=w+random(4)
   }
  }
  box(0,111,320,129,ink)
  for(let j=0;j<129;j++){
   const w=26+1.19*j
   box(160-w,111+j,2*w,1,j<16?'#593762':'#373164')
   box(160-w/3,111+j,w*2/3,1,'#282453')
  }
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)rule(160+(26+i*4)*s,111,160+(178+i*28)*s,240,[mint,'#316792','#fd405a','#632b62'][i],i===0?3:2)
   rule(160+26*s,111,160+152*s,135,'#ff6f91',4)
   for(let j=1;j<6;j++){
    const x=160+(26+j*j*5)*s
    box(x,109+j*j,3,j*j*3,ink);box(x,109+j*j,4,4,warm)
   }
  }
  return
 }
 const orbit=id==='orbit', pink=id==='bloom', grove=id==='lift'
 for(let i=0;i<135;i++)box(random(320),random(133),random(2)+1,1,'#fff4e8a8')
 if(orbit){
  // Rings pass behind the planet and come forward across its lower limb.
  for(let j=-84;j<84;j++)box(223+j,68-j*.31,2,4,'#61bbee')
  oval(223,66,40,40,'#6540ae');oval(219,62,36,36,'#b267cd')
  for(let j=-32;j<33;j+=4){
   const w=Math.sqrt(1200-j*j)
   box(219-w,62+j,2*w,3,j<0?'#f294cd':'#7651c7')
  }
  for(let j=-84;j<84;j++){
   const y=68-j*.31+18*Math.sqrt(1-j*j/7056)
   box(223+j,y,2,6,'#94e7ff');box(223+j,y+3,2,2,'#f7ffff')
  }
 }else{
  oval(190,60,34,34,'#fff1b442');oval(190,60,27,27,'#fff6ca')
  for(let i=0;i<16;i++)box(random(320),38+random(63),24+random(35),3,'#fff4dd5c')
 }
 mountain(129,38,pink?'#bc6d95':'#4b4998','#efa4d4')
 mountain(149,37,pink?'#844c82':grove?'#216578':'#242c61')
 if(!orbit&&!grove){tower(67,73,'#492856',5);tower(246,96,'#38284e',4)}
 box(0,148,320,92,orbit?ink:grove?'#319c9a':pink?'#af79a5':'#314498')
 if(orbit){
  for(let x=-14;x<=14;x++)rule(160+10*x,148,160+41*x,240,'#3d4d92')
  for(let j=0;j<13;j++)box(0,148+j*j*.62,320,1,'#5251ab')
  for(const s of [-1,1])for(let j=0;j<4;j++){
   const x=160+s*(92+19*j)
   box(x-7,139-23*j,14,65+26*j,ink)
   box(x-5,142-23*j,10,4,mint)
   box(x-5*s,149-23*j,2,50+j*20,rose)
  }
  return
 }
 for(let i=0;i<86;i++)box(random(320),149+random(61),random(14)+4,2,'#ffddb659')
 const palette=pink?['#9f3466','#f76994','#ffc4cb']:grove?['#0b484e','#129070','#8ce767']:['#271f52','#633da0','#d694f6']
 for(const s of [-1,1])tree(s===1?-10:330,s,210,palette)
 if(!grove&&!pink){
  box(0,171,320,4,'#ef7b85');box(0,175,320,4,ink)
  for(let j=0;j<320;j+=25){box(j,167,7,30,'#ac3d67');box(j-1,165,9,5,warm)}
  box(0,197,320,43,ink)
  for(let j=0;j<6;j++)box(0,198+j*8,320,6,'#52355f')
  for(const x of [39,281,78,242]){
   const y=x===39||x===281?65:40
   box(x,0,1,y,ink);box(x-5,y,11,26,ink)
   box(x-7,y+3,15,19,'#ed4776');box(x-4,y+3,8,19,warm);box(x,y+26,2,6,rose)
  }
 }else{
  box(0,208,320,32,grove?'#10344c':'#522955')
  for(let j=0;j<345;j+=29)leaves(j,203+random(10),14,palette)
  if(grove)for(const x of [33,289,56,265]){
   const y=x===33||x===289?111:142
   box(x-4,y,8,33,'#ffdfa4');oval(x,y,19,11,'#9851ae');box(x-18,y+3,36,4,'#ffafcf')
   for(let i=-1;i<2;i++)box(x+i*10-2,y-6+Math.abs(i)*3,5,4,warm)
  }
 }
}
