// ES module built against Three.js 0.180.0. Time is driven by the coach video.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const clamp = T.MathUtils.clamp
const rad = T.MathUtils.degToRad
const ease = x => .5 - .5 * Math.cos(Math.PI * x)

function phase(id, u) {
  if (id !== 'squat' && id !== 'heel-raise') return u
  if (u < .10) return 0
  if (u < .45) return .5 * ease((u - .10) / .35)
  if (u < .57) return .5
  if (u < .90) return .5 + .5 * ease((u - .57) / .33)
  return 1
}

function studio(scene, model) {
  const hemi = new T.HemisphereLight(0xfff6ed, 0x82afb7, 1.75)
  scene.add(hemi)
  function light(color, intensity, x, y, z) {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  light(0xffe9db, 2.5, 3, 4, 4)
  light(0xe0ecff, 1.35, -3, 1, 1)
  light(0x9ffde9, 3, -2, 2, -4)
  function mesh(geometry, material, y) {
    const shape = new T.Mesh(geometry, material)
    shape.position.y = y
    scene.add(shape)
    return shape
  }
  mesh(new T.CylinderGeometry(.77, .77, .044, 96), new T.MeshStandardMaterial({
    color:0x325964, roughness:.88
  }), -.026)
  const mat = mesh(new T.CircleGeometry(.76, 96), new T.MeshBasicMaterial({color:0x45787b}), -.002)
  mat.rotation.x = -Math.PI / 2
  for (const radius of [.68, .70]) {
    const stripe = mesh(new T.RingGeometry(radius, radius + .006, 96),
      new T.MeshBasicMaterial({color:0xa1dfc1}), -.001)
    stripe.rotation.x = -Math.PI / 2
  }

  // A contact shadow follows each foot independently and fades as the shoe lifts.
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 128
  const ctx = stamp.getContext('2d')
  const fade = ctx.createRadialGradient(64,64,0,64,64,64)
  fade.addColorStop(0,'#061f27')
  fade.addColorStop(.5,'#061f27a8')
  fade.addColorStop(1,'#061f2700')
  ctx.fillStyle = fade
  ctx.fillRect(0,0,128,128)
  const map = new T.CanvasTexture(stamp)
  map.colorSpace = T.SRGBColorSpace
  function shadow(width, length, opacity, y) {
    const shape = mesh(new T.PlaneGeometry(width, length),
      new T.MeshBasicMaterial({map, transparent:true, opacity, depthWrite:false}), y)
    shape.rotation.order = 'YXZ'
    shape.rotation.x = -Math.PI/2
    return shape
  }
  shadow(1.28,.92,.48,0)
  const feet = ['L','R'].map(side => ({
    ankle:model.getObjectByName('Bip01_'+side+'_Foot'),
    toe:model.getObjectByName('Bip01_'+side+'_Toe0'),
    spot:shadow(.22,.44,.8,.001)
  }))
  const a = new T.Vector3(), b = new T.Vector3()
  return () => {
    for (const {ankle, toe, spot} of feet) {
      if (!ankle || !toe) { spot.visible = false; continue }
      ankle.getWorldPosition(a)
      toe.getWorldPosition(b)
      spot.position.set((a.x+b.x)*.5, .001, (a.z+b.z)*.5)
      spot.rotation.y = Math.atan2(b.x-a.x, b.z-a.z)
      spot.material.opacity = clamp(.82 - Math.min(b.y, a.y-.1)*3.8, 0, .82)
    }
  }
}

export async function createViewer(host, onError, coach="male") {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'})
  if (!context) throw new Error('WebGL2 unavailable')
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1,1,1,-1,.05,20)
  const listeners = new AbortController()
  const opts = {signal:listeners.signal}
  const points = new Map()
  let renderer, observer, mixer, action, model, shadows
  let gone = false, yaw = 28, home = 28, zoom = 1, lastTime = -1
  let w = 0, h = 0, clips

  function dispose() {
    if (gone) return
    gone = true
    observer?.disconnect()
    listeners.abort()
    points.clear()
    mixer?.stopAllAction()
    if (model) mixer?.uncacheRoot(model)
    const textures = new Set()
    scene.traverse(node => {
      node.geometry?.dispose()
      node.skeleton?.dispose()
      for (const m of [node.material].flat()) {
        if (!m) continue
        for (const value of Object.values(m)) if (value?.isTexture) textures.add(value)
        m.dispose()
      }
    })
    for (const map of textures) { map.dispose(); map.image?.close?.() }
    renderer?.dispose()
    renderer?.forceContextLoss()
    canvas.remove()
  }
  function fail(error) {
    if (gone) return
    dispose()
    onError?.(error)
  }
  function draw() {
    if (gone || !w || !h) return
    try {
      // The widest motion is arm-circle. Fit its entire span without shrinking
      // narrow poses on phones. Orthographic projection keeps limb sizes stable.
      const aspect = w/h
      const width = action?.getClip().name === 'arm-circle' ? 1.65 : 1.35
      const top = Math.max(2.15, width/aspect) / (2*zoom)
      camera.left = -top*aspect
      camera.right = top*aspect
      camera.top = top
      camera.bottom = -top
      camera.position.set(5*Math.sin(rad(yaw)),1.99,5*Math.cos(rad(yaw)))
      camera.lookAt(0,.84,0)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    } catch (e) { fail(e) }
  }
  function resize() {
    if (gone) return
    w = host.clientWidth
    h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w,h,false)
    draw()
  }
  function setPose(id, progress) {
    if (gone || !clips.has(id) || !Number.isFinite(progress)) return false
    try {
      const clip = clips.get(id)
      if (action?.getClip() !== clip) {
        action?.stop()
        action = mixer.clipAction(clip).reset().play()
        action.paused = true
        action.setLoop(T.LoopOnce,1)
        action.clampWhenFinished = true
        lastTime = -1
      }
      const time = clip.duration * phase(id,clamp(progress,0,1))
      if (time === lastTime) return true
      lastTime = time
      action.time = time
      mixer.update(0)
      shadows()
      draw()
      return !gone
    } catch (e) { fail(e); return false }
  }
  function setView(degrees) {
    if (gone || !Number.isFinite(degrees)) return
    home = yaw = degrees % 360
    zoom = 1
    draw()
  }
  const distance = () => {
    const [a,b] = points.values()
    return Math.hypot(a.x-b.x, a.y-b.y)
  }
  function magnify(ratio) {
    zoom = clamp(zoom*ratio, .75, 2.3)
    draw()
  }
  try {
    renderer = new T.WebGLRenderer({canvas, context, alpha:true, antialias:true})
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1))
    renderer.outputColorSpace = T.SRGBColorSpace
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.setClearColor(0,0)
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab;background:radial-gradient(ellipse at 50% 40%,#315362,#172933 74%)'
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', document.documentElement.lang === 'th' ?
      'โค้ช 3 มิติ ลากหรือกดลูกศรซ้ายขวาเพื่อหมุน จีบหรือกดบวกลบเพื่อซูม แตะสองครั้งหรือกด Home เพื่อคืนมุม' :
      '3D coach. Drag or use left and right arrows to rotate. Pinch or use plus and minus to zoom. Double click or press Home to reset.')
    const gltf = await new GLTFLoader().loadAsync(coach==='female'?'/relay/warmup-v2/coach-f.glb':'/relay/warmup-v2/coach.glb')
    model = gltf.scene
    scene.add(model)
    if (context.isContextLost()) throw new Error('WebGL context lost')
    clips = new Map(gltf.animations.map(c=>[c.name,c]))
    if (!clips.has('march')) throw new Error('Invalid coach model')
    model.traverse(n => { if (n.isSkinnedMesh) n.frustumCulled = false })
    mixer = new T.AnimationMixer(model)
    shadows = studio(scene,model)
    canvas.addEventListener('webglcontextlost', () => fail(new Error('WebGL context lost')), opts)
    canvas.addEventListener('pointerdown', e => {
      if (e.button || points.size >= 2) return
      canvas.setPointerCapture(e.pointerId)
      points.set(e.pointerId,{x:e.clientX,y:e.clientY})
      canvas.style.cursor = 'grabbing'
    },opts)
    canvas.addEventListener('pointermove', e => {
      const prev = points.get(e.pointerId)
      if (!prev) return
      const before = points.size===2 ? distance() : 0
      points.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if (before > 0) magnify(distance()/before)
      else {
        yaw -= (e.clientX-prev.x)*210 / Math.max(200,w)
        draw()
      }
    },opts)
    for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name, e => {
      points.delete(e.pointerId)
      if (!points.size) canvas.style.cursor = 'grab'
    },opts)
    canvas.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      magnify(Math.exp(-clamp(e.deltaY,-100,100)*.0015))
    },{...opts,passive:false})
    canvas.addEventListener('dblclick',()=>setView(home),opts)
    canvas.addEventListener('keydown', e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key==='Home') setView(home)
      else if (['+','=','-'].includes(e.key)) magnify(e.key==='-'?1/1.12:1.12)
      else if (['ArrowLeft','ArrowRight'].includes(e.key)) { yaw+=e.key==='ArrowLeft'?-15:15; draw() }
      else return
      e.preventDefault()
    },opts)
    host.append(canvas)
    observer = new ResizeObserver(resize)
    observer.observe(host)
    setPose('march',0)
    resize()
    if (gone) throw new Error('Renderer unavailable')
    return {setPose,setView,dispose}
  } catch (e) { dispose(); throw e }
}
