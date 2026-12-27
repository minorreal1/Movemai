// Field Arcade • hand-drawn in a 320 × 200 grid. One static layer and a small sprite pass.
const scene = document.getElementById('pixelScene')
if (scene?.getContext('2d')) mount(scene)

function mount(canvas) {
  const page = canvas.getContext('2d')
  const base = document.createElement('canvas')
  base.width = 320
  base.height = 200
  let ctx = base.getContext('2d')
  const ink='#101633', lime='#d6fc77', white='#fffee5', cyan='#74ffe5'
  const {round, sin, cos, PI, abs, floor} = Math
  let seed = 747
  const rand = n => floor((seed = seed * 16807 % 2147483647) / 2147483647 * n)
  function box(x,y,w,h,c) {
    ctx.fillStyle=c
    ctx.fillRect(round(x),round(y),w,h)
  }
  function oval(x,y,w,h,c) {
    for (let i=-h; i<=h; i++) {
      const r=round(w*Math.sqrt(1-(i/(h+.4))**2))
      box(x-r,y+i,2*r+1,1,c)
    }
  }
  function line([x,y],[u,v],c) {
    const n=Math.ceil(Math.max(abs(u-x),abs(v-y)))||1
    for(let i=0;i<=n;i++) box(x+i*(u-x)/n,y+i*(v-y)/n,1,1,c)
  }
  function glow(x,y,r,c) {
    const grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,c+'89')
    grad.addColorStop(1,c+'00')
    box(x-r,y-r,2*r,2*r,grad)
  }
  function spark(x,y,n,c) {
    box(x-n,y,2*n+1,1,c)
    box(x,y-n,1,n*2+1,c)
  }
  // The last strip of sunset between the buildings.
  const bands=['#191940','#272562','#393380','#4e4198','#7354b2','#9860b2','#bb68a9','#f68599','#ffad86','#ffd88f']
  bands.forEach((c,i)=>box(0,i*7,320,7,c))
  for(let i=0;i<65;i++) box(rand(320),rand(33),1,1,'#c4c0ff')
  glow(197,49,49,'#ffb457')
  oval(197,49,22,22,'#fff6ae')
  for(const [x,y] of [[8,21],[73,29],[137,19],[212,34],[259,13],[103,46]]){
    box(x,y,49,2,'#ffb79e')
    box(x+6,y-2,34,3,'#d27eb8')
    box(x+15,y-4,14,2,'#d27eb8')
    box(x+19,y-5,8,1,'#d27eb8')
    box(x-5,y+3,18,1,'#f998a9')
  }
  for(let layer=0;layer<3;layer++){
    for(let x=-5;x<320;){
      const w=7+rand(17), h=rand(22)+round(abs(x-185)*.123), top=65+layer*10-h
      const c=['#754483','#433575','#222453'][layer]
      box(x,top,w,h+8,c)
      box(x+3,top-3,w-6,3,c)
      box(x,top,2,h,['#bc6a9f','#8753a2','#5d428e'][layer])
      if(rand(3)===0){
        box(x+4,top-13,1,12,c)
        box(x+4,top-13,1,1,'#ff8471')
      }
      for(let a=4;a<w-1;a+=4)for(let b=3;b<h;b+=5)
        if(rand(4)===1) box(x+a,top+b,2,2,rand(3)?'#b882ba':'#ffcd79')
      x+=w+rand(3)
    }
  }
  box(0,82,320,118,'#142340')
  for(let i=0;i<600;i++)box(rand(320),82+rand(118),2+rand(15),1,['#243760','#1e4258','#383565','#283457'][rand(4)])
  for(let i=0;i<80;i++)box(rand(320),82+rand(48),rand(6)+1,1,'#56829c')
  // Project the ground, paint and runners through the same transform.
  const a=cos(.53), b=sin(.53)
  const project=(u,v)=>[161+a*u+b*v,108+.48*(a*v-b*u)]
  function path(u,v,x,y,c){line(project(u,v),project(x,y),c)}
  const turf=['#329b71','#2d8d69']
  for(let x=0;x<320;x++) {
    let edge=-1
    for(let y=42;y<178;y++){
      const u=(x-161)*a-(y-108)/.48*b, v=(x-161)*b+(y-108)/.48*a
      const U=abs(u), V=abs(v)
      const d=Math.max(U-134,V-89,(U+V-198)*.7)
      if(d>0) continue
      edge=y
      const r=Math.hypot(Math.max(0,U-55),V)
      let c=d>-2?lime:d>-6?'#409772':d>-10?'#203c4b':rand(15)?'#196354':'#329569'
      if(r<=73)c='#122946'
      if(r<=69)c='#ffc992'
      if(r<=67)c=(floor(r)%8===3?'#ffb79c':r>59?'#ce4366':r>51?'#e94d68':'#f66b62')
      if(r<43)c=white
      if(r<41)c=turf[floor((u+55)/16)&1]
      if(U<67 && V<34 && (U>=65||V>=32||U<1||abs(Math.hypot(U,V)-13)<1|| (U>46 && V<18 && (V>16||U<48)))) c='#b8e9ac'
      box(x,y,1,1,c)
    }
    if(edge>=0){
      box(x,edge+1,1,18,ink)
      box(x,edge+2,1,11,x<112?'#18375a':'#30365d')
      box(x,edge+2,1,2,'#24515c')
      if(x%11<2)box(x,edge+4,1,9,ink)
      if(x%11===5)box(x,edge+6,1,2,cyan)
      box(x,edge+15,1,1,'#44afab')
    }
  }
  for(let v=44;v<=66;v+=3)for(let u=-11;u<1;u+=3)
    if((v+u)%2)path(u,v,u+2,v,white)
  for(const k of [-1,1]){
    for(const v of [-8,8]){
      const [x,y]=project(66*k,v)
      box(x,y-6,1,7,white)
    }
    const [x,y]=project(66*k,-8), [s,t]=project(66*k,8)
    line([x,y-6],[s,t-6],white)
  }
  // Balcony grandstand along the back straight.
  for(let i=-53;i<=38;i++){
    const [x,y]=project(i,-74)
    box(x,y-24,2,25,ink)
    for(let j=0;j<3;j++){
      box(x,y-20+j*7,2,4,i%6===0?'#243354':rand(4)?'#50849d':'#ffc180')
      box(x,y-21+j*7,2,1,'#95babb')
    }
    box(x-4,y-29,6,6,'#605f96')
    box(x-5,y-30,7,2,'#b4aff1')
    box(x,y-24,2,1,lime)
  }
  function tree(x,y,h) {
    oval(x+3,y,7,2,'#123641')
    box(x-1,y-8,3,9,'#432747')
    box(x-1,y-5,1,4,'#d69368')
    oval(x,y-h,7,8,ink)
    oval(x,y-h-1,6,6,'#106259')
    oval(x-2,y-h-3,4,5,'#38b76d')
    oval(x-3,y-h-5,3,2,'#90d85e')
    box(x-4,y-h-7,3,1,lime)
    box(x+3,y-h-2,2,2,'#329956')
  }
  for(const [u,v] of [[-112,-65],[-96,-72],[-82,-74],[63,-74],[85,-70],[105,-69],[123,-56],[123,51],[105,71],[93,75],[72,77],[-64,74],[-81,72],[-99,69],[-120,54]]){
    tree(...project(u,v),8+rand(5))
  }
  const towers=[[-126,-34],[55,-78],[125,34],[-48,78]].map(p=>project(...p))
  for(const [x,y] of towers){
    box(x-3,y-4,7,5,ink)
    box(x-1,y-43,3,41,ink)
    box(x-1,y-41,1,38,'#8eaac1')
    line([x,y-36],[x-7,y-44],'#81a9ca')
    line([x,y-36],[x+7,y-44],'#81a9ca')
    box(x-10,y-51,21,10,ink)
    glow(x,y-46,22,cyan)
    for(let i=-8;i<=8;i+=4)for(let j=44;j<=48;j+=4)box(x+i-1,y-j-1,3,3,white)
  }
  // Pine stands, a strand of bulbs and tiny wrapped parcels around the track.
  for(const [x,y,k] of [[34,141,1],[285,142,1],[300,153,.75],[16,155,.65]]){
    oval(x,y,17*k|0,5,'#181d42')
    box(x-2,y-10,5,10,'#a36450')
    for(let j=0;j<3;j++){
      const top=y-round((24+j*10)*k)
      for(let row=0;row<17*k;row++){
        const n=round(row*(.94-.11*j))
        box(x-n,top+row,2*n+1,2,row<5?'#dcfffc':row>14*k?'#104057':j===2?'#34c4a1':'#118a7a')
        if(row%4===2)box(x-(j%2?-1:1)*round(n*.6),top+row,2,2,['#ffe87c','#ff6588','#e9ffdf'][j])
      }
    }
    spark(x,y-44*k,3,'#ffd254')
    box(x+3,y-7,9,8,'#ff4771');box(x+6,y-7,2,8,'#ffec9a')
  }
  for(let i=0;i<320;i++){
    const y=2+round(abs(sin(i*PI/80))*9)
    box(i,y,1,1,ink)
    if(i%10===0)box(i-1,y+1,3,3,[lime,'#ff717f','#ffc457',cyan][i/10%4])
  }
  ctx=page
  function sleigh(t){
    const x=round(350-((t*16+98)%410)),y=round(24+sin(t*1.4)*3)
    // Santa in profile, one reindeer and a long trail of stars.
    for(let i=0;i<6;i++)spark(x+20+i*7,y+round(3*sin(i+t)),i%2,'#fff2ad')
    box(x-10,y+7,26,2,ink);box(x-9,y+7,24,1,'#ffde70')
    box(x-8,y,21,6,'#ed3656');box(x+6,y-6,6,7,'#86eda0');box(x+8,y-6,2,7,'#ffda59')
    box(x-5,y-10,9,11,ink);box(x-6,y-7,7,6,'#ffb580');box(x-6,y-5,2,1,ink)
    box(x-6,y-3,6,5,white);box(x-3,y-2,6,6,'#ff3956')
    box(x-5,y-11,10,3,'#ff3956');box(x-4,y-13,5,3,'#ff3956');box(x-6,y-9,9,2,white);box(x+4,y-10,3,3,white)
    line([x-9,y+3],[x-25,y],'#ffd76c')
    box(x-30,y-3,11,6,'#a86641');box(x-35,y-7,8,6,'#ffc076');box(x-37,y-4,3,3,'#ff555b');box(x-33,y-6,2,2,ink)
    for(const j of [-29,-22])line([x+j,y+2],[x+j+round(sin(t*9+j)*3),y+6],'#ffbd76')
    box(x-30,y-12,2,6,'#e2b274');box(x-31,y-10,6,1,'#e2b274')
    for(let i=0;i<59;i++)box((i*71+7*sin(t+i)+10)%320,(i*47+t*(7+i%9))%200,i%5?1:2,1,'#edffff')
  }
  function runner(t,lane,color,speed,offset){
    const r=47+lane*8, arc=r*PI, length=220+arc*2
    const s=(t*speed+offset*length)%length
    function pos(s){
      if(s<110)return project(s-55,-r)
      if(s<110+arc)return project(55+r*sin((s-110)/r),-r*cos((s-110)/r))
      if(s<220+arc)return project(165+arc-s,r)
      const angle=(s-220-arc)/r
      return project(-55-r*sin(angle),r*cos(angle))
    }
    let [x,y]=pos(s)
    const facing=pos((s+1)%length)[0]>x?1:-1
    const stride=round(sin(s*.44)*2)
    x=round(x);y=round(y)
    oval(x,y,5,1,'#601e48')
    box(x+stride-1,y-2,2,2,ink)
    box(x-stride-1,y-2,2,2,ink)
    box(x+stride-1,y,2,1,white)
    if(abs(stride)>1)y--
    box(x-3,y-7,6,6,ink)
    box(x-2,y-7,4,4,color)
    box(x+stride-1,y-6,2,2,'#ffac78')
    box(x-3,y-12,6,5,ink)
    box(x-2+facing,y-10,4,3,'#ffce91')
    box(x+(facing>0?1:-2),y-10,1,2,ink)
    box(x-2,y-13,4,2,color)
    box(x-3+facing,y-11,6,1,color)
  }
  function render(t){
    ctx.drawImage(base,0,0)
    sleigh(t)
    runner(t,0,cyan,38,.09)
    runner(t,1,lime,48,.59)
    runner(t,2,'#ffa9ef',43,.67)
    for(const [i,[x,y]] of towers.entries())spark(round(x)+4,round(y)-48,2+round(sin(t*2+i)),white)
    for(let i=0;i<15;i++){
      const n=sin(t*2+i*31)
      if(n>.35)spark((i*53+27)%320,5+(i*37)%24,n>.9?2:1,n>.9?white:'#b9bbff')
    }
    for(let i=0;i<24;i++)box((i*79+round(t*4))%320,184+i*17%16,3,1,'#50859a')
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let visible=true, timer, tick=0
  function update(){
    clearInterval(timer)
    render(tick/20)
    if(visible&&!document.hidden&&!reduce.matches&&!document.documentElement.classList.contains('calm'))timer=setInterval(()=>render(++tick/20),50)
  }
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    update()
  }).observe(canvas)
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
  reduce.addEventListener?.('change', update)
  document.addEventListener('visibilitychange',update)
  update()
}
