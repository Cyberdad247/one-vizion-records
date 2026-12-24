import {cache} from "react"
import {defaults,type Card} from './directory'

function plain(value:unknown,max:number){
 return typeof value==='string' && value.trim().length<=max && !/[<>]/.test(value)?value.trim():''
}
export function mergeCards(items:unknown):Card[]{
 if(!Array.isArray(items))return defaults
 return defaults.map(card=>{
  const row=items.find(item=>item && !item.isDraft && !item.isArchived && item.fieldData?.slug===card.url.slice(1))?.fieldData
  if(!row)return card
  const art=Number(row.artwork)
  return {...card,title:plain(row.name,36)||card.title,subtitle:plain(row.subtitle,75)||card.subtitle,
   art:Number.isInteger(art)&&art>=1&&art<=24?String(art).padStart(2,'0'):card.art}
 })
}

// Imported only in server components. CMS entries never control paths, markup or remote assets.
async function loadCards():Promise<Card[]>{
 const id=process.env.WEBFLOW_COLLECTION_ID
 const token=process.env.WEBFLOW_API_TOKEN
 if(!id||!token||!/^[a-f\d]{24}$/i.test(id))return defaults
 try{
  const res=await fetch('https://api.webflow.com/v2/collections/'+id+'/items/live?limit=100',{
   headers:{Authorization:'Bearer '+token},redirect:'error',next:{revalidate:300},signal:AbortSignal.timeout(2000)
  })
  if(res.ok)return mergeCards((await res.json()).items)
  console.warn('Webflow discovery cards unavailable',res.status)
 }catch{console.warn('Webflow unavailable. Using local discovery cards.')}
 return defaults
}
export const getCards=cache(loadCards)
