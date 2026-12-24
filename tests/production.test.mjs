import test from 'node:test'
import assert from 'node:assert/strict'
import {readiness} from '../scripts/production.mjs'
const fixture={OPEN_NOTEBOOK_URL:'https://notebook.example',OPEN_NOTEBOOK_PASSWORD:'fixture',SITE_URL:'https://label.example',DATABASE_URL:'postgres://db.example/site',ADMIN_PASSWORD:'a'.repeat(18),ADMIN_SESSION_SECRET:'b'.repeat(32),MEMBERS_SESSION_SECRET:'c'.repeat(32),MEMBERS_ACCESS_CODES:'sample',MEMBERS_MEDIA_TOKEN:'d'.repeat(25),MEMBERS_MEDIA_URL:'https://media.example'}
test('essential full-launch configuration',()=>{
 assert.deepEqual(readiness(fixture),[])
 for(const key of Object.keys(fixture))assert.ok(readiness({...fixture,[key]:''}).includes(key))
})
test('reject partial integrations, test settings and reused secrets',()=>{
 for(const patch of [{WEBFLOW_API_TOKEN:'demo'},{OPEN_NOTEBOOK_URL:'http://label.example'},{CLUB_TIPS_ENABLED:'true'},{OVR_TEST_DB:'pglite'},{SITE_URL:'http://localhost'},{ADMIN_SESSION_SECRET:fixture.MEMBERS_SESSION_SECRET}])assert.ok(readiness({...fixture,...patch}).length)
})

test('Postgres catalog replaces the separate notebook credentials',()=>{
 const env={...fixture,VERCEL_ENV:'production',OVR_CATALOG_STORE:'postgres',OVR_DB_SCHEMA:'ovr_label',OPEN_NOTEBOOK_URL:'',OPEN_NOTEBOOK_PASSWORD:''}
 assert.deepEqual(readiness(env),[])
 assert.ok(readiness({...env,OVR_DB_SCHEMA:'ovr_review'}).includes('OVR_DB_SCHEMA'))
})
