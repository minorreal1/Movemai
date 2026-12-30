import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {planner,instant,localStamp,valid} from './public/relay/match-schedule.mjs'
const places=JSON.parse(readFileSync('public/relay/venues.json'))
const html=readFileSync('public/relay/match.html','utf8')
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))
test('Move Match has a single four-court venue, 20 sourced map additions and correct licensed photo',()=>{
 const added=places.slice(10,30)
 assert.equal(new Set(places.map(v=>v.id)).size,39)
 assert.equal(places.filter(v=>v.nameTH.includes('สนามบาสสี่สนาม')).length,1)
 assert.equal(places.find(v=>v.id==='kku-basket4').hoursPublished,null)
 for(const r of added){
  assert.ok(r.sources.some(url=>url.startsWith('https://www.openstreetmap.org/way/')))
  assert.ok(r.lat>16.39&&r.lat<16.50&&r.lon>102.79&&r.lon<102.89)
  assert.equal(r.liveAvailability,null)
  assert.equal(r.hoursPublished,null);assert.equal(r.feePublished,null)
 }
 assert.equal(added.filter(r=>r.photo).length,1)
 const photo=added.find(r=>r.id==='kku-stadium').photo
 assert.equal(photo.author,'Pudt')
 assert.equal(createHash('sha256').update(readFileSync('public'+photo.src)).digest('hex'),'4038836b1ed96c5ea80c6c36171ed7e31843d493bfe5e5845c0fb18d1b71f37d')
})
test('Default panel closed. Venue-first visit can save an isolated party with correct fields',()=>{
 assert.match(html,/<article id="details" hidden>/)
 const nodes={},$=id=>nodes[id]??={value:''},saved=new Map()
 const store=()=>({getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)})
 const venue=places.find(r=>r.id==='kku-pool')
 let result,form
 const schedule=planner(places,store)
 const scope={$,en:true,tx:(th,en)=>en,escape:String,title:r=>r.nameEN,tag:String,sport:'football',localStamp,valid,schedule,detail(){},sessions:()=>schedule.snapshot(),manage:x=>result=x,instant,warning:()=>'',dialog:s=>form=s}
 runInNewContext(section('function form(kind','async function share'),scope)
 scope.form('plan',venue)
 assert.match(form,/Create practice party/);assert.match(form,/No reservations/)
 assert.ok(form.includes(venue.nameEN));assert.equal($('draftSport').value,'swimming')
 $('draftDate').value='2099-05-22';$('draftTime').value='18:02';$('draftCapacity').value='8'
 $('draft-form').onsubmit({preventDefault(){},submitter:{value:'create-party'}})
 assert.equal(result.venue,'kku-pool');assert.equal(result.capacity,8);assert.equal(result.party,true)
 assert.equal(planner(places,store).snapshot()[0].code,result.code)
})
test('Search recognizes local names, Thai numeral alias and English phrase',()=>{
 const scope={places,tag:String,favoritesOnly:false,plansOnly:false,sport:'',sports:{},namesEN:{},address:v=>v.address,$:()=>({value:scope.q})}
 runInNewContext(section('function filter()','function selected()'),scope)
 for(const q of ['สนามบาสสี่สนาม','บาส 4 สนาม','4 courts']){
  scope.q=q
  assert.equal(scope.filter()[0].id,'kku-basket4')
 }
})

test('Mobile map places the entire selected pin between actual controls and the venue card',()=>{
 const scope={mapSurface:{},proj:()=>[5000,5000],mapCenter:[],document:{querySelector:s=>({getBoundingClientRect:()=>s==='.top'?{bottom:170}:{top:scope.bottom}})}}
 runInNewContext(section('function viewport()', 'function px('),scope)
 for(const [clientWidth,clientHeight,bottom] of [[320,568,330],[390,844,602],[844,390,90]]){
  Object.assign(scope.mapSurface,{clientWidth,clientHeight})
  scope.bottom=bottom
  const v=scope.viewport()
  assert.ok(5000-v.cy-54>=170)
  assert.ok(5000-v.cy<(clientWidth<615?bottom:clientHeight))
  assert.ok(5000-v.cx<clientWidth*.55)
 }
})
test('Search Enter picks the only filtered venue or opens results, without intercepting composition',()=>{
 const nodes={},$=id=>nodes[id]??={blur(){}}
 let picked,open,results=places
 const scope={$,filter:()=>results,pick:id=>picked=id,toggleSheet:value=>open=value,drawMap(){}}
 runInNewContext(section("$('search').onkeydown=e=>","document.addEventListener('keydown'"),scope)
 const enter=isComposing=>$('search').onkeydown({key:'Enter',isComposing,preventDefault(){}})
 enter(true);assert.equal(open,undefined)
 enter(false);assert.equal(open,true);assert.equal(picked,undefined)
 results=places.filter(r=>r.id==='pao-takraw')
 enter(false);assert.equal(picked,'pao-takraw')
})
test('13 additional OSM areas are distinct, mapped only and support venue-specific local plans',()=>{
 const extra=places.slice(17,30)
 assert.equal(extra.length,13)
 assert.equal(new Set(extra.map(r=>r.sources[0])).size,13)
 for(const venue of extra){
  assert.match(venue.attribution,/ODbL 1.0/)
  assert.equal(venue.locationType,'mapped feature centre')
  assert.equal(venue.photo,undefined)
  for(const sport of venue.sports) assert.ok(valid({venue:venue.id,sport,date:'2099-11-04',time:'15:00',capacity:4,party:true},places))
 }
})

test('Published venue pins have unique sources, usable local sports and no booking claims',()=>{
 const additions=places.slice(30)
 assert.deepEqual(additions.map(r=>r.sources[0]),[12215,12608,12245,12368,12676,22866,12667,12670,12612].map(n=>'https://sports-almanac.go.th/venues/'+n))
 for(const r of additions){
  assert.equal(places.filter(v=>v.lat===r.lat&&v.lon===r.lon).length,1)
  assert.ok(r.lat>16.39&&r.lat<16.5&&r.lon>102.79&&r.lon<102.89)
  for(const k of ['liveAvailability','hoursPublished','feePublished'])assert.equal(r[k],null)
  for(const sport of r.sports)assert.ok(valid({venue:r.id,sport,date:'2099-11-04',time:'15:00',capacity:4,party:false},places))
 }
})
test('Search combines sport and place in either order while respecting selected sport and saved plans',()=>{
 const scope={places,favoritesOnly:false,plansOnly:false,sport:'',sports:{},namesEN:{},address:v=>v.address,$:()=>({value:scope.q}),sessions:()=>[{venue:'rmuti-takraw'}]}
 runInNewContext(section('function filter()','function selected()'),scope)
 for(const q of ['มข. เปตอง','petanque   KKU','KKU pétanque']){
  scope.q=q
  assert.deepEqual(scope.filter().map(v=>v.id),['kku-petanque'])
 }
 scope.sport='badminton';assert.equal(scope.filter().length,0)
 scope.q='ตะกร้อ';scope.sport='sepak takraw';assert.equal(scope.filter().length,2)
 scope.plansOnly=true;assert.equal(scope.filter()[0].id,'rmuti-takraw')
})

test('New field references match the published coordinates and preserve one venue per facility',()=>{
 const rows=places.slice(34)
 assert.deepEqual(rows.map(r=>[r.id,r.lat,r.lon,r.sports]),[["kku-agri-loop",16.463065,102.814396,["running","cycling"]],["kku-sithan-football",16.453938,102.816748,["football"]],["kku-football-2",16.476073,102.815515,["football"]],["kku-artificial-football",16.475319,102.816298,["football"]],["kaennakhon-petanque",16.419398,102.837654,["petanque"]]])
 assert.equal(new Set(places.map(r=>r.nameTH)).size,places.length)
 const registry=places.flatMap(r=>r.sources.filter(u=>u.startsWith('https://sports-almanac.go.th/venues/')))
 assert.equal(new Set(registry).size,registry.length)
 for(const pair of [[22866,12674],[12225,22778]]){
  const hits=places.filter(r=>r.sources.some(u=>pair.some(n=>u.endsWith('/venues/'+n))))
  assert.equal(hits.length,1)
  for(const n of pair)assert.ok(hits[0].sources.includes('https://sports-almanac.go.th/venues/'+n))
 }
 const pool=places.find(r=>r.id==='kku-pool')
 assert.ok(pool.accessConflict)
 assert.equal(pool.hoursPublished,null)
 for(const r of places)assert.ok(Number.isFinite(Date.parse(r.verifiedOn)))
})
