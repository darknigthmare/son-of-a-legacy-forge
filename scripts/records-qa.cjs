// Le pilote utilise le vrai moteur sur des profils locaux jetables. Temps et dégâts sont contrôlés.
'use strict';
const { chromium, devices } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const target = new URL(process.argv[2] || 'http://127.0.0.1:48812/', pathToFileURL(path.resolve('index.html')));
assert((target.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(target.hostname)) ||
  (target.protocol === 'file:' && !target.hostname));

async function inspect(browser, mobile) {
  const view = mobile ? { ...devices['Pixel 7'], deviceScaleFactor: 1, viewport: { width: 390, height: 740 } } :
    { viewport: { width: 1440, height: 960 } };
  const ctx = await browser.newContext({ ...view, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  page.setDefaultTimeout(14000);
  const act = selector => mobile ? page.locator(selector).tap() : page.locator(selector).click();
  const boards = () => page.evaluate(() => LF.storage.data.progression.relays);
  const fit = async () => {
    const overflow = await page.evaluate(() => [...document.querySelectorAll('main, .modal-card, .records-duels, .records-recent')]
      .map(e => e.scrollWidth - e.clientWidth));
    assert.ok(overflow.every(n => n <= 1), overflow.join('/'));
  };
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await act('.skip-tour');
  const before = await page.evaluate(() => {
    LF.storage.data.statistics.bossesDefeated = LF.REALMS.map(r => r.boss.name);
    if (!LF.storage.save()) throw LF.storage.lastError;
    return LF.storage.export();
  });
  await act('.menu-academy');
  await act('.records-open');
  assert.match(await page.locator('.relay-records').innerText(), /Termine un relais/);
  await act('.records-close');
  await act('[data-guardian=warden]');
  await page.selectOption('.academy-lesson', 'relay');
  await page.selectOption('.relay-second', 'maw');
  await page.selectOption('.relay-third', 'progenitor');
  await page.selectOption('.relay-gear', 'boots');
  await act('.academy-start');
  async function duel(id, time, hit, defeat = false) {
    await page.waitForFunction(id => window.legacyForgeApp?.activeGame?.guardian?.id === id, id);
    const gear = await page.evaluate(({ time, hit, defeat }) => {
      const game = legacyForgeApp.activeGame;
      game.time = time;
      game.player.phaseChance = 0;
      if (hit) game.damagePlayer(hit, game.boss);
      if (!defeat) game.damageEnemy(game.boss, 1e7);
      return game.child.gear;
    }, { time, hit, defeat });
    assert.equal(gear, 'boots');
    await page.waitForSelector('.relay-report');
  }
  async function win(times, hits) {
    for (const [i, id] of ['warden', 'maw', 'progenitor'].entries()) {
      if (i) await act('.relay-next');
      await duel(id, times[i], hits[i]);
    }
  }
  await win([15.76, 19.65, 27.53], [9, 15, 11]);
  assert.match(await page.locator('.records-saved').innerText(), /Premier essai/);
  await act('.academy-retry');
  await win([12.42, 20.25, 24.36], [0, 9, 7]);
  assert.match(await page.locator('.records-saved').innerText(), /Nouveau record/);
  await act('.relay-reverse');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === LF.storage.key) {
        Storage.prototype.setItem = write;
        throw new DOMException('QA', 'QuotaExceededError');
      }
      write.call(this, key, value);
    };
  });
  await duel('progenitor', 16.8, 100000, true);
  await page.waitForSelector('.records-retry');
  assert.equal((await boards()).length, 1);
  await act('.records-retry');
  await page.waitForSelector('.records-open');
  assert.equal((await boards()).length, 2);
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal((await boards())[1].attempts, 2);
  await act('.menu-academy');
  await act('.records-open');
  assert.equal(await page.locator('.records-route option').count(), 2);
  await page.selectOption('.records-route', '1');
  await page.waitForTimeout(500);
  assert.equal(await page.locator('.records-duels li').count(), 3);
  assert.equal(await page.locator('.records-recent li').count(), 2);
  assert.match(await page.locator('.records-banner').innerText(), /57,03 s/);
  assert.match(await page.locator('.records-duels').innerText(), /3,34 s de moins/);
  await fit();
  if (process.env.LEGACY_FORGE_FOLDER) await page.screenshot({
    path: path.join(process.env.LEGACY_FORGE_FOLDER, (mobile ? 'm-' : '') + 'records.jpg'), quality: 93
  });
  if (mobile) {
    for (const [width, height] of [[844, 390], [320, 600], [390, 740]]) {
      await page.setViewportSize({ width, height });
      await fit();
    }
  } else {
    await page.keyboard.press('Escape');
    await page.waitForSelector('.relay-records', { state: 'detached' });
    assert.equal(await page.locator('.records-open').evaluate(e => document.activeElement === e), true);
    await act('.records-open');
    await page.selectOption('.records-route', '1');
  }
  await act('.records-replay');
  await duel('warden', 9.5, 100000, true);
  assert.equal((await boards())[0].attempts, 3);
  assert.equal((await boards())[0].wins, 2);
  assert.match(await page.locator('.records-saved').innerText(), /57,03 s/);
  await act('.academy-back');
  assert.match(await page.locator('.records-goal').innerText(), /57,03 s/);
  await page.selectOption('.relay-gear', 'seal');
  assert.match(await page.locator('.records-goal').innerText(), /Premier essai/);
  const current = JSON.parse(await page.evaluate(() => LF.storage.export()));
  const initial = JSON.parse(before);
  delete current.progression.relays;
  for (const key of ['updatedAt', 'revision']) delete current[key], delete initial[key];
  assert.deepEqual(current, initial);
  assert.deepEqual(errors, []);
  console.log(mobile ? 'Tactile' : 'Bureau', 'Deux victoires, deux défaites, saturation, réessai, rechargement, palmarès et équipement vérifiés');
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    console.log(browser.version(), target.href);
    if (!process.argv.includes('--mobile')) await inspect(browser, false);
    if (!process.argv.includes('--desktop')) await inspect(browser, true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
