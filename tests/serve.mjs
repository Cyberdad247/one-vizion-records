import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
const host='127.0.0.1'
const portProbe=createServer().listen(0,host)
await once(portProbe,'listening')
const port=portProbe.address().port
await new Promise(resolve=>portProbe.close(resolve))
const base='http://'+host+':'+port
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port),'-H',host],{stdio:'inherit'})
const stop=()=>server.kill('SIGTERM')
process.once('exit',stop)
try{
 const deadline=Date.now()+30000
 while(true){
  if(server.exitCode!==null||Date.now()>deadline)throw Error('Local production server failed to start')
  const res=await fetch(base+'/api/health',{signal:AbortSignal.timeout(1500)}).catch(()=>null)
  if(res?.ok)break
  await delay(200)
 }
 const test=spawn(process.execPath,['tests/label.mjs'],{stdio:'inherit',env:{...process.env,TEST_URL:base},timeout:150000})
 const [code]=await once(test,'exit')
 assert.equal(code,0,'Production browser checks failed')
}finally{stop()}
