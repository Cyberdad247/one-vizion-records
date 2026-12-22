import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.TEST_URL||'http://127.0.0.1:3124'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']})
try{
const page=await browser.newPage()
page.setDefaultTimeout(5000)
page.on('pageerror',e=>console.error(e.message))
await page.goto(base)
for(const width of [1440,390,320]){
 await page.setViewportSize({width,height:900})
 await page.evaluate(()=>document.fonts.ready)
 if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+'.png'})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
await page.click('[aria-label="Open menu"]')
await page.click('[aria-label="Close menu"]')
await page.click('[aria-label="Open menu"]')
if(await page.locator(".ov-guide-link").isVisible()){
 await page.click(".ov-guide-link")
 await page.click('[aria-label="Close the site guide"]')
}else await page.keyboard.press("Escape")
await page.click('[aria-label="Next sleeve"]')
await page.click('.ov-object')
await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>0)
await page.click('[aria-label="Close preview"]')
await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
await page.context().setOffline(true)
await page.goto(base+'/academy')
assert.match(await page.title(),/Offline/)
await page.context().setOffline(false)
const xml=await (await fetch(base+'/sitemap.xml')).text()
const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
assert(urls.length>=10)
for(const url of urls){
 const path=new URL(url).pathname
 assert(!/^\/(admin|members|api|login|venue)/.test(path))
 const res=await fetch(base+path)
 const html=await res.text()
 const canonical=html.match(/rel="canonical" href="([^"]+)"/)?.[1]
 console.log(path,res.status,canonical)
 assert.equal(new URL(canonical).href,url)
 for(const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1])
 assert(res.ok)
}
}finally{await browser.close()}
