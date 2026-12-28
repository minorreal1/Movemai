// Local build at project root using three 0.180.0 and esbuild:
// NODE_PATH=../../prompt-move-next/node_modules ../../prompt-move-next/node_modules/.bin/esbuild studio/pets/viewer.js --bundle --minify --format=esm --outfile=public/relay/buddy-room/pet-view.mjs
// Three.js MIT license accompanies the bundle in pet-three-license.txt.
import {Group,Mesh,SphereGeometry,CylinderGeometry,TorusGeometry,MeshStandardMaterial,Color,
  Scene,HemisphereLight,DirectionalLight,OrthographicCamera,WebGLRenderer,Vector3,
  PlaneGeometry,CanvasTexture,MeshBasicMaterial,Uint8BufferAttribute} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// crown height relative to Head, neck height, collar width, head accessory scale
const fit = new Map([
  ['milo',[.745,.754,.523,1]],['british',[.71,.66,.54,.92]],
  ['lop',[.76,.70,.51,.93]],['hamster',[.69,.49,.65,.82]],['cockatiel',[.56,.72,.47,.67]]
])
function dispose(root){
  if(!root)return
  root.removeFromParent()
  const resources=new Set()
  root.traverse(n=>{ if(n.isMesh){resources.add(n.geometry);resources.add(n.material)} })
  resources.forEach(r=>r.dispose())
}
function ornaments(rig,{style={},equipped=[]}){
  const [top,neck,radius,size]=fit.get(rig.id)
  const hat=new Group(), collar=new Group(), frames=new Group()
  const bird=rig.id==='cockatiel'
  rig.head.add(hat,frames)
  rig.torso.add(collar)
  hat.position.set(bird?-.32:0,top,bird?.26:.075)
  hat.rotation.z=bird?.48:.055
  hat.scale.setScalar(size)
  collar.position.y=neck
  const gold=0xffcf50, white=0xfff7e7, purple=0x8655ab
  const paint=color=>[color,0xf0427b,0x414184][style.variant]??color
  function add(group,geo,c,x,y,z){
    const obj=new Mesh(geo,new MeshStandardMaterial({color:c,roughness:.68}))
    obj.position.set(x,y,z);group.add(obj)
    return obj
  }
  function tuft(parent,c,x,y,z,w,h,d){
    const obj=add(parent,new SphereGeometry(1,16,10),c,x,y,z)
    obj.scale.set(w,h,d);return obj
  }
  function hoop(group,c,x,y,z,r,t){
    return add(group,new TorusGeometry(r,t,8,32),c,x,y,z)
  }
  function stem(group,c,a,b,t){
    const delta=new Vector3(...b).sub(new Vector3(...a))
    const mid=delta.clone().multiplyScalar(.5).add(new Vector3(...a))
    const tube=add(group,new CylinderGeometry(t,t,delta.length(),9),c,...mid.toArray())
    tube.quaternion.setFromUnitVectors(new Vector3(0,1,0),delta.normalize())
  }
  function bloom(group,x,y,z,c){
    for(let j=0;j<5;j++){
      const a=2*Math.PI*j/5
      tuft(group,c,x+.134*Math.sin(a),y+.134*Math.cos(a),z,.104,.125,.076).rotation.z=-a
    }
    tuft(group,gold,x,y,z+.07,.09,.09,.075)
  }
  for(const item of (Array.isArray(equipped)?equipped:[equipped])){
    if(['visor','round','shades'].includes(item)){
      const c=paint(item==='round'?0x32c7bd:item==='visor'?0xb69cfb:gold)
      const {x,y,z}=rig.eyes[1].position,front=z+.18
      const lens=bird?.207:rig.id==='lop'?.215:.234
      const outer=lens*(item==='visor'?1.13:1)
      const bridge=Math.max(.865,front+.03)
      for(const s of [-1,1]){
        const rim=hoop(frames,c,s*x,y,front,lens,.027)
        if(item==='visor')rim.scale.set(1.13,.91,1)
        if(item==='shades'){
          const g=tuft(frames,0x301945,s*x,y,front,lens-.008,lens-.008,.02)
          g.material.transparent=true;g.material.opacity=.58;g.material.depthWrite=false
          tuft(frames,white,s*x-.12,y+.11,front+.019,.057,.018,.008).rotation.z=.68
        }
        // Bridge and arms remain attached even for the parrot's narrower head.
        stem(frames,c,[s*(x-outer),y,front],[0,y+.053,bridge],.022)
        stem(frames,c,[s*(x+outer),y,front],[s*(x+(bird?.425:.515)),y+.04,.046],.022)
      }

    }else if(['scarf','bow','ribbon','medal','bandana','sailor'].includes(item)){
      const c=paint(({scarf:0xff654c,bow:gold,ribbon:0xcc95f8,medal:0x3678ec,bandana:0xe32c43,sailor:0x58acdf})[item])
      const ring=hoop(collar,c,0,0,0,radius,.077)
      ring.rotation.x=Math.PI/2;ring.scale.y=(rig.id==='hamster'?.706:.6)/radius
      const z=rig.id==='hamster'?.805:.68
      if(item==='medal'){
        tuft(collar,gold,0,-.135,z,.172,.172,.048)
        hoop(collar,white,0,-.135,z+.035,.117,.015)
        tuft(collar,0xfe8959,0,-.135,z+.049,.074,.074,.025)
      }else if(item==='bow'||item==='ribbon'){
        for(const s of [-1,1]){
          tuft(collar,c,s*.156,-.047,z,.165,.118,.058).rotation.z=s*.33
          if(item==='ribbon')tuft(collar,c,s*.09,-.15,z,.062,.124,.04).rotation.z=s*.4
        }
        tuft(collar,white,0,-.057,z+.064,.085,.076,.068)
      }else if(item==='scarf'){
        for(const s of [-1,1])tuft(collar,c,s*.044-.23,-.119,z,.08,.175,.053).rotation.z=s*.45
        tuft(collar,c,-.195,0,z+.045,.115,.082,.068)
      }else{
        for(const s of [-1,1]){
          stem(collar,c,[s*.373,.012,.53],[0,-.197,z],.073)
          if(item==='sailor')stem(collar,white,[s*.334,.01,.61],[0,-.19,z+.068],.015)
        }
        tuft(collar,item==='sailor'?gold:c,0,-.184,z,.078,.078,.065)
      }
    }else if(item==='blossom'){
      bloom(hat,-.259,-.081,.412,paint(0xff76a2))
    }else if(item==='crown'){
      add(hat,new CylinderGeometry(.348,.305,.17,24),paint(gold),0,.085,0)
      for(let i=0;i<6;i++){
        const a=Math.PI*i/3,x=.267*Math.sin(a),z=.267*Math.cos(a)
        add(hat,new CylinderGeometry(.02,.135,.207,5),paint(gold),x,.252,z)
        tuft(hat,white,x,.35,z,.047,.047,.047)
      }
      tuft(hat,0xfa4c73,0,.099,.34,.069,.073,.04)
    }else if(['cap','beret','sprout','beanie'].includes(item)){
      const c=paint(({cap:0x4b9bf4,beret:0xeb6e95,sprout:0x9ed750,beanie:purple})[item])
      const beret=item==='beret', wool=item==='beanie'
      tuft(hat,c,beret?.081:0,.064,0,beret?.495:.409,wool?.295:beret?.156:.227,.416)
      hoop(hat,wool?white:c,0,.053,0,.377,.055).rotation.x=Math.PI/2
      if(item==='cap')tuft(hat,c,0,.017,.41,.383,.045,.272)
      const r=wool?.106:.055
      if(item==='sprout'){
        for(const s of [-1,1])tuft(hat,s===1?0x62c982:0x2f9463,s*.095,.333,0,.071,.141,.057).rotation.z=-s*.91
      }else tuft(hat,white,beret?.071:0,wool?.392:beret?.238:.288,0,r,r,r)
    }
  }
  if(style.charm){
    if(style.charm===1)bloom(frames,.52,.46,.475,white)
    else if(style.charm===2){
      tuft(frames,0xff5d46,.52,.46,.475,.111,.145,.107)
      for(const y of [.32,.60])tuft(frames,gold,.52,y,.475,.08,.04,.08)
    }else for(let j=0;j<3;j++)tuft(frames,0xceefff,.52,.46,.475,.033,.175,.04).rotation.z=j*Math.PI/3
  }
  return [hat,collar,frames]
}

// Bake a soft contact tint at the feet and under the chin once at load.
// 3 normalized bytes per fur vertex, shared by every coat and outfit.
function shadePlush(root,head){
  const fabrics=new Set(['coat','cream','shade','lagoon','surf'])
  root.updateMatrixWorld(true)
  const point=new Vector3()
  const clamp=x=>Math.max(0,Math.min(1,x))
  root.traverse(node=>{
    if(!node.isMesh||!fabrics.has(node.material.name))return
    const geometry=node.geometry
    if(geometry.hasAttribute('color'))return
    const pos=geometry.getAttribute('position')
    const tint=new Uint8BufferAttribute(pos.count*3,3,true)
    const chin=head.position.y-.64
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld)
      const foot=clamp(1-point.y/.32)
      const shade=clamp(1-Math.abs(point.y-chin)/.45)*clamp(1.45-Math.abs(point.x))
      const depth=Math.max(foot*.39,shade*.31)
      tint.setXYZ(i,1-depth,1-1.12*depth,1-.66*depth)
    }
    geometry.setAttribute('color',tint)
    node.material.vertexColors=true
    node.material.roughness=.75
  })
}

function makeRig(root,id){
  const find=n=>root.getObjectByName(n)
  const head=find('Head'), torso=find('Torso'), tail=find('Tail')
  shadePlush(root,head)
  const pair=name=>[find(name+'L'),find(name+'R')]
  const eyes=pair('Eye'), ears=pair('Ear'), paws=pair('Paw'), dyes=new Map()
  root.traverse(n=>{if(['coat','iris','sparkle'].includes(n.material?.name))dyes.set(n.material,n.material.color.clone())})
  const features={
    lock:find('Forelock'),tongue:find('Tongue'),wave:find('Wave'),crest:find('Crest'),
    snack:find('Snack'),pouches:pair('Pouch'),bib:find('Bib')
  }
  // Preserve the artist's asymmetric rabbit ear pivots. Other breeds start at zero.
  const earRest=ears.map(ear=>ear.rotation.z)
  // Replace the glass highlights with a single soft arch while the lids are shut.
  const lidShape=new TorusGeometry(.126,.023,7,18,Math.PI)
  const lash=new MeshStandardMaterial({color:0x27152c,roughness:.8})
  const lids=eyes.map(eye=>{
    const lid=new Mesh(lidShape,lash)
    lid.position.copy(eye.position);lid.quaternion.copy(eye.quaternion)
    lid.translateZ(.062);lid.visible=false
    head.add(lid)
    return lid
  })
  return {root,id,head,home:head.position.y,torso,tail,eyes,lids,ears,earRest,paws,dyes,gear:[],features}
}
function dress(rig,opts){
  const {style={},stage=0}=opts
  const key=JSON.stringify([opts.equipped,style.charm,style.variant])
  if(rig.outfitKey!==key){
    rig.gear.forEach(dispose)
    rig.gear=ornaments(rig,opts)
    rig.outfitKey=key
  }
  for(const [material,base] of rig.dyes){
    const color=material.name==='coat'?[0,0xffae86,0x73d8ba,0xbca5fa,0x7bc3f6][style.coat]:
      material.name==='iris'?[0,0xf9b831,0x51bffb,0x42d6a2][style.iris]:style.gaze===2?0xffde37:0
    material.color.copy(color?new Color(color):base)
  }
  rig.head.traverse(o=>{if(o.name.startsWith('Glint'))o.scale.setScalar(style.gaze===2?1.38:1)})
  rig.root.scale.setScalar(([.85,.93,1][stage]||1)*([.89,.95,1][style.size]||.95))
  rig.head.scale.setScalar([1.07,1.015,.965][stage]||1)
  // Scale from rest, not the current pose: repeated look changes must not accumulate.
  const {lock,crest}=rig.features
  if(lock)lock.scale.setScalar([.83,1,1.08][stage])
  if(crest)crest.scale.setScalar([.77,.91,1][stage])
  rig.tail.scale.setScalar([.82,.93,1][stage])
  const earSize=rig.id==='lop'?[.76,.89,1]:[.846,.934,1]
  for(const ear of rig.ears)ear.scale.setScalar(earSize[stage])
}
function pose(rig,style,time,action,elapsed,side=0){
  const {id,root,head,home,eyes,ears,paws,tail}=rig
  const bird=id==='cockatiel', dog=id==='milo', rabbit=id==='lop', mouse=id==='hamster'
  const t=time*([1,1.44,.72][style.mood]||1), wave=Math.sin(t*2)
  const pulse=Math.sin(Math.PI*Math.min(1,elapsed/2.15))
  const intensity=kind=>action===kind?pulse:0
  const rest=intensity('rest'),play=intensity('play'),wash=intensity('bath'),pet=intensity('pet')
  // Follow the tapped side first, then lean in. The keyboard gives a centered greeting.
  const listen=pet*Math.exp(-2.6*(elapsed-.52)**2)
  const lean=side*listen
  const nuzzle=pet*Math.sin(elapsed*6)
  const breathe=.5+.5*Math.sin(t*(bird?3.8:mouse?3.35:1.94))
  rig.torso.scale.y=1+.018*breathe
  const eat=intensity('feed')*(.56-.44*Math.cos(elapsed*(mouse?18:bird?13:8)))
  const bounce=Math.abs(Math.sin(elapsed*(rabbit?6:4)))*play
  root.position.y=bounce*(rabbit?.245:bird?.19:.103)
  head.position.y=home+.022*breathe+.037*pet-.069*eat-.054*rest+(bird?.022*Math.sin(t*4):0)
  head.rotation.set(.225*eat+.155*rest-.071*bounce-.143*pet,.094*Math.sin(t)+.138*nuzzle+.31*wash*Math.sin(elapsed*13),.047*wave+.176*rest+.074*play+.16*pet+(rabbit?.039:0)*Math.sin(.84*t))
  tail.rotation.y=Math.sin(t*(dog?5:2))*(dog?.28+pet*.39:.132)+play*.24
  // All joints use time in seconds. Gestures decay to a gentle idle pose.
  const parts=rig.features
  head.rotation.y+=lean*(bird?.31:.24)
  head.rotation.z-=lean*.098
  if(rabbit)head.rotation.x+=pet*.096*Math.sin(13*elapsed)
  const nibble=eat*(.65+.35*Math.cos(elapsed*18))
  if(parts.tongue){
    parts.tongue.scale.y=.85+.153*wave+.32*play-.42*eat
    parts.tongue.rotation.z=.09*wave+.09*nuzzle
    parts.lock.rotation.x=.033*wave+.18*bounce-.11*pet
    // The puppy lifts the near paw to shake.
    tail.rotation.z=.086*pet*(1+Math.sin(elapsed*16))
    head.rotation.z+=.064*Math.sin(t*.79)+.094*nuzzle
  }
  if(parts.wave){
    const hello=play+.91*pet
    parts.wave.rotation.z=.088*wave+.52*hello*Math.sin(10*elapsed)
    head.rotation.y+=.064*Math.sin(t*.61)
  }
  if(parts.snack){
    parts.snack.position.y=.344+.144*nibble+.007*wave+.077*listen
    parts.snack.position.z=.622+.086*nibble
    parts.snack.rotation.z=.026*wave+.064*nibble
    for(const pouch of parts.pouches)pouch.scale.setScalar(1+.025*wave+.135*nibble+.067*pet)
  }
  if(parts.crest){
    parts.crest.rotation.x=-.073*wave-.19*play+.33*rest-.31*listen
    head.rotation.x+=.143*pet*Math.sin(elapsed*11)
    head.rotation.z+=.086*Math.sin(1.28*t+.5)
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1
    const blink=Math.pow(Math.max(0,Math.cos(t*1.8+2)),75)
    const closed=Math.max(blink,rest,pet)
    eyes[i].visible=closed<.70
    rig.lids[i].visible=!eyes[i].visible
    rig.lids[i].scale.y=rest>.7?-.42:pet>.69?.52:.18
    eyes[i].scale.y=1-Math.max(closed,style.gaze===1?.59:0)
    ears[i].rotation.z=rig.earRest[i]+s*(rabbit?.096:.045)*(wave+wash*Math.sin(elapsed*14)*2+nuzzle*.85)
    if(rabbit)ears[i].rotation.z+=s*.082*Math.sin(t*3+i*1.8)+.072*bounce
    const near=side*s>0
    if(rabbit)ears[i].rotation.z+=s*(near?.178:-.066)*listen
    if(dog)ears[i].rotation.z+=s*.137*pet*Math.sin(elapsed*10+i*.83)
    if(parts.wave&&near)ears[i].rotation.z+=s*.204*listen
    if(mouse)ears[i].rotation.z+=s*.121*pet*Math.sin(17*elapsed+i)
    const lift=dog?.44:mouse?.035:parts.wave?.107:.55
    paws[i].rotation.x=bird?0:mouse?-.25*nibble:-(dog?.12:.38)*eat-(i===0?lift*play:0)-pet*.094
    if(dog&&(near||(!side&&i===0)))paws[i].rotation.x-=.56*pet
    if(mouse)paws[i].rotation.x-=.132*listen
    paws[i].rotation.z=bird?s*(.053*wave+.24*pet+play*(1.06+.66*Math.sin(elapsed*15))):parts.wave&&i===0?-.215*play-.068*pet:s*.16*bounce
  }
}

// One soft contact shadow instead of a second render pass on mobile.
function ground(){
  const source=document.createElement('canvas')
  source.width=source.height=96
  const ctx=source.getContext('2d')
  const falloff=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [at,color] of [[0,'#321d3abc'],[.49,'#361b444f'],[1,'#361b4400']])falloff.addColorStop(at,color)
  ctx.fillStyle=falloff;ctx.fillRect(0,0,96,96)
  const plane=new Mesh(new PlaneGeometry(2.65,.44),new MeshBasicMaterial({
    map:new CanvasTexture(source),transparent:true,depthWrite:false
  }))
  plane.renderOrder=-1
  plane.position.set(0,.017,-.065)
  return plane
}

export function mountPet(host,options){
  let opts=options,renderer,resize,visibility,rig,request,disposed=false,visible=true
  let target=host,trial=null,shadow,drag=null,angle=-.21,frame=0,last=-100,action='',started=-5000,ready=false
  const listeners=new AbortController(),canvas=document.createElement('canvas')
  const scene=new Scene(),camera=new OrthographicCamera(-2,2,2,-2,.1,25)
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  let calm=false,touchSide=0
  try{calm=localStorage.getItem('mm-calm')==='yes'}catch{}
  const api={update,destroy,greet,turn,preview}
  const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:listeners.signal})
  function destroy(){
    if(disposed)return
    disposed=true;request?.abort();cancelAnimationFrame(frame)
    listeners.abort();resize?.disconnect();visibility?.disconnect()
    dispose(rig?.root);rig=null
    shadow?.material.map.dispose();dispose(shadow);trial=null
    renderer?.dispose();renderer?.forceContextLoss()
    canvas.remove()
  }
  function fail(error){
    if(disposed)return
    destroy();opts.onError?.(error)
  }
  function invalidate(){
    last=-100
    if(!frame&&!disposed&&rig&&visible&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    if(disposed||!rig||document.hidden||!visible)return
    if(!quiet.matches&&!calm)frame=requestAnimationFrame(draw)
    if(now-last<(drag?12:32))return
    last=now
    rig.root.rotation.y=angle
    const still=quiet.matches||calm
    pose(rig,opts.style||{},still?0:now/1000,still?'':action,still?0:Math.max(0,now-started)/1000,touchSide)
    shadow.scale.setScalar(rig.root.scale.x*(1+.42*rig.root.position.y))
    shadow.material.opacity=.67-1.55*rig.root.position.y
    try{renderer.render(scene,camera)}catch(error){fail(error);return}
    if(!ready){ready=true;opts.onReady?.()}
  }
  function measure(){
    const w=target.clientWidth||320,h=target.clientHeight||320
    // Leave room above the crown at peak hop and enough horizontal space for a rotating tail.
    const half=({cockatiel:1.59,hamster:1.40,lop:1.738,milo:1.68,british:1.61})[opts.id]||1.6
    const center=half-.29
    const aspect=w/h
    camera.left=-half*Math.max(1,aspect);camera.right=-camera.left
    camera.top=half*Math.max(1,1/aspect);camera.bottom=-camera.top
    camera.position.set(0,center+.84,8);camera.lookAt(0,center,0)
    camera.updateProjectionMatrix()
    const ratio=Math.min(1.65,window.devicePixelRatio||1,900/Math.max(w,h))
    renderer.setSize(w*ratio,h*ratio,false)
    invalidate()
  }
  // Reuse the exact room rig in the fitting room. The saved outfit stays in opts.
  function relocate(next){
    drag=null;target=next
    resize.disconnect();visibility?.disconnect()
    target.append(canvas)
    resize.observe(target);visibility?.observe(target)
    visible=true;measure()
  }
  function applyLook(){
    dress(rig,trial?{...opts,equipped:trial.items}:opts)
    invalidate()
  }
  function preview(destination,items){
    if(disposed||!rig||!ready||trial)return
    const loan={items,angle}
    trial=loan
    angle=0
    relocate(destination)
    applyLook()
    return ()=>{
      if(disposed||trial!==loan)return
      trial=null;angle=loan.angle
      relocate(host)
      applyLook()
    }
  }
  function update(next){
    if(disposed)return
    const previous=opts.id
    opts={...opts,...next}
    canvas.setAttribute('aria-label',document.documentElement.lang==='en'?
      'Rotate buddy with left or right. Home faces front. Press Enter to pet.':
      'หมุนด้วยลูกศรซ้ายขวา กด Home เพื่อหันหน้า กด Enter เพื่อลูบหัว')
    const id=opts.id
    if(!fit.has(id)){fail(new Error('No model for this companion'));return}
    if(previous===id&&request){
      if(rig)applyLook()
      return
    }
    request?.abort();request=new AbortController()
    const {signal}=request
    dispose(rig?.root);rig=null;ready=false;angle=-.21;action=''
    measure();renderer.clear()
    fetch(new URL('./models/'+id+'.glb',import.meta.url),{signal,mode:'same-origin'})
      .then(res=>{if(!res.ok)throw new Error('Model unavailable');return res.arrayBuffer()})
      .then(bytes=>new GLTFLoader().parseAsync(bytes,''))
      .then(({scene:model})=>{
        if(signal.aborted){dispose(model);return}
        rig=makeRig(model,id);dress(rig,opts);scene.add(model);invalidate()
      }).catch(error=>{if(!signal.aborted)fail(error)})
  }
  function greet(kind='play',side=0){
    if(disposed||!rig)return
    touchSide=side;action=kind;started=performance.now()
    if(kind==='pet'&&!trial)opts.onPet?.()
    invalidate()
  }
  function turn(direction){
    if(disposed)return
    angle=direction?angle+Math.sign(direction)*Math.PI/5:0
    invalidate()
  }
  try{
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
    if(!gl)throw new Error('WebGL2 unavailable')
    renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
    canvas.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab'
    canvas.tabIndex=0
    shadow=ground()
    scene.add(shadow)
    host.append(canvas)
    scene.add(new HemisphereLight(0xfff6ed,0xe2d4f0,1.31))
    for(const [x,y,z,c,intensity] of [[-3,5,4,0xfff1da,2.37],[3,1,3,0xd3e4ff,.82],[2,3,-4,0xffdeb3,3.27]]){
      const light=new DirectionalLight(c,intensity)
      light.position.set(x,y,z);scene.add(light)
    }
    on(canvas,'webglcontextlost',fail)
    on(canvas,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return
      drag={x:e.clientX,y:e.clientY,angle,id:e.pointerId,moved:false}
      canvas.setPointerCapture(e.pointerId)
    })
    on(canvas,'pointermove',e=>{
      if(drag?.id!==e.pointerId)return
      if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
      drag.moved=true
      canvas.style.cursor='grabbing'
      angle=drag.angle+(e.clientX-drag.x)*5/Math.max(canvas.clientWidth,100);invalidate()
    })
    const finishDrag=e=>{
      if(e.pointerId!==drag?.id)return
      const tap=e.type==='pointerup'&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7
      canvas.style.cursor='grab';drag=null
      if(tap){
        const {left,width}=canvas.getBoundingClientRect()
        const offset=(e.clientX-left)/Math.max(width,1)-.5
        greet('pet',Math.abs(offset)<.042?0:Math.sign(offset*Math.cos(angle)))
      }
    }
    for(const kind of ['pointerup','pointercancel','lostpointercapture'])on(canvas,kind,finishDrag)
    on(canvas,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      if(e.key==='Home')turn(0)
      else if(e.key==='ArrowRight'||e.key==='ArrowLeft')turn(e.key==='ArrowRight'?1:-1)
      else if(e.key==='Enter'||e.key===' '){if(!e.repeat)greet('pet')}
      else return
      e.preventDefault();invalidate()
    })
    on(document,'visibilitychange',invalidate)
    on(quiet,'change',invalidate)
    resize=new ResizeObserver(measure);resize.observe(host)
    if('IntersectionObserver' in window){
      visibility=new IntersectionObserver(entries=>{
        const e=entries.findLast(entry=>entry.target===target)
        if(e){visible=e.isIntersecting;invalidate()}
      })
      visibility.observe(host)
    }
    update(options)
  }catch(error){queueMicrotask(()=>fail(error))}
  return api
}
