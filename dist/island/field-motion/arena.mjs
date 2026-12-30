import {orbitGoal} from './engine.mjs'
import {framingFor} from './framing.mjs'
import {backdrop} from './scenery.mjs'
import {angleSequence} from './rounds.mjs'

const ink='#11112f',milk='#fffcec',gold='#ffe365',mint='#6bffdc',rose='#ff6784'
const accents={orbit:mint,bloom:'#ff97d5',skyline:'#88edff',runner:gold,lift:'#caff67',relay:'#e4b9ff',court:'#ffaf57'}
const limit=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const locations=new WeakMap()
const portrait=[
 '    000000   ',
 '  004444440  ',
 ' 04455544440 ',
 ' 04444444440 ',
 ' 011111111110',
 '0112222222210',
 '0112332332310',
 ' 01233233230 ',
 '  022222220  ',
 '   0000000   '
]
const flower=[
 '    00 00    ',
 '   0550550   ',
 ' 00511511500 ',
 '0511515151150',
 ' 05114441150 ',
 '  054224450  ',
 ' 05144444150 ',
 '0511514151150',
 ' 00511511500 ',
 '   0550550   ',
 '    00 00    '
]
const trophy=[
 ' 00000000000 ',
 '0445554444440',
 '0045544444400',
 '0405444244040',
 '0405444444040',
 ' 0044444400  ',
 '   0044400   ',
 '     040     ',
 '    04440    ',
 '  000000000  ',
 '  044444440  ',
 '  000000000  '
]

export function arena(ctx,id,state,pose,camera){
 const {score,target,series}=state,accent=accents[id]||mint
 const still=series.steady||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const t=still?0:series.elapsed*.001
 const live=camera&&state.status!=='tracking'
 const wait=camera&&['tracking','posture','distance','calibrate'].includes(state.status)
 const neutral=camera&&!state.armed&&!['hold','rise'].includes(state.status)
 const pulse=Math.round(4*Math.sin(4*t)),time=series.elapsed-series.eventAt
 let goalX=320,goalY=240
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function line(x,y,a,b,c,w=4){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function ring(x,y,r,c,w=4,f=1){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath()
  ctx.arc(x,y,r,0,2*Math.PI*f);ctx.stroke()
 }
 function star(x,y,k,c){
  box(x-k,y-k*3,k*2,k*6,c);box(x-k*3,y-k,k*6,k*2,c)
  box(x-k*2,y-k*2,k*4,k*4,c);box(x-k,y-k,k*2,k*2,milk)
 }
 function sprite(rows,x,y,k,colors){
  rows.forEach((row,j)=>{
   for(let i=0;i<row.length;){
    let end=i+1
    while(row[end]===row[i])end++
    if(row[i]!==' ')box(x+(i-row.length/2)*k,y+(j-rows.length/2)*k,(end-i)*k,k,colors[row[i]])
    i=end
   }
  })
 }
 function arrow(x,y,d,k=5,c=gold){
  // Right/left, double-valued directions up/down. Arrow geometry avoids font fallback.
  const vertical=Math.abs(d)===2,s=vertical?-Math.sign(d):Math.sign(d)
  for(let l=1;l>=0;l--){
   const tile=(a,b,w,h)=>{
    if(s<0)a=-a-w
    box(x+k*((vertical?b:a)-l),y+k*((vertical?a:b)-l),k*((vertical?h:w)+l*2),k*((vertical?w:h)+l*2),l?ink:c)
   }
   tile(-6,-1.5,9,3)
   for(let i=0;i<6;i++)tile(i,-5.5+i,1,11-i*2)
  }
 }
 function center(x,y){
  arrow(x-34,y,1,4,mint);arrow(x+34,y,-1,4,mint)
  box(x-4,y-21,8,42,ink);box(x-2,y-18,4,36,milk)
 }
 function limb(x,y,a,b,c,w){
  line(x,y,a,b,ink,w+6);line(x,y,a,b,c,w)
 }
 function player(x,y,k,arms=3,run=false,bend=0,front=true){
  const stride=run?Math.sin(t*14):0
  const hip=y-k*(8-4*bend),chest=hip-k*7
  const shirt=id==='court'?'#ff6148':'#31cdb6'
  for(const s of [-1,1]){
   const foot=x+s*k*(5+(run?2*stride:0)+bend*2),up=y-k*(2+Math.max(0,s*stride*4))
   const knee=x+s*k*(3.5+bend*5)
   limb(x+s*k*2,hip,knee,hip+2*k,'#695dc1',k*3)
   limb(knee,hip+2*k,foot,up,'#43428c',k*3)
   box(foot-4*k,up-2*k,8*k,4*k,ink);box(foot-3*k,up-k,6*k,2*k,milk)
   const raised=arms===s||arms===0
   const hand=x+s*k*(raised?10:8),hy=chest+k*(raised?-10+Math.sin(t*5)*.7:5-s*stride*4-(id==='lift'?6*bend:0))
   limb(x+s*4*k,chest+k,hand,hy,raised?gold:shirt,k*3)
   box(hand-k*2.5,hy-k*2.5,k*5,k*5,ink);box(hand-k*1.5,hy-k*1.5,k*3,k*3,raised?milk:'#ffa975')
  }
  box(x-6*k,chest-k,k*12,k*10,ink);box(x-5*k,chest,k*10,k*7,shirt)
  box(x-4*k,chest+k,k*2,k*5,milk);box(x-4*k,chest+k,k*5,k,milk)
  sprite(portrait,x,chest-5*k,k,[ink,'#392558',front?'#ffa66b':'#392558',front?ink:'#392558',rose,gold])
 }
 function blossom(x,y,k,c){sprite(flower,x,y,k,[ink,c,gold,ink,'#ff9a43',milk])}

 ctx.save();ctx.clearRect(0,0,640,480)
 backdrop(ctx,id,camera)
 if(wait){
  // Fit guides leave the mirrored video and tracked joints visible.
  const full=framingFor(id,state.hard)==='full'
  const edge=id==='orbit'?210:full?164:96, top=id==='orbit'?126:55
  const hue=state.status==='calibrate'?mint:gold
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=320+dx*(320-edge),y=240+dy*(240-top)
   line(x,y,x-32*dx,y,hue,5);line(x,y,x,y-30*dy,hue,5)
  }
  if(id!=='orbit'){
   ctx.globalAlpha=.56
   const y=full?148:185,hip=full?255:377
   ring(320,y-51,30,milk,4)
   line(320,y,320,hip,milk,5)
   line(267,y,373,y,milk,5)
   for(const side of [-1,1]){
    line(320+side*53,y,320+side*65,hip-6,milk,5)
    if(full)line(320,hip,320+side*43,407,milk,5)
   }
   ctx.globalAlpha=1
  }
 }
 // Two speeds and depths, locked to the tracked round clock.
 const city=id==='skyline'||id==='runner'
 if(!camera&&!city&&id!=='court')for(let i=0;i<27;i++){
  const k=1+i%3,x=(i*149+t*11*k)%670-16,y=(i*61+t*13*k)%450
  if(id==='bloom'){box(x,y,4*k,2*k,'#fff1dc');box(x+k,y-k,3*k,k,'#ff8fb1')}
  else star(x,y,k*.72,i%2?milk:accent)
 }
 if(city&&!wait){
  for(let i=0;i<8;i++){
   const p=(((i+t*2)%8)/8)**2,y=222+p*258
   for(const s of [-1,1]){
    const x=320+s*(18+p*102)
    line(x,y,x+s*12*p,y+4+24*p,milk,2+5*p)
    const bx=320+s*(59+p*325)
    box(bx,y-4-14*p,5+4*p,7+25*p,i%2?mint:rose)
   }
  }
 }
 if(state.finished){
  box(0,0,640,480,'#080a2859')
  for(let i=0;i<16;i++)star(320+Math.cos(i*.393)*151,231+Math.sin(i*.393)*134,2+i%4,i%2?mint:rose)
  sprite(trophy,320,231,13,[ink,milk,'#f79533',ink,gold,milk])
 }else if(id==='orbit'){
  const base=state.origin??{x:.5,y:.5,reach:.21},cx=640*base.x,cy=480*base.y
  const goal=orbitGoal(base,score,target,state.hard)
  const x=goalX=goal.x*640,y=goalY=goal.y*480,c=series.perfect?mint:'#ff9c5c'
  if(!wait&&neutral){
   ring(x,y,25,ink,9);ring(x,y,25,gold,3);star(x,y,5,gold)
  }
  if(!wait&&!neutral){
   line(cx,cy,x,y,ink,14);line(cx,cy,x,y,c,6)
   const radius=goal.radius*480
   const r=radius+Math.abs(series.beat-.6)*76
   ring(x,y,r,ink,9);ring(x,y,r,c,4)
   ring(x,y,radius-6,ink,25);ring(x,y,radius,c,series.perfect?10:5)
   box(x-22,y-22,44,44,ink)
   star(x,y,8,c)
   arrow(cx+target*(27+6*Math.sin(t*7)),cy-54,target,4,c)
  }
  ring(cx,cy,29,ink,13);ring(cx,cy,29,neutral?mint:milk,6)
  if(neutral)center(cx,cy+63)
  if(live){
   const trace=state.trace||[]
   trace.slice(1).forEach((p,i)=>line(640*trace[i].x,480*trace[i].y,p.x*640,p.y*480,mint,2+13*i/trace.length))
   const p=trace.at(-1)
   if(p){ring(p.x*640,p.y*480,16,ink,11);ring(p.x*640,p.y*480,16,milk,6)}
  }
 }else if(id==='bloom'){
  if(!wait&&!neutral){
   const f=series.flower(state.baseline)
   const x=goalX=f.x*640,y=goalY=f.y*480,r=f.radius*480
   ring(x,y,r+3,ink,14)
   for(let i=0;i<6;i++){
    const a=t*1.4+i*Math.PI/3
    star(x+(r+12)*Math.cos(a),y+(r+12)*Math.sin(a),2,gold)
   }
   blossom(x,y,Math.max(3,Math.round(r/7)),accent)
   ring(x,y,r,series.rush<1?milk:gold,4)
  }else if(!wait){for(const x of [145,495])arrow(x,240,-2,6,mint)}
 }else if(city&&!wait){
  const runner=id==='runner',d=neutral?0:target
  const lane=runner?state.lane:camera?(state.lane||0)/.36:state.step?(state.hard?[-1,1,1,-1,1,-1,-1,1][score]:score%2?1:-1):0
  const px=320+limit(lane||0,-1,1)*164
  // Approaching lane markers advance on tracked time only.
  if(runner&&!wait&&!still)for(let i=0;i<7;i++){
   const u=((series.elapsed/(2050-series.stage*150)+i/7)%1)**2
   for(const sign of [-1,1]){
    const x=320+sign*(48+202*u),y=224+u*230
    line(x,y,x+sign*(2+16*u),y+3+18*u,i%2?gold:mint,2+5*u)
   }
  }
  const side=Math.abs(d)===1
  goalX=320+(side?d*159:0);goalY=side?295:d===2?150:d===-2?295:228
  if(side){
   for(let s=-1;s<=1;s++){
    const x=320+s*146
    if(d===s){
     arrow(x,245+pulse,s,7,mint)
     star(x,307,9,ink);star(x,307,7,gold)
    }else{
     box(x-47,266,94,42,ink);box(x-43,270,86,29,rose)
     for(let j=-34;j<40;j+=21)line(x+j-6,297,x+j+5,272,milk,8)
    }
   }
  }else if(!d)center(320,230+pulse)
  else{
   const y=d===2?288:211
   box(250,y,140,32,ink);box(254,y+4,132,24,rose)
   for(let i=0;i<6;i++)line(263+i*22,y+27,275+i*22,y+5,milk,8)
   arrow(320,goalY+pulse,d,7,mint)
  }
  box(px-49,409,98,9,'#15122ac2')
  player(px,414+(runner&&!wait?Math.round(4*Math.sin(9*t)):0)-60*(state.lift||0),4,3,true,state.drop||0,false)
 }else if(id==='lift'&&!wait){
  for(let i=0;i<8;i++){
   const x=89+i*66,y=405
   const growth=i<score?1:i===score?(target===1?.81:live?limit((state.drop||0)/.16):.14):0
   box(x-23,y-10,46,30,ink);box(x-19,y-6,38,22,'#d36454');box(x-14,y-4,9,16,'#ffae6f')
   box(x-28,y-15,56,16,ink);box(x-25,y-12,50,9,i===score?mint:gold)
   if(growth){
    const h=(45+i%3*12)*growth
    box(x-4,y-h-15,8,h,'#91ed62')
    for(const s of [-1,1])box(x+s*9-10,y-h-14+s*6,20,10,accent)
    if(i<score)blossom(x,y-h-32,4,['#ff92d4','#92e9ff','#d0a1ff'][i%3])
   }
  }
  if(!wait){
   const d=neutral?1:target
   goalY=d===1?146:277
   arrow(320,goalY+pulse,d*2,8,accent)
   for(const s of [-1,1])player(320+s*166,288,5,3,false,d<0?1:0)
  }
 }else if(id==='relay'&&!wait){
  const seq=angleSequence(state.hard).map(n=>series.side(n)),d=neutral?3:target
  goalX=320+target*170
  for(const side of [-1,0,1]){
   const x=320+side*170,lit=d===side
   if(!lit)ctx.globalAlpha=.43
   box(x-66,353,132,13,ink);box(x-63,355,126,6,lit?mint:accent)
   player(x,355,lit?7:5,neutral?3:side)
   ctx.globalAlpha=1
   if(lit)for(const s of [-1,1])if(!side||side===s)arrow(x+s*67,143+pulse,2,5,gold)
  }
  if(neutral)for(const x of [201,439])arrow(x,225,-2,6,mint)
  else for(let i=score;i<Math.min(score+3,8);i++)arrow(278+42*(i-score),400,seq[i]||2,3,i===score?mint:accent)
 }else if(id==='court'&&!wait){
  const d=neutral?0:target,block=!neutral&&!state.step&&d===0
  goalX=320+172*d;goalY=260
  if(block){
   for(const x of [280,360])arrow(x,215+pulse,2,5,mint)
  }else if(!d)center(320,235+pulse)
  else{
   arrow(goalX,272+pulse,d,8,gold)
   for(let s=0;s<3;s++)box(goalX-59,374+10*s,118,5,s===0?milk:ink)
  }
  const x=320+172*(state.lane||0)
  box(x-55,403,110,11,'#45204499')
  player(x,406,6,block?0:3,false,d?.6:0)
 }
 const prior=locations.get(series)
 if(!prior||prior.score!==score)locations.set(series,{score,x:goalX,y:goalY,fromX:prior?.x??goalX,fromY:prior?.y??goalY})
 else{prior.x=goalX;prior.y=goalY}
 const fx=locations.get(series)
 if(!wait&&!state.finished&&time>=0&&time<530&&series.feedback){
  const p=still?.42:time/530,miss=series.feedback==='retry'
  const x=miss?goalX:fx.fromX,y=miss?goalY:fx.fromY
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,r=51+68*p,dx=Math.cos(a)*r,dy=Math.sin(a)*r
   const c=miss?rose:i%2?gold:accent
   if(city||id==='orbit')line(x+dx,y+dy,x+dx*1.26,y+dy*1.26,c,6*(1-p))
   else if(id==='bloom')box(x+dx,y+dy,11*(1-p),17*(1-p),c)
   else star(x+dx,y+dy,4*(1-p),c)
  }
  const msg=miss?'×':'+'+(series.earned||100)
  const labelX=limit(x,78,562),labelY=limit(y-69-p*13,104,408)
  ctx.textAlign='center';ctx.font='900 32px system-ui'
  ctx.strokeStyle=ink;ctx.lineWidth=9;ctx.strokeText(msg,labelX,labelY)
  ctx.fillStyle=miss?rose:milk;ctx.fillText(msg,labelX,labelY)
 }
 if(live&&pose&&id!=='orbit'){
  for(const i of [11,12,15,16,23,24,25,26,27,28]){
   const p=pose[i]
   if((p?.visibility||0)<.65||(p.presence??1)<.65)continue
   const x=640*(1-p.x),y=480*p.y,k=i===15||i===16?10:6
   box(x-k-3,y-k-3,2*k+6,2*k+6,ink);box(x-k,y-k,2*k,2*k,k===10?mint:milk)
  }
 }
 if(live&&state.status==='hold'){
  box(215,417,210,18,ink);box(219,421,202*limit(state.hold||0),10,mint)
 }
 if(wait){
  const fill=state.status==='calibrate'?Math.round(state.view().calibration*12):0
  for(let i=0;i<12;i++){
   box(164+i*26,444,26,16,ink)
   box(166+i*26,447,22,10,i<fill?mint:'#535471')
  }
 }else for(let i=0;i<8;i++){
  const x=162+i*40
  box(x-2,445,39,15,ink);box(x+1,448,33,9,i<score?accent:'#535471')
 }
 ctx.restore()
}
