import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sections} from './public/relay/pilot.mjs'
import {Survey,anchors,inside,sites} from './public/relay/field-session.mjs'
import {features} from './public/relay/campus.mjs'
import {distance} from './public/relay/quest-walk.mjs'
import {googlePlace} from './public/relay/map-links.mjs'
const pos=(p,t,a=4,speed=0)=>({coords:{latitude:p.lat,longitude:p.lon,accuracy:a,speed},timestamp:t})
function stand(s,p,t){for(const i of [0,3000,6000])s.update(pos(p,t+i),t+i)}
test('No live stop by default. Only distinct mapped in-bound footway references.',()=>{
 assert.equal(new Survey().checked.size,0);assert.equal(anchors.length,7)
 for(const a of anchors){
  assert.ok(inside(a))
  assert.ok(features.some(([k,,pts])=>k==='foot'&&pts.some(([x,y])=>a.lon===x&&a.lat===y)),a.en)
  for(const b of anchors)if(a!==b)assert.ok(distance(a,b)>30)
 }
 for(const a of sites.filter(a=>!a.node))assert.ok(a.lat==null&&a.lon==null)
})
test('No passive approval, duplicate attestation or stale arrival',()=>{
 const s=new Survey(),a=anchors[0]
 stand(s,a,0)
 assert.ok(s.ready);assert.ok(!s.start(6000));assert.ok(!s.verify(anchors[1],6000));assert.ok(s.verify(a,6000));assert.ok(!s.verify(a,6000));assert.ok(s.start(6000))
 assert.ok(!s.confirm(6001));stand(s,a,9000);assert.ok(!s.confirm(26000));assert.equal(s.fix,null)
})
test('Nearest checked first, explicit arrival required for different random target',()=>{
 const [a,b,c]=anchors,s=new Survey()
 for(const [i,p] of [a,b,c].entries()){s.clear('waiting');stand(s,p,i*90000);assert.ok(s.verify(p,i*90000+6000))}
 assert.ok(s.start(187000));assert.equal(s.target,c);assert.ok(!s.next(188000))
 stand(s,c,190000)
 assert.ok(s.confirm(196000));assert.ok(!s.confirm(196000));assert.ok(s.next(196001,()=>0));assert.equal(s.target,a)
 assert.ok(!s.next(196002));assert.ok(!s.confirm(196002));s.survey();assert.equal(s.target,null)
})
test('Weak, repeated, stale, outside, over-speed and implausible GPS fixes',()=>{
 const a=anchors[0],s=new Survey()
 for(let i=0;i<6;i++)s.update(pos(a,100),100)
 assert.equal(s.samples,1);assert.equal(s.ready,false)
 assert.equal(s.update(pos(a,200,11),200),'weak')
 assert.equal(s.update(pos(a,100000),120000),'weak')
 assert.equal(s.update(pos(a,1000,4,9),1000),'weak')
 assert.equal(s.update(pos({lon:1,lat:1},1100),1100),'outside')
 s.update(pos(a,3000),3000)
 assert.equal(s.update(pos(anchors[1],3100),3100),'jump')
 assert.equal(s.fix,null)
 s.update(pos({...a,lon:a.lon+.000115},3200,9),3200)
 assert.equal(s.samples,0)
})
const read=p=>readFileSync('public/relay/'+p,'utf8')
test('Only destination goes to Maps. Pilot cannot upload, store a fix, or credit currency.',()=>{
 assert.match(read('field.html'),/connect-src 'none'/)
 for(const file of ['field.mjs','field-session.mjs'])assert.doesNotMatch(read(file),/localStorage|sessionStorage|sendBeacon|fetch\(|transact\(|reward\(|\.earned/)
 for(const a of anchors)assert.deepEqual([...new URL(googlePlace(a,'walk')).searchParams.keys()],['api','destination','travelmode'])
})
test('Real page handlers request only on consent. Simulated denial, outside, stop, hidden + late fixes',async()=>{
 const fields={},events={},noop=()=>{},rings=[],ctx=new Proxy({},{get:(_,k)=>k==='arc'?((x,y,r)=>rings.push(r)):noop})
 for(const [,id] of read('field.html').matchAll(/id="([^"]+)"/g))fields[id]={style:{},ariaLabel:'',setAttribute:noop,removeAttribute:noop,showModal:noop,close:noop,focus:noop,clientWidth:320,clientHeight:260,getContext:()=>ctx,replaceChildren:noop}
 fields.paths.replaceChildren=(...buttons)=>{fields.paths.buttons=buttons}
 let received,fail,requests=0,cleared=0
 const geolocation={watchPosition(fn,err){requests++;received=fn;fail=err;return 0},clearWatch(){cleared++}}
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation}})
 Object.assign(globalThis,{window:{isSecureContext:true},addEventListener:noop,document:{getElementById:id=>fields[id],addEventListener(k,f){events[k]=f},documentElement:{},createElement:()=>({append:noop})},location:{search:'?lang=en'},devicePixelRatio:1,ResizeObserver:class{observe(){}},setInterval:noop,clearInterval:noop})
 await import('./public/relay/field.mjs')
 const {gpsStart,agree,signal,stop}=fields
 rings.length=0;fields.sample.onclick()
 assert.ok(rings.includes(12))
 assert.equal(fields.turnCard.hidden,false);assert.match(fields.turnTitle.textContent,/Turn right/)
 assert.equal(fields.gpsStart.hidden,true);assert.equal(fields.another.hidden,true)
 for(let i=0;i<4;i++){rings.length=0;fields.advance.onclick()}
 assert.ok(!rings.includes(12))
 assert.match(fields.turnTitle.textContent,/End of demo/)
 fields.advance.onclick();assert.match(fields.turnTitle.textContent,/Turn right/)
 fields.sample.onclick();assert.match(fields.turnTitle.textContent,/Turn left/)
 fields.exitDemo.onclick();assert.equal(fields.turnCard.hidden,true)
 assert.equal(fields.gpsStart.hidden,false)
 gpsStart.onclick();assert.equal(requests,0)
 agree.onclick();assert.equal(requests,1);fail({code:1});assert.match(signal.textContent,/denied/)
 gpsStart.onclick();agree.onclick();const clock=Date.now()
 received(pos({lat:1,lon:1},clock-4500));assert.match(signal.textContent,/Outside/)
 received(pos(anchors[1],clock-5000));assert.match(signal.textContent,/Outside/,'A delayed fix cannot resurrect a marker after leaving campus')
 received(pos(anchors[0],Date.now()-3000,29));assert.match(fields.detail.textContent,/approximate/);assert.ok(fields.mark.disabled)
 received(pos(anchors[1],Date.now()));assert.match(signal.textContent,/Administration/)
 assert.equal(fields.sample.hidden,false)
 assert.equal(fields.another.hidden,true);assert.equal(fields.another.disabled,true)
 assert.match(fields.guide.textContent,/straight-line.*Do not follow/)
 assert.match(fields.detail.textContent,/No checked paths/)
 fields.checkPath.onclick();assert.equal(fields.survey.open,true)
 const zoomed=fields.scale.textContent
 fields.overview.onclick()
 assert.notEqual(fields.scale.textContent,zoomed)
 fields.follow.onclick()
 assert.equal(fields.scale.textContent,zoomed)
 fields.sample.onclick()
 assert.match(fields.guide.textContent,/awaiting review/)
 assert.equal(fields.arrive.hidden,true)
 assert.equal(fields.another.hidden,true);assert.equal(fields.another.disabled,true)
 fields.follow.onclick()
 received(pos(anchors[0],Date.now()-2000,22));assert.match(signal.textContent,/Administration/)
 document.hidden=true;events.visibilitychange();assert.equal(cleared,2);received(pos(anchors[1],Date.now()))
 assert.match(signal.textContent,/stopped/);assert.equal(stop.hidden,true)
 // Exercise the actual buttons with synthetic timestamps and a fresh survey.
 document.hidden=false
 const original=Date.now
 let now=clock+100000
 Date.now=()=>now
 try{
  const [leg]=sections,[a,u]=leg.points,b=leg.stop
  const mid={lat:.4*a.lat+.6*u.lat,lon:.4*a.lon+.6*u.lon}
  const emit=(spot,dt=3000)=>received(pos(spot,now+=dt,3))
  gpsStart.onclick();agree.onclick();emit(mid)
  assert.match(fields.place.textContent,/Closest on mapped paths.*A2/)
  assert.match(fields.guide.textContent,/39 m.*Reference only/)
  assert.equal(fields.another.disabled,true)
  for(const spot of [a,b]){
   emit(spot,90000);emit(spot);emit(spot)
   assert.equal(fields.mark.disabled,false)
   fields.mark.onclick();agree.onclick()
  }
  assert.equal(fields.arrive.hidden,true)
  fields.paths.buttons[1].onclick();agree.onclick()
  fields.begin.onclick();emit(mid,90000);fields.begin.onclick()
  assert.match(fields.guide.textContent,/Remaining 39 m.*← Head W/)
  assert.equal(fields.arrive.disabled,true)
  emit(a,90000);emit(a);assert.equal(fields.arrive.disabled,true)
  emit(a);assert.equal(fields.arrive.disabled,false)
  assert.equal(fields.another.disabled,true)
  fields.arrive.onclick();assert.equal(fields.another.hidden,false);assert.equal(fields.another.disabled,false)
  fields.another.onclick();assert.equal(fields.another.hidden,true);assert.equal(fields.another.disabled,true)
  assert.match(fields.guide.textContent,/Remaining 111 m/)
  assert.match(fields.count.textContent,/Visits 1/)
  fields.another.onclick();assert.match(fields.guide.textContent,/Remaining 111 m/)
  rings.length=0;fail({code:3});assert.ok(!rings.includes(12));assert.equal(fields.arrive.disabled,true);assert.equal(fields.turnCard.hidden,true)
  assert.match(fields.guide.textContent,/Guidance paused/)
  assert.equal(fields.another.disabled,true)
 }finally{Date.now=original;stop.onclick()}

})
test('A centre inside campus with an overlapping accuracy circle is never eligible',async()=>{
 const {edgeDistance}=await import('./public/relay/field-session.mjs')
 const spot=anchors.find(a=>a.way===931574649),s=new Survey()
 assert.ok(inside(spot)&&edgeDistance(spot)>3&&edgeDistance(spot)<4)
 assert.equal(s.update(pos(spot,1000,5),1000),'edge')
 assert.equal(s.fix,null)
 assert.equal(s.update(pos(spot,2000,2),2000),'ok')
})
test('A pass-through or an interruption cannot count as a stationary visit',()=>{
 const a=anchors[0],s=new Survey()
 for(let t=0;t<=9000;t+=3000)s.update(pos(a,t,4,1.2),t)
 assert.equal(s.samples,0)
 assert.ok(!s.verify(a,9000))
 stand(s,a,10000);assert.ok(s.ready)
 s.update(pos(a,17000,3,1.5),17000);assert.equal(s.ready,false)
})
test('Revoking an unsafe target cancels arrival and excludes it from subsequent draws',()=>{
 const s=new Survey(),[a,b]=anchors
 for(const [i,p] of [a,b].entries()){s.clear('waiting');stand(s,p,i*70000);s.verify(p,i*70000+6000)}
 assert.ok(s.start(77000));assert.equal(s.target,b)
 assert.ok(s.withdraw(b));assert.equal(s.target,null);assert.ok(!s.confirm(77001))
 stand(s,a,100000);assert.ok(s.start(106100));stand(s,a,110000)
 assert.ok(s.confirm(116200));assert.ok(!s.next(116300))
 assert.deepEqual([...s.checked],[a]);assert.ok(!s.withdraw(b))
})
test('Only mapped footways get active positions. All other references remain unpinned',()=>{
 assert.equal(sites.length,19)
 assert.equal(sites.filter(a=>!a.node).length,12)
 assert.equal(new Set(sites.map(a=>a.way??a.poi)).size,sites.length)
})
test('Approximate position is visible but cannot attest or arrive, even after dwelling',()=>{
 const a=anchors[0],s=new Survey()
 stand(s,a,0);s.verify(a,6000);s.start(6001)
 for(const i of [8000,11000,15000])s.update(pos(a,i,23),i)
 assert.equal(s.preview.a,23);assert.equal(s.fix,null);assert.equal(s.ready,false);assert.ok(!s.confirm(15000))
 s.update(pos(a,17000,24),17000);s.clear('paused');assert.equal(s.preview,null)
 s.update(pos(a,20000,100),20000);assert.equal(s.preview,null)
 s.update(pos({lat:1,lon:1},21000,26),21000);assert.equal(s.quality,'outside');assert.equal(s.preview,null)
})
