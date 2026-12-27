// Optional practice presets. Keep approved motion objects and their cues immutable.
const areas={
 march:['แขนและขา','Arms and legs'], 'heel-dig':['ขาและข้อเท้า','Legs and ankles'],
 knee:['สะโพกและขา','Hips and legs'], 'shoulder-roll':['ไหล่','Shoulders'],
 squat:['สะโพกและขา','Hips and legs'], 'side-step':['สะโพกและขา','Hips and legs'],
 'heel-raise':['น่องและข้อเท้า','Calves and ankles'], 'arm-circle':['แขนและไหล่','Arms and shoulders'],
 'torso-turn':['ลำตัว','Torso'], 'heel-flick':['ขา','Legs'],
 'weight-shift':['สะโพกและขา','Hips and legs'], 'forward-step':['ขาและข้อเท้า','Legs and ankles'],
 'shoulder-rotate':['แขนและไหล่','Arms and shoulders']
}
export const region=id=>areas[id]
export const durations=[465,240,600],breaks=[0,15,30]
export function plan(data,sport,total=465){
 const steps=[...data.common,...sport.extra].map(id=>data.motions.find(m=>m.id===id))
 if(!durations.includes(total)||total===465)return steps
 // Round cumulative times to 5-second marks, keeping the exact total.
 let t=0,previous=0
 return steps.map(m=>{
  t+=m.seconds
  const next=Math.round(t*total/(465*5))*5
  const seconds=next-previous
  previous=next
  return {...m,seconds}
 })
}
export const estimate=(duration,rest)=>duration+7*rest
export const restLeft=(end,now)=>Math.max(0,Math.ceil((end-now)/1000))
