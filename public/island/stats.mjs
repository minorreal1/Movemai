// Calendar keys in the practice ledger are Bangkok dates. No location or new storage.
import {activity,today} from '../relay/practice.mjs'
import {games,gameRate} from '../relay/economy.mjs'
const day=86400000
export function periods(history,days,end=today()){
 const last=Date.parse(end)
 const bins=[0,1].map(()=>({count:0,timed:0,seconds:0,gains:0,records:new Map(),rows:[]}))
 for(const e of history){
  if(e.type!=='practice')continue
  const age=(last-Date.parse(e.day))/day
  if(age<0||age>=days*2||!Number.isInteger(age))continue
  const bin=bins[Math.floor(age/days)]
  bin.count++;bin.gains+=e.delta;bin.rows.push(e)
  if(e.round){bin.seconds+=e.round.seconds;bin.timed++}
  if(!e.round?.game)continue
  const key=[e.round.game,e.id.split('-')[0],e.round.hard].join('/')
  if((bin.records.get(key)?.round.score??-1)<e.round.score)bin.records.set(key,e)
 }
 return bins
}
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
export function mountStats(root,en,trial){
 let history=[],end,selected=1
 const t=(th,eng)=>en?eng:th
 const tabs=document.createElement('div'),body=document.createElement('div')
 tabs.className='range';tabs.setAttribute('role','group');tabs.ariaLabel=t('ช่วงเวลา','Period')
 body.tabIndex=0;body.setAttribute('role','region');body.ariaLabel=t('สถิติและประวัติในช่วงนี้','Period stats and history')
 root.replaceChildren(tabs,body)
 function label(e){
  if(!e.round?.game)return activity(e)
  return activity(e)+' · '+(e.id.startsWith('camera-')?t('กล้อง','Camera'):t('แตะ','Touch'))+(e.round.hard?t(' ท้าทาย',' Hard'):'')
 }
 function row(title,value=''){
  const line=document.createElement('div'),name=document.createElement('span'),n=document.createElement('b')
  name.textContent=title;n.textContent=value
  line.append(name,n);body.append(line)
 }
 function paint(days){
  if(days!==selected)body.scrollTop=0
  selected=days
  for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(Number(btn.value)===days))
  const [a,b]=periods(history,days,end)
  body.replaceChildren()
  row(t('รอบที่บันทึก','Saved rounds'),String(a.count))
  row(t('ช่วงก่อนหน้าเท่ากัน','Previous period'),b.count?String(b.count):'—')
  if(!a.count){row(t('ยังไม่มีรอบที่บันทึกในช่วงนี้','No saved rounds in this period.'));return}
  row(t('เวลาเกมและวอร์มที่จับได้','Timed play & warm-ups'),a.timed?clock(a.seconds):'—')
  if(!trial)row(t('เหรียญที่ได้รับ','Coins earned'),'+'+a.gains+' M')
  if(a.records.size){
   row(t('สถิติส่วนตัวในช่วงนี้','Personal bests this period'),t('แต้ม','PTS'))
   for(const [key,e] of a.records){
    const prior=b.records.get(key)
    row(label(e),e.round.score+(prior?' / '+t('เดิม ','prev ')+prior.round.score:''))
   }
  }
  row(t('ประวัติในช่วงนี้','History'))
  for(const e of a.rows.reverse())row(e.day+' · '+label(e),e.round?[clock(e.round.seconds),e.round.game?e.round.score+' pts':''].filter(Boolean).join(' · '):'—')
 }
 for(const [days,title] of [[1,t('วันนี้','Today')],[7,t('7 วัน','7 days')],[30,t('30 วัน','30 days')]]){
  const btn=document.createElement('button')
  btn.type='button';btn.value=String(days);btn.textContent=title;btn.onclick=()=>paint(days);tabs.append(btn)
 }
 return (rows,day)=>{history=rows;end=day;paint(selected)}
}
export function priceTable(en){
 const columns=en?['Game','Touch','Camera']:['เกม','แตะ','กล้อง']
 const pair=(id,cam)=>gameRate(id,cam,false)+' / '+gameRate(id,cam,true)
 return '<table><caption>'+(en?'M · Easy / Challenge':'M · สบาย ๆ / ท้าทาย')+'</caption><thead><tr>'+columns.map(a=>'<th>'+a+'</th>').join('')+'</tr></thead><tbody>'+
 Object.entries(games).map(([id,[title]])=>'<tr><th scope="row">'+title+'</th><td>'+pair(id,false)+'</td><td>'+pair(id,true)+'</td></tr>').join('')+'</tbody></table>'
}
