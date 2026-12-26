import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, makeCanvas, makeChild, emptyHud, makeResult, plain, intoRuntime } from './runtime.mjs';

const emptyReverse = { best: 0, wins: 0, legendId: '', gift: '' };

function checkpoint(runtime, child) {
  const game = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  const state = game.exportCheckpoint('realm-entry');
  game.stop();
  return state;
}

test('la 1.2 migre sans inventer des gestes, une décision ou un exploit passé', () => {
  const runtime = createRuntime({ arena: true });
  const { LF, localStorage } = runtime;
  const { storage, fusion } = LF;
  // Champs absents d’un code SOA1 et d’un fichier de schéma 2.
  const child = makeChild(runtime, 'OLD');
  for (const entry of [child, child.parents.a, child.parents.b]) {
    delete entry.memories;
    delete entry.chronicles;
  }
  child.code = fusion.encodeChild(child);
  const old = plain(storage.data);
  old.version = '1.2.0';
  old.schemaVersion = 2;
  old.essence = 141;
  delete old.progression.reverse;
  const result = makeResult(runtime, { runId: 'old', victory: true, bosses: ['GARDIEN NULL'] });
  old.dynasty = [{ ...child, legend: true, runHistory: [result] }];
  old.activeDraft = { mode: 'campaign', child, step: 'game', seed: child.seed };
  old.activeRun = checkpoint(runtime, child);
  for (const key of ['memories', 'chronicles', 'memoryEquipped', 'memoryOffered', 'memoryHandUsed', 'crossedRing', 'crownFusion', 'abilityUses']) {
    delete old.activeRun[key];
  }
  localStorage.setItem(storage.key, JSON.stringify(old));
  const loaded = storage.load();
  assert.equal(loaded.schemaVersion, 5);
  assert.equal(loaded.essence, 141);
  assert.equal(storage.lastWarnings.length, 0);
  assert.equal(loaded.dynasty[0].legend, true);
  assert.equal(loaded.activeDraft.child.id, loaded.activeRun.childId);
  assert.equal(loaded.activeRun.memoryEquipped, '');
  assert.equal(loaded.activeRun.crossedRing, false);
  assert.deepEqual(plain(loaded.activeRun.abilityUses), { a: 0, b: 0, fusion: 0 });
  assert.deepEqual(plain(loaded.progression.reverse), emptyReverse);
  for (const entry of [loaded.activeRun, loaded.dynasty[0], loaded.dynasty[0].runHistory[0], loaded.activeDraft.child.parents.a, fusion.decodeChild(child.code)]) {
    assert.deepEqual(plain(entry.memories), []);
    assert.deepEqual(plain(entry.chronicles), []);
  }
  assert.deepEqual(plain(storage.load()), plain(loaded));
});

test('les décisions et souvenirs de deux parents survivent au brouillon, au code et à la suppression de leurs archives', () => {
  const runtime = createRuntime();
  const { storage, fusion } = runtime.LF;
  storage.load();
  const archive = (seed, memories, chronicles) => storage.completeRun(
    makeChild(runtime, seed), makeResult(runtime, { memories, chronicles })
  );
  const first = archive('FIRST', ['hand', 'glass'], ['names:leave', 'forgotten:loss']);
  const second = archive('SECOND', ['glass', 'breath'], ['names:engrave', 'forgotten:win']);
  const parentA = fusion.childAsOrigin(first);
  const parentB = fusion.childAsOrigin(second);
  const child = fusion.generateChild(parentA, parentB, {}, 'SECONDGEN');
  assert.ok(storage.setDraft(intoRuntime(runtime, { parentA, parentB, child })));
  assert.ok(storage.removeHeir(first.id));
  assert.ok(storage.removeHeir(second.id));
  parentA.memories.length = 0;
  parentB.chronicles.length = 0;
  const draft = storage.load().activeDraft;
  assert.deepEqual(plain(draft.parentA.memories), ['hand', 'glass']);
  assert.deepEqual(plain(draft.parentB.chronicles), ['names:engrave', 'forgotten:win']);
  for (const descendant of [child, draft.child, fusion.decodeChild(child.code)]) {
    assert.deepEqual(plain(descendant.parents.a.memories), ['hand', 'glass']);
    assert.deepEqual(plain(descendant.parents.b.memories), ['glass', 'breath']);
    assert.deepEqual(plain(descendant.parents.a.chronicles), ['names:leave', 'forgotten:loss']);
    assert.deepEqual(plain(descendant.parents.b.chronicles), ['names:engrave', 'forgotten:win']);
    assert.deepEqual(plain(descendant.memories), []);
    assert.deepEqual(plain(descendant.chronicles), []);
  }
  const third = fusion.childAsOrigin(draft.child);
  assert.deepEqual(plain(third.memories), []);
  assert.deepEqual(plain(third.chronicles), []);
});

test('les replays cumulent les souvenirs et respectent le premier choix de chaque chapitre', () => {
  const runtime = createRuntime();
  const { storage, fusion } = runtime.LF;
  storage.load();
  const child = makeChild(runtime);
  assert.ok(storage.completeRun(child, makeResult(runtime, {
    runId: 'one', memories: ['glass', 'glass', 'intrus'], chronicles: ['names:engrave', 'names:leave']
  })));
  assert.ok(storage.completeRun(child, makeResult(runtime, {
    runId: 'two', memories: ['hand'], chronicles: ['names:leave', 'forgotten:loss']
  })));
  assert.ok(storage.completeRun(child, makeResult(runtime, {
    runId: 'three', memories: ['breath', 'glass'], chronicles: ['forgotten:win', 'unique:keep'],
    memoryEquipped: 'hand', abilityUses: { a: 4, b: 8, fusion: 2 }, victory: true
  })));
  assert.ok(storage.addOrUpdateHeir(fusion.decodeChild(child.code)));
  const champion = storage.load().dynasty[0];
  const impostor = fusion.decodeChild(champion.code);
  impostor.parents.b.id = 'foreign';
  assert.equal(storage.addOrUpdateHeir(impostor), null);
  assert.equal(storage.data.dynasty[0].parents.b.id, child.parents.b.id);
  for (const entry of [champion, fusion.decodeChild(champion.code)]) {
    assert.deepEqual(plain(entry.memories), ['glass', 'hand', 'breath']);
    assert.deepEqual(plain(entry.chronicles), ['names:engrave', 'forgotten:loss', 'unique:keep']);
    assert.equal(entry.legend, true);
  }
  const latest = champion.runHistory.at(-1);
  assert.deepEqual(plain(latest.abilityUses), { a: 4, b: 8, fusion: 2 });
  assert.equal(latest.memoryEquipped, 'hand');
  assert.equal(champion.runHistory.length, 3);
  assert.equal(storage.data.statistics.runs, 3);
});

test('Main tendue utilisée avant une reprise ne revient pas et le descendant garde ses propres traces', () => {
  const runtime = createRuntime({ arena: true });
  const { LF, timers } = runtime;
  const { fusion, storage } = LF;
  storage.load();
  const parent = storage.completeRun(makeChild(runtime), makeResult(runtime, { memories: ['hand'] }));
  const [origin] = fusion.getAvailableOrigins();
  assert.deepEqual(plain(origin.memories), []);
  const child = fusion.generateChild(fusion.childAsOrigin(parent), origin, {}, 'HAND');
  const game = new LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low',
    onChapter: (_, choose) => choose('engrave'),
    onCheckpoint: state => storage.setActiveRun(state)
  });
  game.gainXp(game.player.xpNext);
  game.chooseUpgrade('memory-hand');
  assert.equal(game.memoryEquipped, 'hand');
  game.castAbility('a');
  game.castFusion();
  game.processDelayed(.9);
  LF.story.decide(game, 0, () => game.enterRealm(1));
  game.stop();
  const resumeState = storage.load().activeRun;
  let archived;
  const resumed = new LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low', resumeState,
    onEnd: result => { archived = storage.completeRun(child, result); }
  });
  resumed.start();
  assert.equal(resumed.memoryOffered, true);
  assert.equal(resumed.memoryHandUsed, true);
  assert.equal(resumed.memoryEquipped, 'hand');
  assert.deepEqual(plain(resumed.chronicles), ['names:engrave']);
  resumed.player.cooldowns.fusion = 0;
  resumed.castFusion();
  assert.ok(!resumed.delayedActions.some(action => action.time === .85));
  resumed.end(false);
  timers.runAll();
  resumed.stop();
  assert.deepEqual(plain(archived.memories), []);
  assert.deepEqual(plain(archived.parents.a.memories), ['hand']);
  assert.deepEqual(plain(archived.chronicles), ['names:engrave']);
  assert.deepEqual(plain(archived.runHistory[0].abilityUses), { a: 1, b: 0, fusion: 2 });
  assert.equal(archived.runHistory[0].memoryEquipped, 'hand');
});

test('le checkpoint conserve les choix, le geste équipé, les indicateurs et les compteurs après export et import', () => {
  const runtime = createRuntime({ arena: true });
  const { storage } = runtime.LF;
  storage.load();
  const child = makeChild(runtime);
  const state = checkpoint(runtime, child);
  const fields = {
    memories: ['breath'], chronicles: ['names:leave', 'forgotten:win'], memoryEquipped: 'hand',
    memoryOffered: true, memoryHandUsed: true, crossedRing: true, crownFusion: true,
    abilityUses: { a: 12, b: 2, fusion: 1 }
  };
  Object.assign(state, fields);
  assert.ok(storage.setActiveRun(state));
  const exported = storage.export();
  assert.ok(storage.reset());
  storage.import(exported);
  const restored = plain(storage.load().activeRun);
  for (const [key, expected] of Object.entries(fields)) assert.deepEqual(restored[key], expected);
});

test('les identifiants de traces inconnus, nombres hors limites et choix contradictoires sont filtrés', () => {
  const runtime = createRuntime();
  const { validation, fusion } = runtime.LF;
  const invalid = {
    memories: [null, 8, {}, '<glass>', 'glass', 'glass', 'fake'],
    chronicles: ['names:break', 'unique:break', 'unique:keep', '__proto__', 'forgotten:loss', 'forgotten:win'],
    abilityUses: { a: 1.5, b: -1, fusion: 1e10, injected: 9 }, memoryEquipped: 'intrus'
  };
  const child = makeChild(runtime);
  Object.assign(child, invalid);
  Object.assign(child.parents.b, invalid);
  const heir = fusion.decodeChild(fusion.encodeChild(child));
  const result = validation.sanitizeRunResult(makeResult(runtime, invalid));
  for (const entry of [heir, heir.parents.b, result]) {
    assert.deepEqual(plain(entry.memories), ['glass']);
    assert.deepEqual(plain(entry.chronicles), ['unique:break', 'forgotten:loss']);
  }
  assert.deepEqual(plain(result.abilityUses), { a: 0, b: 0, fusion: 0 });
  assert.equal(result.memoryEquipped, '');
});

test('les Archives inversées préservent la campagne, les héros et le meilleur geste lors des défaites', () => {
  const runtime = createRuntime({ arena: true });
  const { storage } = runtime.LF;
  storage.load();
  const first = storage.completeRun(makeChild(runtime, 'ONE'), makeResult(runtime, { victory: true, essence: 300 }));
  const second = storage.completeRun(makeChild(runtime, 'TWO'), makeResult(runtime, { victory: true }));
  const active = makeChild(runtime, 'LIVE');
  assert.ok(storage.setDraft(intoRuntime(runtime, { child: active })));
  assert.ok(storage.setActiveRun(checkpoint(runtime, active)));
  const before = plain(storage.data);
  assert.ok(storage.recordReverse(first.id, 2, 'a'));
  assert.ok(storage.recordReverse(second.id, 1));
  assert.deepEqual(plain(storage.load().progression.reverse), { best: 2, wins: 0, legendId: first.id, gift: '' });
  assert.ok(storage.recordReverse(first.id, 3, 'a'));
  assert.ok(storage.recordReverse(second.id, 3, 'fusion'));
  assert.ok(storage.recordReverse(first.id, 0));
  const after = plain(storage.load());
  assert.deepEqual(after.progression.reverse, { best: 3, wins: 2, legendId: second.id, gift: 'fusion' });
  for (const key of ['activeDraft', 'activeRun', 'dynasty', 'statistics', 'essence']) assert.deepEqual(after[key], before[key]);
});

test('les Archives inversées refusent les résultats incohérents et annulent toute écriture en cas de quota', () => {
  const runtime = createRuntime();
  const { LF: { storage }, localStorage } = runtime;
  storage.load();
  const legend = storage.completeRun(makeChild(runtime), makeResult(runtime, { victory: true }));
  const loser = storage.completeRun(makeChild(runtime, 'OTHER'), makeResult(runtime));
  const before = localStorage.getItem(storage.key);
  for (const args of [[loser.id, 3, 'b'], [legend.id, -1], [legend.id, 2.5], [legend.id, 4], [legend.id, 3, 'invalid']]) {
    assert.equal(storage.recordReverse(...args), false);
  }
  localStorage.failWrites = true;
  assert.equal(storage.recordReverse(legend.id, 3, 'b'), false);
  assert.equal(localStorage.getItem(storage.key), before);
  assert.deepEqual(plain(storage.data.progression.reverse), emptyReverse);
  const bad = JSON.parse(before);
  bad.progression.reverse = { legendId: legend.id, best: 4, wins: -1, gift: 'zzz' };
  const preview = storage.previewImport(JSON.stringify(bad));
  assert.deepEqual(plain(preview.data.progression.reverse), emptyReverse);
  assert.equal(preview.data.dynasty.length, 2);
  assert.equal(preview.issues[0].path, 'progression.reverse');
});
