import {createJiti} from 'jiti'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
delete process.env.DATABASE_URL
delete process.env.VERCEL
process.env.OVR_TEST_DB='pglite'
process.env.OVR_CATALOG_STORE='postgres'
const jiti=createJiti(import.meta.url,{alias:{'@':resolve('src')}})
const catalog=await jiti.import('../src/lib/notebook.ts')
const db=await jiti.import('../src/lib/db.ts')
const chart=await jiti.import('../src/lib/charts.ts')
const apps=await jiti.import('../src/lib/applications.ts')
assert(await db.canAcceptApplications())
const candidate={artistName:'Example',contactName:'Tester',email:'test@example.invalid',genre:'Jazz',tagline:null,bio:'Sample',aiTools:[],links:{},sampleUrls:[],wantsHumanMusician:false,hasHumanCollaborator:false}
assert((await apps.createApplication(candidate,'fixture')).ok)
assert.equal((await apps.createApplication(candidate,'fixture')).ok,false)
const track=await catalog.addTrack({title:'Fixture',artist:'Tester',bpm:100,audio_url:'https://example.invalid/sample',cover_url:null,video_url:null})
await Promise.all(['a','b'].map(user=>catalog.castVote(track.id,user,'up')))
assert.equal((await catalog.getVoteCounts(track.id)).upvotes,2)
assert.equal((await catalog.getTracks()).length,1)
assert.equal(await catalog.deleteTrack(track.id),true)
assert.equal((await catalog.getTracks()).length,0)
const id=(await chart.getChart()).entries[0].songId
assert.equal(await chart.castChartVote(id,'fixture'),'ok')
assert.equal(await chart.castChartVote(id,'fixture'),'already')
console.log('PASS applications, catalog writes, concurrent votes and chart deduplication')
