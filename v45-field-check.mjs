import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
 const fields={},events={},noop=()=>{},ctx=new Proxy({},{get:()=>noop})
 for(const [,id] of read('field.html').matchAll(/id="([^"]+)"/g))fields[id]={style:{},ariaLabel:'',setAttribute:noop,removeAttribute:noop,showModal:noop,close:noop,focus:noop,clientWidth:320,clientHeight:260,getContext:()=>ctx,replaceChildren:noop}
 let received,fail,requests=0,cleared=0
 const geolocation={watchPosition(fn,err){requests++;received=fn;fail=err;return 0},clearWatch(){cleared++}}
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation}})
 Object.assign(globalThis,{window:{isSecureContext:true},addEventListener:noop,document:{getElementById:id=>fields[id],addEventListener(k,f){events[k]=f},documentElement:{},createElement:()=>({})},location:{search:'?lang=en'},devicePixelRatio:1,ResizeObserver:class{observe(){}},setInterval:noop,clearInterval:noop})
 await import('./public/relay/field.mjs')
 const {gpsStart,agree,signal,stop}=fields
 gpsStart.onclick();assert.equal(requests,0)
 agree.onclick();assert.equal(requests,1);fail({code:1});assert.match(signal.textContent,/denied/)
 gpsStart.onclick();agree.onclick();received(pos({lat:1,lon:1},Date.now()));assert.match(signal.textContent,/Outside/)
 received(pos(anchors[1],Date.now()));assert.match(signal.textContent,/Administration/)
 document.hidden=true;events.visibilitychange();assert.equal(cleared,2);received(pos(anchors[1],Date.now()))
 assert.match(signal.textContent,/stopped/);assert.equal(stop.hidden,true)
})
