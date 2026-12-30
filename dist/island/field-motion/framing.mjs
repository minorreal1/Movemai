// Presentation only. The per-game detectors still decide which poses count.
export function framingFor(id,hard){
 if(id==='orbit')return 'palm'
 if(id==='runner'||id==='lift'||hard&&['court','skyline'].includes(id))return 'full'
 return 'upper'
}
export function missingPair(id,hard,pose){
 if(id==='orbit'||pose?.length!==33)return null
 const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
  p.x>.02&&p.x<.98&&p.y>.02&&p.y<.98&&p.visibility>=.65&&(p.presence??1)>=.65
 const hidden=i=>!visible(pose[i])||!visible(pose[i+1])
 if(hidden(11))return 'shoulders'
 if(hidden(23))return 'hips'
 if(['court','bloom','relay'].includes(id)&&hidden(15))return 'wrists'
 if(['lift','runner'].includes(id)&&hidden(25))return 'knees'
 if(framingFor(id,hard)==='full'&&hidden(27))return 'ankles'
 return null
}

// A frame gap can recover before the watchdog stops the stream. Relearn
// scale before accepting the returning pose even if no loss frame arrived.
export function trackFrame(round,pose,time,now,lastVisible){
 if(now-lastVisible>1900&&(round.baseline||round.origin))round.recenter()
 return pose&&now-time<=250?round.input(pose,time):round.pause()
}

// A small original 32px viewfinder for the pre-permission instructions.
export function badge(ctx,frame){
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const skin='#ffb77d',mint='#71edc5',ink='#1b1736',rose='#ff6784',white='#fff6df'
 box(0,0,32,32,ink)
 for(const x of [2,24])for(const y of [2,29]){
  box(x,y,6,1,mint);box(x===2?2:29,y===2?2:24,1,6,mint)
 }
 if(frame==='palm'){
  box(10,14,15,9,skin);box(11,22,12,2,skin);box(13,24,9,4,mint)
  for(const [x,y] of [[10,8],[14,5],[18,7],[22,10]])box(x,y,3,15-y,skin)
  box(6,14,3,4,skin);box(8,17,3,4,skin)
  box(13,16,8,4,rose);box(15,14,4,8,rose);box(16,17,2,2,white)
  return
 }
 const full=frame==='full',y=full?6:7
 box(12,y,8,7,skin);box(11,y,10,2,rose);box(13,y-2,6,2,rose)
 box(13,y+3,2,2,ink);box(17,y+3,2,2,ink)
 box(11,y+7,10,full?7:12,mint);box(13,y+8,2,4,white)
 for(const x of [8,21]){
  box(x,y+7,3,4,mint);box(x,y+11,3,full?4:7,skin)
 }
 if(full)for(const x of [12,17]){
  box(x,20,3,6,'#958afa');box(x-1,26,5,2,white)
 }
 else box(7,26,18,1,white)
}
