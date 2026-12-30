import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {session,stops,points,edges,route,direction} from './dist/relay/park-game.mjs'
import {Round} from './dist/relay/gift/round.mjs'
import {planner} from './dist/relay/match-schedule.mjs'
const read=p=>readFileSync(new URL('./dist/'+p,import.meta.url),'utf8')
function walk(g){
 while(g.read().status==='playing'){
  const [a,b]=g.read().path
  assert.ok(edges.some(edge=>edge.includes(a)&&edge.includes(b)))
  const dir=direction(a,b)
  assert.equal(g.step((dir+1)%4),false)
  assert.deepEqual(g.read().path.slice(0,2),[a,b])
  assert.ok(g.step(dir))
 }
 assert.equal(g.read().status,'arrived')
}
test('Start selects nearest flag and never allows a draw mid-walk',()=>{
 const g=session(()=>{throw Error('First stop must not use randomness')})
 assert.equal(g.step(3),false)
 assert.equal(g.read().status,'idle')
 assert.ok(g.start())
 assert.deepEqual(g.read().path,[0,1,2])
 assert.equal(g.start(),false)
 assert.equal(g.read().path.length,Math.min(...stops.map(i=>route(0,i).length)))
 walk(g)
})
test('Every next destination can be drawn and each is a different reachable stop',()=>{
 const seen=new Set()
 for(let i=0;i<4;i++){
  const g=session(()=>(i+.5)/4)
  g.start();walk(g)
  for(let j=0;j<8;j++){
   const from=g.read().path[0]
   assert.ok(g.start())
   assert.equal(g.start(),false)
   assert.notEqual(g.read().path.at(-1),from)
   walk(g)
   seen.add(g.read().path[0])
  }
 }
 assert.ok(stops.filter(s=>s!==2).every(s=>seen.has(s)))
 for(const a of stops)for(const b of stops)if(a!==b)assert.ok(route(a,b).length>1)
})
test('Demo has no sensor call, school route, account or QA assets',()=>{
 const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>e.parentPath.slice(5)+'/'+e.name)
 for(const file of files){
  assert.doesNotMatch(file,/\.task$|\.wasm$|\.env|\.map$|field-session|review\.html|survey|campus|club\.mjs|pilot|walk-network|\/qa\.html|\/day\//i)
  if(/\.(js|mjs|html)$/.test(file))assert.doesNotMatch(read(file),/getUserMedia|watchPosition|getCurrentPosition|navigator\.geolocation|DeviceOrientationEvent|sendBeacon|appgprj_/i)
 }
 assert.doesNotMatch(read('relay/park-game.mjs')+read('relay/park.mjs'),/fetch\(|localStorage|beginRound|finishRound|wallet|\.task/)
 assert.match(read('index.html'),/Screen demo/)
 const config=JSON.parse(readFileSync('vercel.json','utf8'))
 for(const key of ['geolocation','camera','microphone'])assert.ok(config.headers[0].headers[0].value.includes(key+'=()'))
})
test('Gift Catch ends after 12 gifts with touch controls',()=>{
 const g=new Round(false,()=>.5)
 for(let i=0;i<5000&&!g.done;i++)g.tick(40,true)
 assert.equal(g.done,true);assert.equal(g.count,12)
})
test('Local rehearsal with 39 directory venues, full code required, no stale calendar export',()=>{
 const places=JSON.parse(read('relay/venues.json')),map=new Map()
 const open=()=>planner(places,()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}))
 assert.equal(places.length,39)
 const a=open(),plan={venue:'thung-sang',sport:'running',party:true,date:'2099-12-31',time:'23:45',capacity:4}
 assert.equal(a.act('save',null,plan),'ok')
 const b=open(),[row]=b.snapshot()
 assert.equal(b.act('join',null,row.code+'1234'),'invalid')
 assert.equal(b.canExport(row),true)
 assert.equal(a.act('save',row.id,{...plan,date:'2100-01-01',time:'00:15'}),'ok')
 assert.equal(b.canExport(row),false)
 assert.equal(open().snapshot()[0].time,'00:15')
})
