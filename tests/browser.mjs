// Isolated static fixtures. No account, external API or payment provider required.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { once } from 'node:events';

const types = {'.js':'text/javascript','.webmanifest':'application/manifest+json','.html':'text/html','.png':'image/png'};
const server = createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname;
  if (path === '/api/club/tips') {
    res.writeHead(200,{'Content-Type':'application/json'}).end('{"available":false}');
    return;
  }
  if (/^\/[a-z0-9_/-]+\.(js|html|png|webmanifest)$/i.test(path)) {
    try {
      const data = await readFile(new URL('../public'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(path)]}).end(data);
      return;
    } catch { /* missing fixture */ }
  }
  res.writeHead(404).end();
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const base = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  for (const viewport of [{width:390,height:844},{width:1366,height:768}]) {
    const context = await browser.newContext({viewport});
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/booth/index.html?app=1');
    const ack = page.locator('#photoAck'), proceed = page.locator('#photoContinue');
    await ack.waitFor();
    assert.ok(await proceed.isDisabled());
    await ack.check();
    assert.ok(await proceed.isEnabled());
    await ack.uncheck();
    assert.ok(await proceed.isDisabled());
    await page.locator('#offlineStatus').filter({hasText:'ready offline'}).waitFor();
    await page.goto(base+'/club.html#tips');
    await page.locator('#tipNote').filter({hasText:'unavailable'}).waitFor();
    assert.ok(await page.locator('#pay').isDisabled());
    await page.locator('nav a[href="#learn"]').click();
    assert.equal(await page.locator('#lessons details').count(),12);
    await page.locator('#lessons summary').first().click();
    await page.locator('#lessons input').first().check();
    await context.setOffline(true);
    await page.reload();
    await page.locator('#count').filter({hasText:'1 / 12'}).waitFor();
    await page.locator('nav a[href="#shop"]').click();
    await page.locator('#drops canvas').first().waitFor();
    assert.equal(await page.locator('#drops canvas').count(),4);
    await page.goto(base+'/booth/index.html?app=1');
    await ack.waitFor();
    assert.ok(await proceed.isDisabled());
    assert.deepEqual(errors,[]);
    console.log('Passed online and offline at',viewport.width);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
}
