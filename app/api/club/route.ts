import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../../chatgpt-auth'
import {serve} from '../../../db/club.mjs'
export const dynamic='force-dynamic'
async function handle(req:Request){
 const account=await getChatGPTUser()
 return serve(req,env.DB,account?.userId)
}
export {handle as GET,handle as POST}
