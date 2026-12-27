import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {planner,localStamp,valid} from './public/relay/match-schedule.mjs'
const html=readFileSync('public/relay/match.html','utf8')
const places=JSON.parse(readFileSync('public/relay/venues.json','utf8'))
const block=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)))
test('Map actions use the filtered venue and sport, save locally and join by code after reload',()=>{
 const store=new Map(),access=()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)})
 const sport='basketball',filtered=places.filter(v=>v.sports.includes(sport))
 const nodes={},$=id=>nodes[id]??={value:'',focus(){}}
 let selected,party,dialogText,rows=filtered
 const scope={$,places,tx:(th,en)=>en,filter:()=>rows,pick:id=>selected=id,title:r=>r.nameTH,tag:s=>s,escape:String,dialog:s=>dialogText=s,sport,localStamp,valid,schedule:planner(places,access),detail(){},sessions:()=>scope.schedule.snapshot(),manage:x=>party=x,instant:x=>x.time,warning:()=>'',actionButton:()=>'',en:true,problem:x=>x,D:(id,x)=>$(id).textContent=x}
 runInNewContext(block('function partyBar','function detail()')+block('function form(kind', 'async function share').split("async function share")[0].split("$('map-toggle').onclick")[0],scope)
 assert.match(scope.partyBar([]),/new-party" disabled/)
 scope.createAtVenue()
 assert.ok(dialogText.includes(filtered[0].nameTH))
 const click=place=>$('venue-choices').onclick({target:{closest:()=>({dataset:{place}})}})
 click('not-a-venue');assert.equal(selected,undefined)
 click(filtered[0].id);assert.equal(selected,filtered[0].id)
 assert.equal($('draftSport').value,sport)
 $('draftDate').value='2099-02-01';$('draftTime').value='13:00';$('draftCapacity').value='4'
 $('draft-form').onsubmit({preventDefault(){}})
 assert.equal(party.venue,selected)
 const after=planner(places,access)
 assert.equal(after.act('join',null,'BADCODE!'),'invalid')
 assert.equal(after.act('join',null,party.code),'ok')
 assert.equal(planner(places,access).snapshot()[0].joined,true)
 assert.equal(after.act('leave',party.id),'ok')
 rows=[filtered[1]];scope.createAtVenue();assert.equal(selected,rows[0].id)
})
test('local invite cooldown after five failed codes and expiry at start time',t=>{
 const store=new Map(),database=planner(places,()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}))
 const base=Date.parse('2027-02-22T12:00:00+07:00')
 let now=base;t.mock.method(Date,'now',()=>now)
 const plan={venue:places[0].id,sport:places[0].sports[0],date:'2027-02-22',time:'12:01',capacity:2,party:true}
 assert.equal(database.act('save',null,plan),'ok')
 const {code}=database.snapshot()[0]
 for(let i=0;i<5;i++)assert.equal(database.act('join',null,'invalid'),'invalid')
 assert.equal(database.act('join',null,code),'cooldown')
 now+=30001;assert.equal(database.act('join',null,code),'ok')
 now=base+60000;assert.equal(database.act('join',null,code),'invalid')
 assert.equal(database.snapshot().length,0)
})
