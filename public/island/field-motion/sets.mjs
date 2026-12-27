// Only the current set of completed rounds is remembered in this tab.
// A checkpoint never represents measured exercise and cannot issue rewards.
export const playlists={
  small:['orbit','relay','bloom'],
  full:['bloom','court','runner']
}
const key='mm-arcade-set-v1'
export function setProgress(store){
 let current
 try{
  const data=JSON.parse(store()?.getItem(key)||'null')
  if(data&&Object.hasOwn(playlists,data.name)&&Number.isInteger(data.index)&&data.index>=0&&data.index<3)current=data
 }catch{}
 function save(value){
  current=value
  try{if(value)store()?.setItem(key,JSON.stringify(value));else store()?.removeItem(key)}catch{}
 }
 return {
  start(name){if(!Object.hasOwn(playlists,name))return;save({name,index:0})},
  clear(){save(null)},
  get now(){return current&&{...current,id:playlists[current.name][current.index]}},
  complete(id){
   if(this.now?.id!==id)return false
   const {name,index}=current
   save(index===2?null:{name,index:index+1})
   return true
  }
 }
}
