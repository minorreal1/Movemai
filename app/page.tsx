import {redirect} from 'next/navigation'
export default async function Lobby({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const args=await searchParams, query=new URLSearchParams()
 for(const key of ['lang','scene']){
   const value=args[key]
   if(typeof value==='string')query.set(key,value)
 }
 redirect('/island/index.html'+(query.size?'?'+query:''))
}
