import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {pixelIcon} from './public/relay/match-pixels.mjs'
import {planner,instant} from './public/relay/match-schedule.mjs'

const html=readFileSync('public/relay/match.html','utf8')
const places=JSON.parse(readFileSync('public/relay/venues.json'))
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)))

test('Every available sport has a self-contained pixel pin; no venue ID is used for art',()=>{
 const sports=new Set(places.flatMap(r=>r.sports))
 for(const sport of sports){
  const svg=pixelIcon(sport)
  assert.match(svg,/shape-rendering="crispEdges"/)
  assert.match(svg,/aria-hidden="true"/)
  assert.doesNotMatch(svg,/undefined|href=|<text/)
 }
 assert.equal(new Set(['running','football','basketball','badminton','fitness'].map(pixelIcon)).size,5)
 assert.equal(pixelIcon('unknown-sport'),'')
})
test('Only overlapping map pins group, and the anchored selection survives zoom',()=>{
 const scope={}
 runInNewContext(section('function pinGroups(', 'function drawMap()'),scope)
 const rows=[{x:80,y:80},{x:120,y:80},{x:80,y:124}]
 const groups=z=>scope.pinGroups(rows,{w:400,h:400},r=>[r.x*z,r.y*z])
 const close=groups(1)
 assert.equal(close.length,2)
 assert.equal(close[0].rows[0],rows[0])
 assert.equal(close[0].rows[1],rows[1])
 assert.equal(close[1].rows.length,1)
 assert.equal(groups(2).length,3)
 assert.match(html,/pixelIcon\(key\)\+\(g.rows.length>1\?'<b>'/)
})
test('The map dock opens only isolated party actions, shows membership and excludes personal plans',()=>{
 const store=new Map()
 const schedule=planner(places,()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}))
 const venue=places.find(r=>r.id==='kku-basket4')
 const plan={venue:venue.id,sport:'basketball',date:'2099-10-10',time:'13:30',capacity:4}
 assert.equal(schedule.act('save',null,{...plan,party:false,time:'15:15'}),'ok')
 assert.equal(schedule.act('save',null,{...plan,party:true}),'ok')
 const code=schedule.snapshot().find(x=>x.party).code
 const els={},$=id=>els[id]??={}
 let output=''
 const scope={detail(){},schedule,$,places,pixelIcon,tx:(th,en)=>en,escape:String,tag:String,en:true,
  title:r=>r.nameTH,dialog:text=>output=text,sessions:()=>schedule.snapshot(),instant}
 runInNewContext(section('function partyDock(', 'function labels()')+section('function warning(', 'function manage('),scope)
 scope.partyDock()
 for(const action of ['My Party','Join Party','Create Party'])assert.ok($('party-dock').innerHTML.includes(action))
 scope.showAgenda('','enter-code')
 assert.match(output,/id="guest"/)
 assert.doesNotMatch(output,/13:30|15:15/)
 $('inv').value=code
 $('guest').onsubmit({preventDefault(){}})
 assert.match(output,/My Party/)
 assert.ok(output.includes(venue.nameTH))
 assert.match(output,/13:30/)
 assert.match(output,/2\/4/)
 assert.match(output,/data-session="leave"/)
 assert.doesNotMatch(output,/15:15|id="guest"/)
})

