import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

function prepare() {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  LF.storage.load();
  const child = makeChild(runtime, 'EXPEDITION');
  const legend = LF.storage.addOrUpdateHeir(child, makeResult(runtime, { victory: true, score: 400 }));
  assert.ok(legend?.legend);
  return { runtime, LF, storage: LF.storage, legend };
}

function launch(session, resumeState = null, callbacks = {}) {
  const { LF, legend, storage } = session;
  const game = new LF.LostGame(makeCanvas(), legend, emptyHud(), {
    resumeState, quality: 'low',
    onCheckpoint: point => { game.saved = storage.setExpedition(point); },
    ...callbacks
  });
  game.start();
  assert.ok(game.saved, storage.lastError?.message);
  return game;
}

function advance(game, count = 1) {
  for (let i = 0; i < count; i++) game.update(1 / 60);
}

function restore(session, game) {
  const { storage } = session;
  const before = plain(storage.data.activeExpedition);
  game.stop();
  storage.load();
  const copy = storage.export();
  storage.import(copy);
  assert.deepEqual(plain(storage.data.activeExpedition), before);
  const loaded = launch(session, storage.data.activeExpedition);
  assert.equal(loaded.runId, game.runId);
  assert.equal(loaded.wave, before.wave);
  assert.equal(loaded.realmIndex, before.realmIndex);
  assert.equal(loaded.stage, before.stage);
  assert.deepEqual(plain(loaded.relics), before.relics);
  assert.equal(loaded.player.maxHp, before.player.maxHp);
  assert.equal(loaded.player.abilityCooldownMult, before.player.abilityCooldownMult);
  return loaded;
}

test('schéma 4, migration du son, réglages à zéro et reprise indépendante', () => {
  const { runtime, storage } = prepare();
  const old = plain(storage.data);
  old.schemaVersion = 3;
  delete old.progression.expansion;
  delete old.activeExpedition;
  old.settings = { sound: false, reducedMotion: true };
  runtime.localStorage.setItem(storage.key, JSON.stringify(old));
  storage.load();
  assert.equal(storage.data.schemaVersion, 6);
  assert.equal(storage.data.activeExpedition, null);
  assert.deepEqual(plain(storage.data.settings), { sound: false, quality: 'auto', highContrast: false,
    reducedMotion: true, subtitles: true, musicVolume: 50, voiceVolume: 80, fxVolume: 75 });
  Object.assign(storage.data.settings, { musicVolume: 0, voiceVolume: 0, fxVolume: 0, subtitles: false });
  assert.equal(storage.save(), true);
  storage.load();
  assert.equal(storage.data.settings.musicVolume, 0);
  assert.equal(storage.data.settings.voiceVolume, 0);
  assert.equal(storage.data.settings.fxVolume, 0);
  assert.equal(storage.data.settings.subtitles, false);
  assert.deepEqual(plain(storage.data.progression.expansion), { best: 0, wins: 0, losses: 0, endings: [], secrets: [] });
});

test('la copie de Légende survit au retrait et ne modifie ni le brouillon ni le point de campagne', () => {
  const session = prepare();
  const { storage, runtime, LF, legend } = session;
  const ordinary = makeChild(runtime, 'CAMPAGNE');
  const main = new LF.ArenaGame(makeCanvas(), ordinary, emptyHud());
  assert.equal(storage.setDraft(intoRuntime(runtime, { seed: ordinary.seed, mode: 'campaign', child: ordinary })), true);
  assert.equal(storage.setActiveRun(main.exportCheckpoint('manual')), true);
  const run = plain(storage.data.activeRun);
  const draft = plain(storage.data.activeDraft);
  const game = launch(session);
  game.startWave();
  assert.equal(storage.removeHeir(legend.id), true);
  const next = restore(session, game);
  assert.equal(storage.data.activeExpedition.child.name, legend.name);
  assert.equal(storage.finishExpedition(next.runId), true);
  assert.equal(storage.data.progression.expansion.losses, 1);
  assert.deepEqual(plain(storage.data.activeRun), run);
  assert.deepEqual(plain(storage.data.activeDraft), draft);
  assert.equal(storage.data.dynasty.length, 0);
});

test('sceau de verre, charge continue requise, pause et refus de la branche secrète', () => {
  const session = prepare();
  const game = launch(session);
  game.startWave();
  const seal = game.seal;
  Object.assign(game.player, seal);
  advance(game, 40);
  assert.equal(game.attuned, false);
  game.player.x += 120;
  advance(game, 2);
  assert.equal(game.charge, 0);
  Object.assign(game.player, seal);
  advance(game, 28);
  const held = game.charge;
  game.setPaused(true);
  advance(game, 60);
  assert.equal(game.charge, held);
  game.setPaused(false);
  advance(game, 28);
  assert.equal(game.attuned, true);
  game.wave = 3;
  game.spawnQueue.length = game.enemies.length = 0;
  game.checkWaveClear();
  assert.equal(game.stage, 'gate');
  assert.equal(game.paused, true);
  assert.equal(game.chooseRoute('bogus'), false);
  assert.equal(game.chooseRoute('skip'), true);
  assert.equal(game.boss.bossType, 'silk');
  assert.equal(game.wave, 4);
  assert.equal(game.chooseRoute('secret'), false);
  assert.equal(game.relics.length, 0);
});

test('sauvegarde, identité et récompense de l’expédition résistent au refus d’écriture et au double bilan', () => {
  const session = prepare();
  const { storage, runtime, legend } = session;
  const game = launch(session);
  const old = storage.export();
  runtime.localStorage.failWrites = true;
  game.startWave();
  assert.equal(game.saved, false);
  assert.equal(storage.export(), old);
  assert.equal(storage.finishExpedition(game.runId), false);
  runtime.localStorage.failWrites = false;
  assert.equal(storage.finishExpedition('wrong'), false);
  assert.equal(storage.finishExpedition(game.runId, 'refuge'), false);
  assert.equal(storage.setExpedition(intoRuntime(runtime, { ...game.exportCheckpoint(), id: 'foreign' })), false);
  assert.equal(storage.data.activeExpedition.childId, legend.id);
  game.realmIndex = 2;
  game.wave = 4;
  game.stage = 'ending';
  game.emitCheckpoint('manual');
  assert.equal(game.saved, true, storage.lastError?.message);
  const balance = storage.data.essence;
  assert.equal(storage.finishExpedition(game.runId, 'concord'), false);
  runtime.localStorage.failWrites = true;
  assert.equal(storage.finishExpedition(game.runId, 'refuge'), false);
  assert.equal(storage.data.essence, balance);
  assert.equal(storage.data.activeExpedition.stage, 'ending');
  runtime.localStorage.failWrites = false;
  assert.equal(storage.finishExpedition(game.runId, 'refuge'), true);
  assert.equal(storage.data.essence, balance + 120);
  assert.equal(storage.finishExpedition(game.runId, 'refuge'), false);
  assert.equal(storage.data.progression.expansion.wins, 1);
  assert.equal(storage.data.activeExpedition, null);
});

test('une expédition importée invalide est isolée sans retirer la Légende', () => {
  const session = prepare();
  const { storage, legend } = session;
  const game = launch(session);
  const checkpoint = plain(storage.data.activeExpedition);
  const corrupt = [
    { wave: 5 }, { realmIndex: 3 }, { childId: 'imposteur' }, { child: { ...legend, legend: false } },
    { stage: 'secret' }, { stage: 'ending' }, { relics: ['levy'] }, { stage: 'inventé' },
    { wave: 4, attuned: true, relics: ['orchid', 'orchid'] }
  ];
  for (const invalid of corrupt) {
    const check = storage.previewImport(JSON.stringify({ ...storage.data, activeExpedition: { ...checkpoint, ...invalid } }));
    assert.equal(check.data.activeExpedition, null);
    assert.equal(check.data.dynasty[0].id, legend.id);
    assert.ok(check.issues.some(entry => entry.path === 'activeExpedition'));
  }
  assert.equal(storage.data.activeExpedition.id, game.runId);
});

test('les cinq gardiens annoncent leur zone puis la déclenchent malgré un changement de cible', () => {
  const session = prepare();
  const game = launch(session);
  for (const realm of session.LF.expansion.realms) {
    for (const type of [realm.boss, realm.secret].filter(Boolean)) {
      game.enterRealm(realm.index - 3);
      game.wave = type === realm.secret ? 3 : 4;
      game.stage = type === realm.secret ? 'secret' : 'wave';
      game.attuned = game.secret;
      game.beginBoss(type);
      const boss = game.boss;
      const p = game.player;
      p.phaseChance = 0;
      boss.hp /= 3;
      boss.attackTimer = .94;
      game.updateBoss(boss, .01, 1);
      const zones = boss.warning.zones;
      assert.ok(zones.some(zone => game.intersects(zone)), type);
      const before = p.hp;
      boss.attackTimer = 0;
      game.updateBoss(boss, .01, 1);
      assert.ok(p.hp < before, type);
      assert.equal(boss.warning, null);
      assert.ok(game.enemyProjectiles.length || game.enemies.length > 1);
      p.hp = p.maxHp;
      p.invuln = 0;
      boss.attackTimer = .94;
      game.updateBoss(boss, .01, 1);
      const old = plain(boss.warning.zones);
      p.x += 100;
      game.updateBoss(boss, .01, 1);
      assert.deepEqual(plain(boss.warning.zones), old);
      p.dashTimer = .1;
      boss.attackTimer = 0;
      game.updateBoss(boss, .01, 1);
      assert.equal(p.hp, p.maxHp);
    }
  }
});

test('défaite mortelle et abandon restent distincts, un seul rappel en fin de jeu', () => {
  for (const abandon of [false, true]) {
    const session = prepare();
    const results = [];
    const game = launch(session, null, { onEnd: r => results.push(r) });
    if (!abandon) {
      game.player.phaseChance = 0;
      game.damagePlayer(1e8, { x: 0, y: 0 });
    }
    game.end(false);
    game.end(false);
    session.runtime.timers.runAll();
    assert.equal(results.length, 1);
    assert.equal(results[0].abandoned, abandon);
    assert.equal(results[0].victory, false);
    assert.equal(results[0].ending, null);
  }
});

test('douze vagues au tir assisté avec les deux rencontres secrètes, reprise de chaque choix et des deux duels', () => {
  const session = prepare();
  const { storage } = session;
  const original = plain(storage.data.dynasty);
  const balance = storage.data.essence;
  let game = launch(session);
  game.player.maxHp = game.player.hp = 20000;
  game.player.damage = 3000;
  const visits = new Set();
  const reloaded = new Set();
  for (let tick = 0; tick < 24000 && !game.ended; tick++) {
    if (game.paused) {
      if (game.upgradeActive) {
        game.chooseUpgrade('power');
      } else {
        const stage = game.realmIndex + '/' + game.stage;
        assert.ok(!reloaded.has(stage), stage);
        reloaded.add(stage);
        game = restore(session, game);
        if (game.stage === 'gate') {
          assert.equal(game.chooseRoute('secret'), true);
          assert.equal(game.boss.bossType, game.realm.secret);
          game = restore(session, game);
          assert.equal(game.boss.bossType, game.realm.secret);
        } else {
          assert.equal(game.chooseEnding('concord'), true);
          assert.equal(game.chooseEnding('dawn'), false);
        }
      }
      continue;
    }
    if (game.waveActive && !game.secret) visits.add(game.realmIndex * 4 + game.wave);
    if (game.seal) Object.assign(game.player, game.seal);
    game.touchBasic = true;
    advance(game);
    assert.ok(game.saved, storage.lastError?.message);
  }
  assert.equal(game.ending, 'concord');
  assert.equal(visits.size, 12);
  assert.deepEqual(plain(game.stats.bosses), ['L’Orchidée', 'La Tisseuse', 'Le Péager', 'Le Léviathan', 'L’Astrolabe']);
  assert.deepEqual(plain(game.relics), ['orchid', 'levy']);
  assert.equal(game.player.abilityCooldownMult, .8);
  assert.equal(game.player.fusionCooldownMult, .8);
  assert.equal(storage.finishExpedition(game.runId, game.ending), true);
  assert.equal(storage.data.progression.expansion.best, 12);
  assert.deepEqual(plain(storage.data.progression.expansion.secrets), ['orchid', 'levy']);
  assert.deepEqual(plain(storage.data.progression.expansion.endings), ['concord']);
  assert.equal(storage.data.essence, balance + 120);
  assert.deepEqual(plain(storage.data.dynasty), original);
  assert.equal(storage.data.activeExpedition, null);
});

test('reprise au point de relique sans répéter les gains ni gonfler les statistiques', () => {
  const session = prepare();
  const { storage } = session;
  const game = launch(session);
  game.attuned = true;
  game.wave = 3;
  game.stage = 'secret';
  game.beginBoss('orchid');
  game.damageEnemy(game.boss, 1e5);
  while (game.upgradeActive) game.chooseUpgrade('power');
  const oldMax = game.player.maxHp;
  game.checkWaveClear();
  assert.equal(game.stage, 'reward');
  assert.equal(game.player.maxHp, oldMax + 28);
  assert.deepEqual(plain(storage.data.progression.expansion.secrets), ['orchid']);
  const next = restore(session, game);
  const hp = next.player.maxHp;
  assert.equal(next.stage, 'reward');
  advance(next, 182);
  assert.equal(next.player.maxHp, hp);
  assert.equal(next.wave, 4);
  assert.equal(next.boss.bossType, 'silk');
  assert.equal(next.stats.bosses.length, 1);
});

test('la brèche se produit après une attaque évitée et le vol de vie reste local au gardien', () => {
  const session = prepare();
  const game = launch(session);
  const p = game.player;
  game.wave = 4;
  game.beginBoss('silk');
  const boss = game.boss;
  p.lifeSteal = .2;
  p.critChance = 0;
  p.hp = 1;
  p.phaseChance = 0;
  game.damageEnemy(boss, 100, 'fire', 'basic');
  const normal = boss.maxHp - boss.hp;
  assert.ok(p.hp > 1 && p.hp < 6);
  assert.equal(p.lifeSteal, .2);
  p.dashTimer = .15;
  boss.attackTimer = 0;
  game.updateBoss(boss, .01, 1);
  assert.equal(boss.exposed, 1.25);
  const before = boss.hp;
  game.damageEnemy(boss, 100, 'fire', 'basic');
  assert.ok(before - boss.hp > normal * 1.8);
  assert.equal(p.lifeSteal, .2);
  game.updateBoss(boss, 1.3, 1);
  assert.equal(boss.exposed, 0);
});

test('Refuge et Aube sont rejouables, seuls les premiers dénouements accordent de l’Essence', () => {
  const session = prepare();
  const { storage } = session;
  const previous = storage.data.essence;
  for (const ending of ['refuge', 'dawn', 'refuge']) {
    const game = launch(session);
    game.realmIndex = 2;
    game.wave = 4;
    game.waveActive = true;
    game.checkWaveClear();
    assert.equal(game.stage, 'ending');
    assert.equal(game.chooseEnding('concord'), false);
    assert.equal(game.chooseEnding(ending), true);
    assert.equal(storage.finishExpedition(game.runId, game.ending), true);
    game.stop();
  }
  assert.equal(storage.data.essence, previous + 240);
  assert.equal(storage.data.progression.expansion.wins, 3);
  assert.deepEqual(plain(storage.data.progression.expansion.endings), ['refuge', 'dawn']);
});

test('un profil partiellement lisible protège le JSON original jusqu’à un réimport réussi', () => {
  for (const corruption of [
    { activeRun: { wave: 8 } },
    { activeDraft: { mode: 'introuvable' } },
    { activeExpedition: { id: 'illégal' } },
    { progression: { legacy: { power: 777 } } },
    { progression: { legacy: [] } },
    { progression: { expansion: { best: -1 } } },
    { essence: -1 },
    { dynasty: 'mixed' }
  ]) {
    const { storage, runtime, legend } = prepare();
    const profile = { ...storage.data, ...corruption };
    if (profile.dynasty === 'mixed') profile.dynasty = [legend, { id: 'broken' }];
    const raw = '  ' + JSON.stringify(profile, null, 2) + '\n';
    runtime.localStorage.setItem(storage.key, raw);
    storage.load();
    assert.equal(storage.readOnly, true);
    assert.equal(storage.lastLoadError.code, 'PARTIAL_SAVE');
    assert.equal(storage.data.dynasty[0].id, legend.id);
    assert.equal(storage.export(), raw);
    assert.equal(storage.removeHeir(legend.id), false);
    storage.data.settings.sound = false;
    assert.equal(storage.save(), false);
    assert.equal(storage.data.settings.sound, true);
    assert.equal(storage.export(), raw);
    assert.equal(runtime.localStorage.getItem(storage.key), raw);
    const preview = storage.previewImport(raw);
    assert.ok(preview.issues.length);
    assert.equal(storage.export(), raw);
    runtime.localStorage.failWrites = true;
    assert.throws(() => storage.import(raw));
    assert.equal(storage.export(), raw);
    runtime.localStorage.failWrites = false;
    storage.import(raw);
    assert.equal(storage.readOnly, false);
    assert.equal(storage.data.dynasty[0].id, legend.id);
    assert.equal(storage.data.dynasty.length, 1);
    assert.ok(storage.lastWarnings.length > 0);
    assert.notEqual(storage.export(), raw);
    storage.load();
    assert.equal(storage.readOnly, false);
    assert.equal(storage.data.dynasty[0].id, legend.id);
    assert.ok(storage.data.quarantine.length);
  }
});

test('un simple problème de réglage sonore ne met pas le profil en lecture seule', () => {
  const { storage, runtime } = prepare();
  const profile = plain(storage.data);
  profile.settings.musicVolume = 101;
  runtime.localStorage.setItem(storage.key, JSON.stringify(profile));
  storage.load();
  assert.equal(storage.lastWarnings[0].path, 'settings.musicVolume');
  assert.equal(storage.data.settings.musicVolume, 50);
  assert.equal(storage.readOnly, false);
  assert.equal(storage.save(), true);
});
