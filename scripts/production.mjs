import {pathToFileURL} from 'node:url'

export function readiness(env){
 const issues=[]
 function need(key,validate=v=>v.length>0){
  const value=env[key]?.trim()||''
  if(!value||/placeholder|\.invalid\b/i.test(value)||!validate(value)) issues.push(key)
 }
 const https=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&!['localhost','127.0.0.1'].includes(u.hostname)}catch{return false}}
 need('SITE_URL',v=>https(v)&&new URL(v).pathname==='/')
 need('DATABASE_URL',v=>{try{return ['postgres:','postgresql:'].includes(new URL(v).protocol)&&!!new URL(v).hostname}catch{return false}})
 if(env.VERCEL_ENV==='production'&&env.OVR_DB_SCHEMA!=='ovr_label')issues.push('OVR_DB_SCHEMA')
 need('ADMIN_PASSWORD',v=>v.length>=16)
 need('ADMIN_SESSION_SECRET',v=>v.length>=32)
 need('MEMBERS_ACCESS_CODES',v=>v.split(/[,\n]/).some(c=>c.trim().length>=6))
 need('MEMBERS_SESSION_SECRET',v=>v.length>=32)
 need('MEMBERS_MEDIA_URL',https)
 need('MEMBERS_MEDIA_TOKEN',v=>v.length>=24)
 if(env.OVR_TEST_DB)issues.push('Remove OVR_TEST_DB')
 if(env.ADMIN_SESSION_SECRET&&env.ADMIN_SESSION_SECRET===env.MEMBERS_SESSION_SECRET)issues.push('Use independent session secrets')
 if(env.WEBFLOW_COLLECTION_ID||env.WEBFLOW_API_TOKEN){
  need('WEBFLOW_COLLECTION_ID',v=>/^[a-f0-9]{24}$/i.test(v))
  need('WEBFLOW_API_TOKEN')
 }
 if(env.OVR_CATALOG_STORE!=='postgres'){
  need('OPEN_NOTEBOOK_URL',https)
  need('OPEN_NOTEBOOK_PASSWORD')
 }
 if(env.CLUB_TIPS_ENABLED==='true'){
  for(const n of [1,3,5,10])need('CLUB_TIP_USD_'+n,v=>/^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_-]+$/.test(v)&&!v.includes('/test_'))
 }
 return issues
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const issues=readiness(process.env)
 if(issues.length){console.error('Full launch blocked. Check settings:',issues.join(', '));process.exitCode=1}
 else console.log('Configuration shape passed. Verify live integrations before promotion.')
}
