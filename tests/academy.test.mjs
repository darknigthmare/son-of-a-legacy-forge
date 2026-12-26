import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

function session() {
  const rt = createRuntime({ arena: true });
  const { storage, academy } = rt.LF;
  storage.load();
  const hero = makeChild(rt, 'ACADEMIE');
  const reports = [];
  function launch(id, lesson = 'duel', slow = false) {
    const game = academy.create(makeCanvas(), hero, emptyHud(), { id, lesson, slow }, {
      onCheckpoint: () => assert.fail('L’Académie ne doit jamais écrire de point de reprise.'),
      onEnd: result => reports.push(result)
    });
    game.start();
    return game;
  }
  return { ...rt, hero, reports, storage, academy, launch };
}
function advance(game, count) {
  for (let i = 0; i < count && !game.ended; i++) game.update(1 / 60);
}

test('Rencontres de campagne enregistrées avec le point de reprise et conservées après une défaite', () => {
  const rt = session();
  const { academy, storage, LF, hero, launch } = rt;
  const game = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  assert.equal(academy.unlocked().size, 0);
  assert.throws(() => launch('warden'), /indisponible/);
  assert.throws(() => launch('constructor'), /indisponible/);
  assert.ok(storage.setDraft(intoRuntime(rt, { mode: 'campaign', child: hero, seed: hero.seed })));
  game.wave = 3;
  assert.ok(storage.setActiveRun(game.exportCheckpoint()));
  assert.equal(academy.unlocked().size, 0);
  game.wave = 4;
  const point = game.exportCheckpoint('wave-start');
  rt.localStorage.failWrites = true;
  assert.equal(storage.setActiveRun(point), false);
  assert.equal(academy.unlocked().size, 0);
  rt.localStorage.failWrites = false;
  assert.ok(storage.setActiveRun(point));
  assert.ok(storage.setActiveRun(point));
  assert.deepEqual(plain(storage.data.progression.unlockedFeatures), ['academy_warden']);
  assert.ok(storage.completeRun(hero, makeResult(rt, { realm: 0, wave: 4 })));
  storage.load();
  assert.deepEqual([...academy.unlocked()], ['warden']);
  assert.throws(() => launch('warden', 'constructor'), /indisponible/);
  assert.equal(launch('warden').boss.bossType, 'warden');
});

test('Le passage secret ne révèle rien avant de choisir de le franchir', () => {
  const rt = session();
  const { storage, LF, hero, academy } = rt;
  const legend = storage.addOrUpdateHeir(hero, makeResult(rt, { victory: true }));
  const lost = new LF.LostGame(makeCanvas(), legend, emptyHud(), {
    onCheckpoint: state => assert.ok(storage.setExpedition(state))
  });
  lost.start();
  lost.wave = 3;
  lost.waveActive = lost.attuned = true;
  lost.checkWaveClear();
  assert.equal(lost.stage, 'gate');
  assert.equal(academy.unlocked().has('orchid'), false);
  lost.chooseRoute('secret');
  assert.equal(academy.unlocked().has('orchid'), true);
  // Une expédition 1.5 avait le point de reprise sans identifiant de rencontre.
  storage.data.progression.unlockedFeatures = [];
  assert.ok(storage.save());
  storage.load();
  assert.equal(academy.unlocked().has('orchid'), true);
  assert.ok(storage.finishExpedition(lost.runId));
  storage.load();
  assert.equal(academy.unlocked().has('orchid'), true);
  assert.equal(academy.unlocked().has('silk'), false);
  assert.deepEqual(plain(storage.data.progression.expansion.secrets), []);
});

test('Archives 1.5, vagues atteintes, bilan des royaumes et secret confirmé', () => {
  const rt = session();
  const { storage, academy, hero, LF } = rt;
  storage.addOrUpdateHeir(hero, makeResult(rt, { realm: 1, wave: 4 }));
  storage.data.statistics.bossesDefeated.push(LF.REALMS[0].boss.name);
  storage.data.progression.expansion.best = 7;
  storage.data.progression.expansion.secrets.push('orchid');
  const before = storage.export();
  assert.deepEqual([...academy.unlocked()], ['warden', 'maw', 'silk', 'orchid']);
  assert.equal(before, storage.export());
  storage.data.progression.expansion.best = 12;
  assert.equal(academy.unlocked().has('orbit'), true);
  assert.equal(academy.unlocked().has('levy'), false);
});

test('Les deux points de reprise et le brouillon survivent au duel, au décès et à la fermeture', () => {
  const rt = session();
  const { storage, LF, hero, launch, timers, reports, localStorage } = rt;
  const legend = storage.addOrUpdateHeir(makeChild(rt, 'COPIE'), makeResult(rt, { victory: true }));
  const lost = new LF.LostGame(makeCanvas(), legend, emptyHud(), { onCheckpoint: p => storage.setExpedition(p) });
  lost.start();
  lost.startWave();
  const main = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  assert.ok(storage.setDraft(intoRuntime(rt, { mode: 'campaign', child: hero, seed: hero.seed })));
  main.wave = 4;
  assert.ok(storage.setActiveRun(main.exportCheckpoint('wave-start')));
  const before = storage.export();
  const disk = localStorage.getItem(storage.key);
  const a = launch('warden');
  assert.notEqual(a.child, hero);
  a.damagePlayer(1e8, a.boss);
  a.end(true);
  timers.runAll();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].victory, false);
  assert.equal(reports[0].hits, 1);
  assert.equal(reports[0].lostHP, a.player.maxHp);
  const b = launch('warden');
  b.damageEnemy(b.boss, 1e8);
  b.stop();
  timers.runAll();
  assert.equal(reports.length, 1);
  assert.equal(b.boundEvents.length, 0);
  assert.equal(storage.export(), before);
  assert.equal(localStorage.getItem(storage.key), disk);
  storage.load();
  assert.equal(storage.data.activeRun.childId, hero.id);
  assert.equal(storage.data.activeExpedition.childId, legend.id);
});

test('Ralenti, pause et comptage des esquives et des pertes après protection', () => {
  const rt = session();
  rt.academy.record(rt.storage.data, { realmIndex: 0, wave: 4 });
  const game = rt.launch('warden', 'salvos', true);
  advance(game, 60);
  assert.ok(Math.abs(game.time - .7) < 1e-8);
  const before = game.time;
  game.setPaused(true);
  advance(game, 240);
  assert.equal(game.time, before);
  assert.equal(game.salvos, 0);
  game.setPaused(false);
  game.dash();
  game.dash();
  game.damagePlayer(999, game.boss);
  assert.equal(game.hitsTaken, 0);
  assert.equal(game.dashes, 1);
  game.player.dashTimer = game.player.invuln = game.player.phaseChance = 0;
  game.damagePlayer(10, game.boss);
  game.damagePlayer(10, game.boss);
  assert.equal(game.hitsTaken, 1);
  assert.ok(game.lostHP > 0 && game.lostHP <= 10);
});

test('Un ancien point de reprise conserve la rencontre même après abandon', () => {
  const { LF, hero, academy, storage } = session();
  const main = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  main.wave = 4;
  assert.ok(storage.setActiveRun(main.exportCheckpoint('wave-start')));
  storage.data.progression.unlockedFeatures = [];
  assert.ok(storage.save());
  storage.load();
  assert.equal(academy.unlocked().has('warden'), true);
  assert.ok(storage.clearRunAndDraft());
  storage.load();
  assert.equal(storage.data.activeRun, null);
  assert.equal(academy.unlocked().has('warden'), true);
});

test('Le rang du bilan dépend des blessures et exige une réussite', () => {
  const { academy } = session();
  assert.match(academy.rank({ victory: true, hits: 0 }), /^Or /);
  for (const hits of [1, 2]) assert.match(academy.rank({ victory: true, hits }), /^Argent /);
  assert.match(academy.rank({ victory: true, hits: 3 }), /^Bronze /);
  assert.equal(academy.rank({ victory: false, hits: 1 }), 'À reprendre');
});

const guardians = ['warden', 'maw', 'progenitor', 'silk', 'orchid', 'tide', 'levy', 'orbit'];
for (const id of guardians) {
  test('Duel · ' + id + ' · IA, victoire unique, aucune progression de campagne', () => {
    const { LF, storage, reports, launch, timers } = session();
    storage.data.progression.unlockedFeatures.push('academy_' + id);
    const before = storage.export();
    const game = launch(id);
    const lost = guardians.indexOf(id) >= 3;
    assert.equal(game instanceof LF.LostGame, lost);
    assert.ok(game.callbacks.academy);
    assert.equal(game.callbacks.onCheckpoint, undefined);
    assert.equal(game.boss.bossType, id);
    assert.equal(game.spawnQueue.length, 0);
    advance(game, 146);
    assert.equal(game.salvos, 1);
    assert.equal(game.weather.index, (lost ? 3 : 0) + game.realmIndex);
    game.damageEnemy(game.boss, 1e8);
    assert.equal(game.ended, true);
    assert.equal(game.player.level, 1);
    game.end(false);
    timers.runAll();
    assert.equal(reports.length, 1);
    assert.equal(reports[0].victory, true);
    assert.equal(reports[0].damage, game.startHp);
    assert.equal('essence' in reports[0], false);
    assert.equal(storage.export(), before);
    game.stop();
  });

  test('Salves · ' + id + ' · ouverture, variante avancée et résolution des derniers tirs', () => {
    const { storage, reports, launch, timers } = session();
    storage.data.progression.unlockedFeatures.push('academy_' + id);
    for (const lesson of ['salvos', 'advanced']) {
      const game = launch(id, lesson);
      const boss = game.boss;
      const advanced = lesson === 'advanced';
      game.player.invuln = 60;
      const hp = boss.hp;
      game.damageEnemy(boss, 1e8);
      assert.equal(boss.hp, hp);
      if (game.guardian.lost) {
        assert.equal(game.prepare(boss).fierce, advanced);
        assert.equal(Boolean(game.secret), ['orchid','levy'].includes(id));
      } else if (id === 'warden') assert.equal(game.player.x !== game.width / 2, advanced);
      else if (id === 'maw') assert.equal(boss.summonTimer < 2, advanced);
      else assert.equal(boss.teleportTimer < 2, advanced);
      advance(game, 7 * 60);
      assert.ok(game.salvos > 1);
      assert.equal(game.ended, false);
      for (let n = 0; n < 720 && !game.finishAt; n++) game.update(1 / 60);
      assert.equal(game.salvos, 5);
      assert.equal(game.ended, false);
      advance(game, 60);
      assert.equal(game.ended, false);
      advance(game, 330);
      assert.equal(game.ended, true);
      timers.runAll();
      const last = reports.at(-1);
      assert.equal(last.victory, true);
      assert.equal(last.salvos, 5);
      assert.equal(last.hits, 0);
      assert.ok(last.time >= game.finishAt);
      assert.deepEqual(plain(storage.data.progression.expansion.secrets), []);
      game.stop();
    }
  });
}
