// Optional assisted campaign test. Use Chrome and playwright-core on NODE_PATH.
// node scripts/browser-qa.cjs [index.html | PLAY_SON_OF_A_LEGACY_FORGE.html | http://127.0.0.1:PORT/]
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const target = new URL(process.argv[2] || 'index.html', pathToFileURL(path.resolve(__dirname, '../index.html')));
assert((target.protocol === 'file:' && !target.hostname)
  || (target.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)),
'Cette simulation assistée est limitée aux fichiers locaux et aux serveurs sur la boucle locale.');

async function campaign(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('favicon.ico')) errors.push(message.text());
  });
  const click = selector => page.locator(selector).click();
  const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem(window.LF.storage.key)));
  const selectParent = name => page.locator('.origin-card').filter({ hasText: name }).click();
  async function forge(seed) {
    await click('.fusion-next');
    const groups = page.locator('.education-group');
    for (const [i, choice] of [0, 2, 0].entries()) await groups.nth(i).locator('.education-card').nth(choice).click();
    await page.locator('#seedInput').fill(seed);
    await click('.education-forge');
    await page.locator('.start-run').waitFor();
    const child = (await readSave()).activeDraft.child;
    assert.equal(child.seed, seed);
    assert.equal(await page.locator('.child-name').textContent(), child.name);
    return child;
  }

  await page.goto(target.href);
  const version = await page.evaluate(() => window.LF.VERSION);
  assert.equal(version, require('../package.json').version, 'La cible ne contient pas la version courante du jeu');
  await click('#modalLayer .start');
  assert.equal(await page.locator('.origin-card').count(), 12);
  await selectParent('Pyra');
  const double = process.argv.includes('--double');
  await selectParent(double ? 'Pyra' : 'Nyx');
  const first = await forge('QA-CHROME-1');
  assert.equal(first.generation, 1);
  assert.equal(first.parents.b.id,double?'pyra':'nyx');
  assert.equal((await readSave()).essence, 0);
  await page.mouse.move(1, 1);
  await page.locator('.start-run').press('Enter');
  const initial = (await readSave()).activeRun;
  assert.equal(initial.childId, first.id);
  assert.equal(initial.reason, 'realm-entry');
  assert.equal(initial.realmIndex, 0);

  // The actual arena drives spawns, shots, collisions, rewards and transitions.
  // Only damage, HP and the number of simulation steps per frame are assisted.
  await page.evaluate(() => {
    const { player } = window.legacyForgeApp.activeGame;
    player.maxHp = player.hp = 100000;
    player.damage = 5000;
  });
  await page.keyboard.down('j');
  console.log('Campagne démarrée', first.name, initial.id);
  const chapters = [];
  const waves = [];
  const upgrades = [];
  let resumed = false;
  let replayedBoss = false;
  const bosses = ['GARDIEN NULL', 'LA GUEULE COMPOSITE', 'LE PROGÉNITEUR'];
  for (let batch = 0; batch < 120; batch++) {
    const state = await page.evaluate(() => {
      const game = window.legacyForgeApp.activeGame;
      if (!game) return { finished: true };
      const startWave = game.wave;
      // Preserve the normal simulation timestep and stop at every wave or prompt.
      for (let i = 0; i < 180 && !game.paused && !game.ended && game.wave === startWave; i++) {
        game.update(1 / 60);
        game.runTime += 1 / 60;
      }
      return {
        finished: game.ended, realm: game.realmIndex, wave: game.wave,
        prompt: game.currentUpgrade?.reason, bosses: game.stats.bosses, kills: game.stats.kills,
        shots: game.stats.shots, aim: game.mouse.active, pause: game.pauseReason,
        error: window.LF.storage.lastError?.message
      };
    });
    assert.ok(!state.error, state.error);
    if (batch % 20 === 19) console.log('Diagnostic de simulation', state);
    if (state.finished) break;
    if (state.wave > 0) {
      const wave = state.realm * 4 + state.wave;
      if (wave !== waves.at(-1)) {
        const { activeRun } = await readSave();
        assert.equal(activeRun.id, initial.id);
        assert.equal(activeRun.reason, 'wave-start');
        assert.equal(activeRun.realmIndex, state.realm);
        assert.equal(activeRun.wave, state.wave);
        assert.equal(wave, waves.length + 1, 'Une vague a été sautée');
        waves.push(wave);
        console.log('Vague', wave, '· éliminations', state.kills);
      }
    }
    if (state.pause === 'chapter') {
      const expected = state.realm === 0 ? 'engrave' : 'break';
      assert.ok([0,2].includes(state.realm));
      await page.keyboard.up('j');
      await page.locator('.story-option[data-choice="'+expected+'"]').press('Enter');
      chapters.push(expected);
      await page.keyboard.down('j');
      continue;
    }
    if (!state.prompt) continue;
    const cards = page.locator('#modalLayer .upgrade-card');
    assert.equal(await cards.count(), 3);
    // An unconfirmed adaptation belongs to the previous wave. Replay the boss
    // from the stored state and verify its rewards were not banked twice.
    if (!replayedBoss && state.prompt === 'realm' && state.realm === 0) {
      const previous = await readSave();
      assert.equal(previous.activeRun.wave, 4);
      assert.equal(previous.activeRun.stats.bosses.length, 0);
      assert.equal(previous.essence, 0);
      await page.keyboard.up('j');
      await page.reload();
      await page.mouse.move(1, 1);
      await page.locator('.menu-continue').press('Enter');
      const reloaded = (await readSave()).activeRun;
      assert.equal(reloaded.id, initial.id);
      assert.equal(reloaded.wave, 4);
      assert.deepEqual(reloaded.stats, previous.activeRun.stats);
      assert.deepEqual(reloaded.player, previous.activeRun.player);
      replayedBoss = true;
      await page.keyboard.down('j');
      console.log('Reprise avant adaptation, vague 4');
      continue;
    }
    const choice = cards.filter({ hasNotText: 'Division cellulaire' }).first();
    upgrades.push({ reason: state.prompt, name: await choice.locator('strong').textContent() });
    // Keyboard selection leaves the pointer off the canvas so J keeps auto-aim.
    await page.keyboard.up('j');
    await choice.press('Enter');
    if (state.prompt === 'realm' && state.realm === 0) {
      assert.equal(resumed, false);
      const checkpoint = (await readSave()).activeRun;
      assert.equal(checkpoint.reason, 'realm-entry');
      assert.equal(checkpoint.realmIndex, 1);
      assert.equal(checkpoint.wave, 0);
      assert.deepEqual(checkpoint.stats.bosses, bosses.slice(0, 1));
      await page.reload();
      assert.match(await page.locator('.menu-continue').textContent(), /Reprendre la mission/);
      await page.mouse.move(1, 1);
      await page.locator('.menu-continue').press('Enter');
      const restored = await page.evaluate(() => {
        const game = window.legacyForgeApp.activeGame;
        return { realm: game.realmIndex, child: game.child.id, kills: game.stats.kills,
          bosses: game.stats.bosses, level: game.player.level, damage: game.player.damage };
      });
      assert.deepEqual(restored, { realm: 1, child: first.id, kills: checkpoint.stats.kills,
        bosses: checkpoint.stats.bosses, level: checkpoint.player.level, damage: checkpoint.player.damage });
      assert.equal((await readSave()).activeRun.id, initial.id);
      resumed = true;
      console.log('Reprise après rechargement', restored);
    }
    await page.keyboard.down('j');
  }
  await page.keyboard.up('j');
  assert.deepEqual(waves, Array.from({ length: 12 }, (_, i) => i + 1));
  assert.equal(resumed, true);
  assert.equal(replayedBoss, true);
  assert.equal(upgrades.filter(item => item.reason === 'realm').length, 2);
  assert.equal(await page.locator('.result-title').textContent(), 'Dynastie validée');
  if (process.env.LEGACY_FORGE_SCREENSHOT) {
    await page.waitForTimeout(650);
    await page.screenshot({path:process.env.LEGACY_FORGE_SCREENSHOT,quality:90,type:'jpeg'});
  }
  const archive = await readSave();
  assert.equal(archive.activeRun, null);
  assert.equal(archive.activeDraft, null);
  assert.equal(archive.statistics.runs, 1);
  assert.equal(archive.statistics.victories, 1);
  assert.deepEqual(archive.statistics.bossesDefeated, bosses);
  assert.equal(archive.dynasty.length, 1);
  const heir = archive.dynasty[0];
  assert.equal(heir.id, first.id);
  assert.equal(heir.legend, true);
  assert.deepEqual(chapters,['engrave','break']);
  assert.deepEqual(heir.chronicles,['names:engrave','unique:break']);
  assert.equal(heir.runHistory.length, 1);
  const result = heir.runHistory[0];
  assert.equal(result.runId, initial.id);
  assert.equal(result.victory, true);
  assert.deepEqual(result.bosses, bosses);
  assert.equal(result.realm, 2);
  assert.equal(result.wave, 4);
  assert.ok(result.kills > 100 && result.score > 0 && result.accuracy > 0);
  assert.equal(archive.essence, result.essence);
  assert.ok(archive.essence >= 70);
  await click('.result-actions .menu');
  await click('.menu-codex');
  const metrics = await page.locator('.codex-goals strong').allTextContents();
  assert.equal(metrics[0],'1 / 78');
  assert.equal(metrics[2],'3 / 3');
  await click('.codex-back');
  await click('.menu-legacy');
  await page.locator('.legacy-card').filter({ hasText: 'Patrimoine endurant' }).locator('button').click();
  await page.reload();
  const purchased = await readSave();
  assert.equal(purchased.essence, archive.essence - 70);
  assert.equal(purchased.progression.legacy.vitality, 1);
  assert.equal(purchased.progression.totalEssenceSpent, 70);
  await click('.menu-continue');
  await selectParent('Glacia');
  const second = await forge('QA-CHROME-2');
  assert.equal(second.generation, 2);
  assert.equal(second.parents.a.id, first.id);
  assert.equal(second.parents.b.id, 'glacia');
  assert.deepEqual(second.parents.a.chronicles,heir.chronicles);
  assert.match(await page.locator('.trace-list').innerText(),/Sur ma manche/);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ version, assisted: true, waves, chapters, upgrades, resumed, bosses: result.bosses,
    kills: result.kills, score: result.score, essence: archive.essence, afterPurchase: purchased.essence,
    generation: second.generation, errors }, null, 2));
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    console.log('Chrome', browser.version(), target.href);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    await campaign(page);
    await context.close();
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
