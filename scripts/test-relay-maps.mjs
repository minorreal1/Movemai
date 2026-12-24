import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import crypto from 'node:crypto'
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8')
const script=source('public/relay/quest.html').match(/<script>([\s\S]+?)<\/script>/)[1]
function harness(width,search=''){
 const elements=new Map,requests=[],events={},documentEvents={}
 let watchCalls=0,stops=0,callback
 const make=()=>({textContent:'',hidden:false,style:{},open:false,children:[],clientWidth:width,clientHeight:740,attrs:{},setAttribute(k,v){this.attrs[k]=v},showModal(){this.open=true},close(){this.open=false},append(e){this.children.push(e);if(e.src)requests.push(e.src)},replaceChildren(){this.children=[]},remove(){elements.delete('user-dot')}})
 const get=k=>{if(!elements.has(k))elements.set(k,make());return elements.get(k)}
 const dom={documentElement:{},hidden:false,getElementById:get,createElement:make,addEventListener:(k,v)=>{documentEvents[k]=v}}
 const context=vm.createContext({URLSearchParams,document:dom,location:{search},navigator:{geolocation:{watchPosition(f){watchCalls++;callback=f;return 17},clearWatch(){stops++}}},window:{isSecureContext:true,addEventListener:(k,v)=>{events[k]=v}}})
 vm.runInContext(script,context);return {get,context,requests,events,documentEvents,watchCalls:()=>watchCalls,stops:()=>stops,position:p=>callback(p)}
}
for(const width of [320,390,1440])test('Quest '+width+': map starts without GPS, location stays local, fallback and practice',()=>{
 const h=harness(width),get=h.get,evaljs=x=>vm.runInContext(x,h.context)
 assert.equal(h.watchCalls(),0);assert.ok(h.requests.length>0);assert.ok(h.requests.every(url=>/^https:\/\/tile.openstreetmap.org\/16\/\d+\/\d+\.png$/.test(url)))
 assert.equal(get('credit').hidden,false)
 const first=h.requests.slice();get('tiles').children[0].onload();assert.equal(get('camp-cover').hidden,true)
 get('utility').onclick();assert.equal(h.watchCalls(),0);get('options').children[0].onclick();assert.equal(h.watchCalls(),1)
 h.position({coords:{latitude:16.478,longitude:102.822,accuracy:15},timestamp:Date.now()})
 assert.equal(h.watchCalls(),1);assert.deepEqual(h.requests,first);assert.match(get('gps-status').textContent,/15/)
 h.get('help').onclick();h.get('options').children[0].onclick();assert.equal(get('credit').hidden,true)
 evaljs('mapWanted=true; tileMode=true; drawTiles()');get('tiles').children.find(e=>e.onerror).onerror();assert.equal(get('camp-cover').hidden,false);assert.match(get('action').textContent,/ใหม่/);get('practice-link').onclick();assert.equal(get('credit').hidden,true);assert.match(get('hint').textContent,/ไม่มีเหรียญจริง/);for(let i=0;i<3;i++)get('action').onclick();assert.equal(get('tag').textContent,'1 / 3')
 evaljs("changeMode('campus')");assert.equal(get('tiles').hidden,false);assert.ok(h.stops()>=1);assert.equal(h.watchCalls(),1)
})
test('practice route never requests map or GPS on entry',()=>{const h=harness(390,'?mode=practice');assert.equal(h.requests.length,0);assert.equal(h.watchCalls(),0)})
test('only verified stadium photo is used, image original hash matches, fallback caption remains',()=>{
 const venues=JSON.parse(source('public/relay/venues.json'));const withPhoto=venues.filter(v=>v.photo);assert.equal(withPhoto.length,1);assert.equal(withPhoto[0].id,'kk-paostadium');assert.equal(withPhoto[0].photo.author,'Pudt')
 const bytes=fs.readFileSync(new URL('../public'+withPhoto[0].photo.src,import.meta.url));assert.equal(crypto.createHash('sha1').update(bytes).digest('hex'),'fd331396b7b384c104fcfc79e7e2a5ba52972773')
 const html=source('public/relay/match.html');assert.match(html,/img-src 'self' https:\/\/tile.openstreetmap.org/);assert.match(html,/ยังไม่มีภาพจริง/);assert.match(html,/addEventListener\('error',failed/)
})
