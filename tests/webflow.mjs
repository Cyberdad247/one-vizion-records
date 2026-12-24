import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createJiti} from 'jiti'
const jiti=createJiti(import.meta.url)
const {mergeCards,getCards}=await jiti.import('../src/lib/webflow.ts')
const {defaults,following}=await jiti.import('../src/lib/directory.ts')
const rows=readFileSync('webflow/discovery.csv','utf8').trim().split('\n').slice(1).map(line=>{
 const [name,slug,subtitle,artwork]=line.split(',')
 return {fieldData:{name,slug,subtitle,artwork}}
})
assert.equal(rows.length,defaults.length)
assert.deepEqual(mergeCards(rows),defaults)
for(const card of defaults){
 const next=following(card.url,defaults)
 assert.equal(new Set([card,...next]).size,3)
}
assert.deepEqual(following('/venue',defaults),[])
const update={fieldData:{slug:'listen',name:'New singles',subtitle:'<bad>',artwork:99,url:'https://invalid.example'}}
assert.deepEqual(mergeCards([update])[0],{...defaults[0],title:'New singles'})
for(const flag of ['isArchived','isDraft'])assert.deepEqual(mergeCards([{...update,[flag]:true}]),defaults)
process.env.WEBFLOW_COLLECTION_ID='1'.repeat(24)
process.env.WEBFLOW_API_TOKEN='fixture'
globalThis.fetch=async url=>{
 assert(url.endsWith('/items/live?limit=100'))
 return Response.json({items:[update]})
}
assert.equal((await getCards())[0].title,'New singles')
globalThis.fetch=async()=>{throw Error('offline')}
assert.deepEqual(await getCards(),defaults)
console.log('PASS live fixture, drafts, archived entries, invalid data, related links and offline fallback')
