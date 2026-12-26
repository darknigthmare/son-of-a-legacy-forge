// Optional smoke test on a fresh, touch-enabled Chrome context.
'use strict';
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright-core');
const url = new URL(process.argv[2] || 'http://127.0.0.1:48761/');
assert(['http://127.0.0.1','http://localhost','https://son-of-a-legacy-forge.vercel.app'].includes(url.protocol+'//'+url.hostname));

async function test(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (!r.ok() && r.status()!==304) errors.push(r.url()+' '+r.status()); });
  const tap = selector => page.locator(selector).first().tap();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem(LF.storage.key)));
  const size = async () => {
    const metrics = await page.evaluate(() => {
      const canvas=document.querySelector('#gameCanvas').getBoundingClientRect();
      const controls=[...document.querySelectorAll('.pause-button,.touch-actions button,.touch-stick')];
      return { w:innerWidth,h:innerHeight,ratio:canvas.width/canvas.height,
        accessible:controls.filter(el=>{
          const rect=el.getBoundingClientRect();
          return rect.width>=44 && rect.height>=44 && rect.top>=0 && rect.bottom<=innerHeight &&
            el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
        }).length };
    });
    console.log('Commandes tactiles',metrics);
    assert.equal(metrics.accessible,7);
    assert.ok(Math.abs(metrics.ratio-16/9)<.02);
  };
  await page.goto(url.href);
  assert.equal(await page.evaluate(()=>LF.VERSION),require('../package.json').version);
  await tap('.start');
  await tap('.origin-card');
  await page.reload();
  await tap('.menu-continue');
  assert.equal((await saved()).activeDraft.parentA.id,'pyra');
  await tap('.origin-card:nth-child(2)');
  await tap('.fusion-next');
  await tap('.education-card');
  await page.reload();
  await tap('.menu-continue');
  assert.equal((await saved()).activeDraft.education.mentor,'parentA');
  for(const index of [2,3]) await tap('.education-group:nth-child('+index+') .education-card');
  await tap('.education-forge');
  await tap('.start-run');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.wave===1);
  const initial=(await saved()).activeRun;
  await size();
  await tap('[data-action="a"]');
  assert.ok(await page.evaluate(()=>legacyForgeApp.activeGame.player.cooldowns.a>0));
  await tap('[data-action="fusion"]');
  assert.ok(await page.evaluate(()=>legacyForgeApp.activeGame.player.cooldowns.fusion>0));
  await page.setViewportSize({width:844,height:390});
  await size();
  await tap('.pause-button');
  await tap('.return-menu');
  await tap('.modal-confirm');
  await page.reload();
  await tap('.menu-continue');
  assert.equal((await saved()).activeRun.id,initial.id);
  assert.equal(await page.evaluate(()=>legacyForgeApp.activeGame.wave),1);
  await tap('.pause-button');
  await tap('.abandon');
  await tap('.modal-confirm');
  await tap('.result-actions .menu');
  const end=await saved();
  assert.equal(end.statistics.defeats,1);
  assert.equal(end.dynasty[0].id,initial.childId);
  assert.equal(end.activeRun,null);
  await tap('.menu-codex');
  assert.equal(await page.locator('.codex-goals strong').first().textContent(),'1 / 78');
  assert.deepEqual(errors,[]);
  console.log('OK',url.href,initial.id,initial.childId,end.essence);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    console.log('Chrome',browser.version());
    const context=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
    const page=await context.newPage();
    page.setDefaultTimeout(25000);
    await test(page);
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
