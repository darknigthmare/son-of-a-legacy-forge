// Profils jetables Chrome et WebKit. Les gestes émulés ne valident pas deux appareils physiques.
'use strict';
const { chromium, webkit, devices } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const target = new URL(process.argv[2] || 'http://127.0.0.1:48813/', pathToFileURL(path.resolve('index.html')));
assert((target.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(target.hostname)) ||
  (target.protocol === 'file:' && !target.hostname));
const folder = process.env.LEGACY_FORGE_FOLDER;
const long = process.argv.includes('--long');
const fast = process.argv.includes('--fast');
const chromeOnly = process.argv.includes('--chrome-only');
if (folder) fs.mkdirSync(folder, {recursive:true});

async function examine(kit, previous) {
  const browser = kit && !chromeOnly ? await webkit.launch({headless:true, executablePath:process.env.WEBKIT_PATH || undefined}) :
    await chromium.launch({channel:'chrome',headless:true});
  try {
    const device = kit ? 'iPhone 13' : 'Pixel 7';
    const context = await browser.newContext({...devices[device], deviceScaleFactor:1});
    const page = await context.newPage(), errors = [];
    const tap = selector => page.locator(selector).first().tap();
    const saved = () => page.evaluate(() => localStorage.getItem(LF.storage.key));
    const text = selector => page.locator(selector).innerText();
    const fits = async () => {
      const differences = await page.locator('.device-page, .device-panel, .device-table, main').evaluateAll(nodes =>
        nodes.map(n => n.scrollWidth - n.clientWidth));
      assert.ok(differences.every(v => v <= 1), 'Débordement sur ' + device + ' ' + differences);
    };
    page.on('pageerror', err => { errors.push(err.message); console.error(err.message); });
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.setDefaultTimeout(90000);
    console.log(device, kit && !chromeOnly ? 'WebKit' : 'Chrome', browser.version(), long ? '600 s' : '30 s', fast ? 'simulation accélérée' : 'temps réel');
    await page.goto(target.href, {waitUntil:'domcontentloaded'});
    await tap('.skip-tour');
    assert.equal(await page.evaluate(() => LF.VERSION), require('../package.json').version);
    const save = await page.evaluate(raw => {
      if (raw) {
        LF.storage.import(raw);
        legacyForgeApp.applySettings();
      } else {
        const child = LF.bench.build(0, 3);
        LF.storage.addOrUpdateHeir(child, {victory:false, score:110, kills:3, damage:30, damageTaken:15, maxCombo:1,
          level:1, time:7, realm:0, wave:1, bosses:[], essence:14, accuracy:75});
      }
      return LF.storage.export();
    }, previous?.save);
    assert.equal(JSON.parse(save).dynasty.length, 1);
    const initial = await saved();
    // L’API du presse-papiers peut être refusée. Le champ manuel conserve le relevé.
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:undefined}));
    await tap('.menu-settings');
    await tap('.device-open');
    await tap('.device-fx');
    await tap('.device-voice');
    assert.match(await text('.device-status'), /affichés/);
    await fits();
    await tap(long ? '.device-long' : '.device-start');
    console.log(device, 'début du diagnostic');
    await page.waitForFunction(() => legacyForgeApp.activeGame?.measure?.layouts.size > 0);
    if (!kit) {
      const cdp = await context.newCDPSession(page);
      const points = [];
      for (const selector of ['.touch-stick','[data-action=basic]']) {
        const box = await page.locator(selector).boundingBox();
        points.push({x:box.x + box.width/2 + (points.length ? 0 : 20), y:box.y + box.height/2, id:points.length + 1});
        await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:points});
      }
      await page.waitForFunction(() => legacyForgeApp.activeGame.measure.multitouch);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else await tap('[data-action=basic]');
    for (const key of ['a','b','fusion','dash']) await tap('[data-action=' + key + ']');
    assert.ok(await page.evaluate(() => legacyForgeApp.activeGame.stats.shots >= 1));
    await page.setViewportSize({width:844, height:390});
    await page.waitForFunction(() => legacyForgeApp.activeGame.measure.turns >= 1);
    await tap('.pause-button');
    await tap('.device-resume');
    console.log(device, 'reprise');
    if (fast) await page.evaluate(() => {
      const g = legacyForgeApp.activeGame;
      const update = g.update.bind(g);
      g.update = () => { for (let i=0; i<60 && !g.ended; i++) update(1/30); };
    });
    await page.waitForSelector('.device-report', {timeout:long ? 2500000 : 300000});
    console.log(device, 'bilan');
    await page.setViewportSize({width:390,height:844});
    await fits();
    const report = await text('.device-readings');
    assert.equal(report.match(/7\/7 cibles visibles/g)?.length, 2);
    assert.match(report, /terminée/);
    if (long) assert.match(report, /Dernière minute/);
    for (let i=1;i<=4;i++) assert.equal(await page.locator('.device-check-' + i).inputValue(), 'Non vérifié');
    await page.locator('.device-check-0').selectOption({index:kit ? 4 : 3});
    await tap('.device-code');
    const code = await page.locator('.device-manual').inputValue();
    const d = await page.evaluate(raw => LF.device.decodeReport(raw), code);
    assert.deepEqual(d.manual, [kit ? 4 : 3, 0, 0, 0, 0]);
    assert.ok(d.portrait && d.landscape && (kit || d.duo) && d.cleared);
    console.log(device, 'images', d.frames, 'appuis', d.commands, 'duo', d.duo, 'début/fin', d.first, d.last);
    assert.equal(await saved(), initial);
    if (previous) {
      await tap('.device-pair summary');
      await page.fill('.device-B', 'REP1-invalide');
      await tap('.device-compare');
      assert.match(await text('.device-code-status'), /invalide/);
      await page.fill('.device-B', previous.code);
      await tap('.device-compare');
      assert.match(await text('.device-comparison h3'), /concordants/);
      await fits();
      await tap('.device-repeat');
      await tap('.device-pair summary');
      await page.fill('.device-A', previous.code);
      await page.fill('.device-B', code);
      await tap('.device-compare');
      assert.match(await text('.device-comparison h3'), /concordants/);
      assert.match(await text('.device-table'), /Android émulé/);
      assert.match(await text('.device-table'), /iPhone émulé/);
      assert.match(await text('.device-table'), /Non vérifié/);
      await fits();
      if (folder) {
        await page.waitForTimeout(500);
        await page.locator('.device-comparison').screenshot({path:path.join(folder,chromeOnly?'mobile-chrome.jpg':fast?'mobile-fast.jpg':'mobile.jpg'),quality:92});
      }
      await page.setViewportSize({width:320,height:600});
      await fits();
      console.log('REP1 · réimportation, rejet invalide, comparaison des deux codes, 320 px et contrôles manuels');
    }
    await tap('.device-menu');
    assert.equal(await saved(), initial);
    assert.deepEqual(errors, []);
    return {save, code};
  } finally { await browser.close(); }
}

(async () => {
  const pixel = await examine(false);
  await examine(true, pixel);
})().catch(err => {console.error(err); process.exitCode = 1;});
