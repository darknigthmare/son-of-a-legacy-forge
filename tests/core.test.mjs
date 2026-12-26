import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE_SCRIPTS = [
  'src/data.js',
  'src/utils.js',
  'src/validation.js',
  'src/storage.js',
  'src/fusion.js'
];

class FakeLocalStorage {
  constructor(seed = {}) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [String(key), String(value)]));
    this.failWrites = false;
  }

  getItem(key) {
    const normalized = String(key);
    return this.values.has(normalized) ? this.values.get(normalized) : null;
  }

  setItem(key, value) {
    if (this.failWrites) throw new Error('QuotaExceededError simulée');
    this.values.set(String(key), String(value));
  }

  removeItem(key) {
    this.values.delete(String(key));
  }

  clear() {
    this.values.clear();
  }
}

function makeTimers() {
  let nextId = 1;
  const pending = new Map();
  return {
    setTimeout(callback, _delay, ...args) {
      const id = nextId++;
      pending.set(id, () => callback(...args));
      return id;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    runAll() {
      while (pending.size) {
        const batch = [...pending.entries()];
        pending.clear();
        for (const [, callback] of batch) callback();
      }
    }
  };
}

function makeEventTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      listeners.get(type)?.delete(handler);
    }
  };
}

function createRuntime({ arena = false, localStorage = new FakeLocalStorage() } = {}) {
  const timers = makeTimers();
  const warnings = [];
  const document = makeEventTarget({
    hidden: false,
    body: { appendChild() {} },
    createElement() {
      return { style: {}, remove() {}, click() {}, select() {} };
    },
    execCommand() { return true; }
  });
  const sandbox = makeEventTarget({
    console: {
      log() {},
      info() {},
      error() {},
      warn(...args) { warnings.push(args.map(String).join(' ')); }
    },
    localStorage,
    document,
    navigator: { clipboard: null },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    TextEncoder,
    TextDecoder,
    Blob,
    URL,
    encodeURIComponent,
    decodeURIComponent,
    escape,
    unescape,
    btoa: value => Buffer.from(String(value), 'binary').toString('base64'),
    atob: value => Buffer.from(String(value), 'base64').toString('binary')
  });
  const context = vm.createContext(sandbox);
  context.window = context;
  context.self = context;

  for (const relative of CORE_SCRIPTS) {
    vm.runInContext(readFileSync(resolve(ROOT, relative), 'utf8'), context, { filename: relative });
  }

  if (arena) {
    context.LF.audio = {
      play() {},
      startMusic() {},
      stopMusic() {},
      setPaused() {}
    };
    context.LF.render = {
      drawPortrait() {},
      drawTopDown() {}
    };
    vm.runInContext(readFileSync(resolve(ROOT, 'src/arena.js'), 'utf8'), context, { filename: 'src/arena.js' });
  }

  return { context, LF: context.LF, localStorage, timers, warnings };
}

function intoRuntime(runtime, value) {
  runtime.context.__fixtureJson = JSON.stringify(value);
  try {
    return vm.runInContext('JSON.parse(__fixtureJson)', runtime.context);
  } finally {
    delete runtime.context.__fixtureJson;
  }
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeChild(runtime, seed = 'NODE_TEST') {
  const education = intoRuntime(runtime, { mentor: 'zero', discipline: 'engineer', event: 'rescue' });
  return runtime.LF.fusion.generateChild(runtime.LF.ORIGINS[0], runtime.LF.ORIGINS[3], education, seed);
}

function makeResult(runtime, overrides = {}) {
  return intoRuntime(runtime, {
    victory: false,
    score: 0,
    kills: 0,
    damage: 0,
    damageTaken: 0,
    maxCombo: 1,
    level: 1,
    time: 0,
    realm: 0,
    wave: 1,
    bosses: [],
    essence: 0,
    accuracy: 0,
    recordedAt: '2026-08-30T12:00:00.000Z',
    ...overrides
  });
}

function makeCanvas() {
  return makeEventTarget({
    width: 960,
    height: 540,
    style: {},
    getContext: () => ({}),
    focus() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 })
  });
}

const emptyHud = () => ({ querySelector: () => null });

test('les cinq synergies auparavant inatteignables sont résolues dans les deux ordres', () => {
  const { LF } = createRuntime();
  const cases = [
    ['electric', 'fire', 'Plasma Royal'],
    ['electric', 'shadow', 'Éclair Noir'],
    ['bio', 'nature', 'Évolution Sauvage'],
    ['sound', 'water', 'Sirène de Choc'],
    ['time', 'water', 'Marée des Âges']
  ];

  for (const [a, b, expectedName] of cases) {
    const forward = LF.fusion.getSynergy({ element: a }, { element: b });
    const reverse = LF.fusion.getSynergy({ element: b }, { element: a });
    assert.equal(forward.key, [a, b].sort().join('+'));
    assert.equal(forward.name, expectedName);
    assert.equal(reverse.name, expectedName);
  }
});

test('un code génétique hostile est refusé sans pollution de prototype', () => {
  const runtime = createRuntime();
  const child = plain(makeChild(runtime, 'HOSTILE'));
  delete child.code;
  delete child.runHistory;
  child.id = 'javascript:alert(1)';
  child.parents.a.name = '<img src=x onerror=alert(1)>';
  Object.defineProperty(child, '__proto__', {
    value: { polluted: true }, enumerable: true, configurable: true
  });
  const payload = intoRuntime(runtime, { v: 1, child });
  const code = `SOA1-${runtime.LF.utils.encodeData(payload)}`;

  assert.throws(
    () => runtime.LF.fusion.decodeChild(code),
    error => error?.name === 'ValidationError' && /heir\.id/.test(error.message)
  );
  assert.equal({}.polluted, undefined);
});

test('la validation borne la précision et refuse un checkpoint hors limites', () => {
  const runtime = createRuntime({ arena: true });
  const result = runtime.LF.validation.sanitizeRunResult(makeResult(runtime, { accuracy: 987 }));
  assert.equal(result.accuracy, 100);

  const child = makeChild(runtime, 'LIMITS');
  const game = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  const activeRun = game.exportCheckpoint('manual');
  activeRun.player.level = 10_001;
  assert.throws(
    () => runtime.LF.validation.sanitizeActiveRun(activeRun),
    error => error?.name === 'ValidationError' && /activeRun\.player\.level/.test(error.message)
  );
  game.stop();
});

test('un replay conserve historique, meilleur score, victoires et statut de légende', () => {
  const runtime = createRuntime();
  const storage = runtime.LF.storage;
  storage.load();
  const child = makeChild(runtime, 'REPLAY');

  const victory = makeResult(runtime, {
    victory: true,
    runId: 'run_victory',
    score: 12500,
    kills: 84,
    essence: 160,
    accuracy: 140,
    bosses: ['Le Gardien'],
    recordedAt: '2026-08-30T12:01:00.000Z'
  });
  const defeat = makeResult(runtime, {
    victory: false,
    runId: 'run_defeat',
    score: 2400,
    kills: 19,
    essence: 35,
    recordedAt: '2026-08-30T12:02:00.000Z'
  });

  assert.ok(storage.completeRun(child, victory));
  assert.ok(storage.completeRun(child, defeat));

  const saved = storage.data.dynasty.find(entry => entry.id === child.id);
  assert.ok(saved);
  assert.equal(saved.runHistory.length, 2);
  assert.deepEqual(plain(saved.runHistory.map(entry => entry.runId)), ['run_victory', 'run_defeat']);
  assert.equal(saved.runHistory[0].accuracy, 100);
  assert.equal(saved.bestScore, 12500);
  assert.equal(saved.victories, 1);
  assert.equal(saved.defeats, 1);
  assert.equal(saved.legend, true);
  assert.equal(storage.data.statistics.runs, 2);
  assert.equal(storage.data.statistics.victories, 1);
  assert.equal(storage.data.statistics.defeats, 1);
  assert.equal(storage.data.statistics.bestScore, 12500);
  assert.equal(storage.data.essence, 195);
});

test('completeRun est atomique quand la persistance locale échoue', () => {
  const runtime = createRuntime({ arena: true });
  const storage = runtime.LF.storage;
  storage.load();
  const child = makeChild(runtime, 'ATOMIC');
  const game = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  game.wave = 1;
  game.runTime = 12;
  game.stats.kills = 3;
  const checkpoint = game.exportCheckpoint('wave-start');
  assert.equal(storage.setActiveRun(checkpoint), true);

  const beforeData = plain(storage.data);
  const beforeDisk = runtime.localStorage.getItem(storage.key);
  runtime.localStorage.failWrites = true;
  const completed = storage.completeRun(child, makeResult(runtime, {
    victory: true,
    runId: 'run_atomic',
    score: 9999,
    kills: 99,
    essence: 999
  }));

  assert.equal(completed, null);
  assert.deepEqual(plain(storage.data), beforeData);
  assert.equal(runtime.localStorage.getItem(storage.key), beforeDisk);
  assert.equal(storage.data.activeRun.childId, child.id);
  assert.ok(storage.lastError);
  game.stop();
});

test('les achats Legacy débitent l’Essence, incrémentent le rang et respectent les limites', () => {
  const runtime = createRuntime();
  const storage = runtime.LF.storage;
  storage.load();
  storage.data.essence = 200;
  assert.equal(storage.save(), true);

  assert.equal(storage.purchaseLegacy('power', 45, 2), 1);
  assert.equal(storage.purchaseLegacy('power', 45, 2), 2);
  assert.equal(storage.data.progression.legacy.power, 2);
  assert.equal(storage.data.progression.totalEssenceSpent, 90);
  assert.equal(storage.data.essence, 110);

  assert.equal(storage.purchaseLegacy('power', 45, 2), false);
  assert.equal(storage.purchaseLegacy('resonance', 150, 3), false);
  assert.equal(storage.data.progression.legacy.power, 2);
  assert.equal(storage.data.progression.totalEssenceSpent, 90);
  assert.equal(storage.data.essence, 110);
});

test('les rangs Legacy modifient réellement PV, dégâts et Essence de fin de mission', () => {
  const runtime = createRuntime({ arena: true });
  const child = makeChild(runtime, 'LEGACY_FX');
  const base = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });

  runtime.LF.storage.data.progression.legacy = { vitality: 2, power: 3, resonance: 4 };
  let endResult = null;
  const boosted = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low',
    onEnd: result => { endResult = plain(result); }
  });

  assert.ok(Math.abs(boosted.player.maxHp - base.player.maxHp * 1.08) < 1e-9);
  assert.ok(Math.abs(boosted.player.damage - base.player.damage * 1.09) < 1e-9);

  boosted.stats.kills = 10;
  boosted.realmIndex = 1;
  boosted.end(false);
  runtime.timers.runAll();
  const baseEssence = 24 + 10 * 1.4 + 1 * 28 + child.generation * 8;
  assert.equal(endResult.essence, Math.round(baseEssence * 1.2));

  base.stop();
  boosted.stop();
});

test('le checkpoint v1 est émis aux frontières, persisté et restauré au début de la vague', () => {
  const runtime = createRuntime({ arena: true });
  const storage = runtime.LF.storage;
  storage.load();
  const child = makeChild(runtime, 'CHECKPOINT');
  const emitted = [];
  const game = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low',
    onCheckpoint(state) {
      emitted.push(plain(state));
      storage.setActiveRun(state);
    }
  });

  game.enterRealm(0, true);
  game.player.hp = game.player.maxHp - 17;
  game.player.cooldowns.a = 2.5;
  game.stats.kills = 7;
  game.stats.score = 4321;
  game.runTime = 28.5;
  game.combo = 11;
  game.comboTimer = 1.4;
  game.startWave();

  assert.deepEqual(emitted.map(state => state.reason), ['realm-entry', 'wave-start']);
  const checkpoint = emitted.at(-1);
  assert.deepEqual(Object.keys(checkpoint).sort(), [
    'childId', 'combo', 'comboTimer', 'player', 'realmIndex', 'reason',
    'runTime', 'stats', 'version', 'wave'
  ]);
  assert.equal(checkpoint.version, 1);
  assert.equal(checkpoint.childId, child.id);
  assert.equal(checkpoint.realmIndex, 0);
  assert.equal(checkpoint.wave, 1);
  assert.equal(checkpoint.stats.kills, 7);
  assert.equal(checkpoint.stats.score, 4321);
  assert.equal(checkpoint.player.cooldowns.a, 2.5);
  assert.equal(storage.data.activeRun.reason, 'wave-start');

  const resumed = new runtime.LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low',
    resumeState: storage.data.activeRun
  });
  resumed.start();
  assert.equal(resumed.realmIndex, 0);
  assert.equal(resumed.wave, 1);
  assert.equal(resumed.stats.kills, 7);
  assert.equal(resumed.stats.score, 4321);
  assert.equal(resumed.runTime, 28.5);
  assert.equal(resumed.combo, 11);
  assert.equal(resumed.player.cooldowns.a, 2.5);

  const mismatched = intoRuntime(runtime, { ...checkpoint, childId: 'heir_other' });
  assert.equal(resumed.restoreCheckpoint(mismatched), false);
  game.stop();
  resumed.stop();
});

test('les sauvegardes illisibles et futures restent exportables à l’identique jusqu’au remplacement explicite', () => {
  for (const raw of ['', '{', '{}', '{"schemaVersion":3,"dynasty":[],"newWorld":true}', '{"dynasty":[{"id":"corrompu"}]}']) {
    const { LF: { storage }, localStorage } = createRuntime();
    localStorage.setItem(storage.key, raw);
    storage.load();
    assert.equal(localStorage.getItem(storage.key), raw);
    assert.equal(storage.readOnly, true);
    assert.ok(storage.lastLoadError);
    storage.data.settings.sound = false;
    assert.equal(storage.save(), false);
    assert.equal(storage.data.settings.sound, true);
    assert.equal(storage.export(), raw);
    assert.throws(() => storage.import('{"dynasty":[{}]}'));
    localStorage.failWrites = true;
    assert.equal(storage.reset(), false);
    assert.equal(storage.export(), raw);
    assert.equal(localStorage.getItem(storage.key), raw);
    localStorage.failWrites = false;
    assert.equal(storage.reset(), true);
    assert.equal(storage.readOnly, false);
    assert.equal(storage.lastLoadError, null);
    assert.equal(storage.save(), true);
  }
});

test('une lecture impossible ne permet jamais d’écraser des données inconnues', () => {
  const { LF: { storage }, localStorage } = createRuntime();
  localStorage.setItem(storage.key, 'original');
  localStorage.getItem = () => { throw new Error('Lecture interdite'); };
  storage.load();
  delete localStorage.getItem;
  assert.equal(storage.readOnly, true);
  assert.equal(storage.save(), false);
  assert.equal(storage.reset(), false);
  assert.throws(() => storage.export());
  assert.throws(() => storage.import('{"dynasty":[],"settings":{}}'));
  assert.equal(localStorage.getItem(storage.key), 'original');
});

test('une révision périmée ne peut ni remplacer, ni effacer la sauvegarde d’un autre onglet', () => {
  const { LF: { storage: first }, localStorage } = createRuntime();
  const second = createRuntime({ localStorage }).LF.storage;
  first.load();
  second.load();
  const previous = second.export();
  first.data.essence = 765;
  assert.equal(first.save(), true);
  const latest = localStorage.getItem(first.key);
  assert.equal(second.save(), false);
  assert.equal(second.lastError.code, 'STALE_SAVE');
  assert.equal(second.readOnly, true);
  assert.equal(second.reset(), false);
  assert.throws(() => second.import(previous), { code: 'STALE_SAVE' });
  assert.equal(localStorage.getItem(first.key), latest);
  assert.equal(second.load().essence, 765);
  assert.equal(second.save(), true);
});

test('prévisualiser, récupérer ou refuser un import ne modifie les données qu’après validation', () => {
  const runtime = createRuntime();
  const { LF: { storage }, localStorage } = runtime;
  const child = makeChild(runtime);
  storage.load();
  const original = localStorage.getItem(storage.key);
  const text = JSON.stringify({ dynasty: [child, null], settings: { sound: false }, essence: 80 });
  const { data, issues } = storage.previewImport(text);
  assert.equal(data.dynasty[0].id, child.id);
  assert.equal(issues.length, 1);
  assert.equal(localStorage.getItem(storage.key), original);
  assert.throws(() => storage.import('{"schemaVersion":3,"dynasty":[]}'));
  assert.throws(() => storage.import('{"dynasty":[{}]}'));
  assert.equal(localStorage.getItem(storage.key), original);
  storage.import(text);
  assert.equal(storage.lastWarnings.length, 1);
  assert.equal(storage.load().dynasty.length, 1);
  assert.equal(storage.data.settings.sound, false);
  assert.equal(storage.data.essence, 80);
  assert.equal(storage.data.schemaVersion, 2);
  assert.equal(storage.data.quarantine.length, 1);
});

test('les 144 paires ordonnées × 48 éducations produisent des héritiers valides et partageables', () => {
  const { LF } = createRuntime();
  const origins = LF.fusion.getAvailableOrigins();
  const mutations = new Set();
  let count = 0;
  for (const a of origins) {
    LF.validation.sanitizeParent(a);
    for (const b of origins) {
      for (const mentor of LF.fusion.getMentors(a, b)) {
        for (const discipline of LF.DISCIPLINES) {
          for (const event of LF.EVENTS) {
            const education = { mentor: mentor.id, discipline: discipline.id, event: event.id };
            const child = LF.fusion.generateChild(a, b, education, 'HEREDITE');
            const decoded = LF.fusion.decodeChild(child.code);
            assert.equal(decoded.id, child.id);
            assert.deepEqual(plain(decoded.visual), plain(child.visual));
            assert.deepEqual(plain(decoded.stats), plain(child.stats));
            if (child.mutation) mutations.add(child.mutation.id);
            count++;
          }
        }
      }
    }
  }
  assert.equal(count, 6912);
  assert.equal(mutations.size, 6);
});

test('une victoire transmet la légende via le code, la dynastie et le brouillon de génération suivante', () => {
  const runtime = createRuntime();
  const { LF } = runtime;
  LF.storage.load();
  const champion = LF.storage.completeRun(makeChild(runtime), makeResult(runtime, { victory: true }));
  const decoded = LF.fusion.decodeChild(champion.code);
  assert.equal(decoded.legend, true);
  assert.equal(decoded.victories, 1);
  assert.equal(decoded.runHistory.length, 0);
  const parent = LF.fusion.getAvailableOrigins(LF.storage.load().dynasty).at(-1);
  const draft = intoRuntime(runtime, { parentA: parent, parentB: LF.ORIGINS[1], seed: 'G2' });
  assert.equal(LF.storage.setDraft(draft), true);
  const { parentA, parentB } = LF.storage.load().activeDraft;
  assert.equal(parentA.legend, true);
  const child = LF.fusion.generateChild(parentA, parentB, {}, 'G2');
  assert.equal(child.generation, 2);
  assert.equal(child.parents.a.id, champion.id);
  assert.equal(LF.validation.sanitizeHeir(child).id, child.id);
});

test('les bornes du royaume et de la vague correspondent aux missions jouables', () => {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  const game = new LF.ArenaGame(makeCanvas(), makeChild(runtime), emptyHud(), { quality: 'low' });
  const state = game.exportCheckpoint('manual');
  for (const realm of LF.REALMS) {
    state.realmIndex = realm.index;
    state.wave = realm.waves;
    assert.equal(LF.validation.sanitizeActiveRun(state).wave, realm.waves);
    state.wave++;
    assert.throws(() => LF.validation.sanitizeActiveRun(state), /activeRun\.wave/);
  }
  state.wave = 1;
  state.realmIndex = LF.REALMS.length;
  assert.throws(() => LF.validation.sanitizeActiveRun(state), /activeRun\.realmIndex/);
  game.stop();
});

test('après trois secondes de jeu avec bouclier, la première vague remplace le point d’entrée', () => {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  const persisted = [];
  LF.storage.load();
  const child = makeChild(runtime);
  const game = new LF.ArenaGame(makeCanvas(), child, emptyHud(), {
    quality: 'low',
    onCheckpoint: state => persisted.push(LF.storage.setActiveRun(state))
  });
  LF.UPGRADES.find(entry => entry.id === 'shield').apply(game);
  game.enterRealm(0, true);
  for (let frame = 0; frame < 180; frame++) game.update(1 / 60);
  assert.deepEqual(persisted, [true, true], LF.storage.lastError?.message);
  const { activeRun } = LF.storage.load();
  assert.equal(activeRun.wave, 1);
  assert.equal(activeRun.comboTimer, 0);
  assert.equal(activeRun.player.shieldTimer, 0);
  game.stop();
});

test('un nouveau brouillon remplace la mission en une transaction explicite et réversible sur erreur', () => {
  const runtime = createRuntime({ arena: true });
  const { LF: { storage, ArenaGame }, localStorage } = runtime;
  storage.load();
  const child = makeChild(runtime);
  const game = new ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  const draft = intoRuntime(runtime, { child, seed: child.seed });
  const replacement = intoRuntime(runtime, { seed: 'NEW' });
  assert.equal(storage.setDraft(draft), true);
  assert.equal(storage.setActiveRun(game.exportCheckpoint()), true);
  const previous = localStorage.getItem(storage.key);
  assert.equal(storage.setDraft(replacement), false);
  localStorage.failWrites = true;
  assert.equal(storage.setDraft(replacement, { replaceRun: true }), false);
  assert.equal(localStorage.getItem(storage.key), previous);
  localStorage.failWrites = false;
  assert.equal(storage.setDraft(replacement, { replaceRun: true }), true);
  assert.equal(storage.data.activeRun, null);
  assert.equal(storage.data.activeDraft.seed, 'NEW');
  assert.equal(storage.setActiveRun(game.exportCheckpoint()), false);
  game.stop();
});

test('une écriture refusée ne débite pas d’Essence et ne supprime pas d’héritier valide', () => {
  const runtime = createRuntime();
  const { LF, localStorage } = runtime;
  const { storage } = LF;
  storage.load();
  storage.data.essence = 100;
  storage.data.progression.legacy.power = 5;
  assert.ok(storage.addOrUpdateHeir(makeChild(runtime)));
  const previous = localStorage.getItem(storage.key);
  assert.equal(storage.purchaseLegacy('power', 20, 6), false);
  assert.equal(storage.data.essence, 100);
  assert.equal(storage.data.progression.legacy.power, 5);
  storage.data.dynasty[0].stats.speed = -1;
  assert.equal(storage.save(), false);
  assert.equal(storage.data.dynasty.length, 1);
  assert.equal(localStorage.getItem(storage.key), previous);
});

test('un cumul de bonus reste compatible avec la sauvegarde et la reprise', () => {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  const game = new LF.ArenaGame(makeCanvas(), makeChild(runtime), emptyHud(), { quality: 'low' });
  for (const id of ['speed', 'cadence', 'projectiles', 'crit', 'magnet', 'ability', 'fusion']) {
    const upgrade = LF.UPGRADES.find(entry => entry.id === id);
    for (let count = 0; count < 25; count++) upgrade.apply(game);
  }
  const checkpoint = LF.validation.sanitizeActiveRun(game.exportCheckpoint());
  assert.equal(checkpoint.player.projectileCount, 5);
  assert.equal(checkpoint.player.critChance, 1);
  assert.equal(game.restoreCheckpoint(checkpoint), true);
  game.stop();
});

function makeFusionGame(first, second, reverse) {
  const { LF } = createRuntime({ arena: true });
  const parents = [first, second].map(element => LF.ORIGINS.find(origin => origin.element === element));
  if (reverse) parents.reverse();
  // Isoler la synergie des mutations aléatoires de phase et de troisième élément.
  let child;
  for (let index = 0; index < 10; index++) {
    child = LF.fusion.generateChild(...parents, {}, 'DUO' + index);
    if (!child.mutation) break;
  }
  assert.equal(child.mutation, null);
  return new LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
}

for (const reverse of [false, true]) {
  const order = reverse ? 'B × A' : 'A × B';

  test(`Braise du Voile (${order}) attire le groupe visé sauf le boss et brûle à 0,65 s`, () => {
    const game = makeFusionGame('fire', 'shadow', reverse);
    Object.assign(game.player, { x: 70, y: 270 });
    Object.assign(game.mouse, { active: true, x: 680, y: 225 });
    const near = Object.assign(game.spawnEnemy(), { x: 680, y: 404, hp: 10000 });
    const left = Object.assign(game.spawnEnemy(), { x: 530, y: 225, hp: 10000 });
    const far = Object.assign(game.spawnEnemy(), { x: 680, y: 406 });
    const boss = Object.assign(game.spawnBoss(), { x: 805, y: 225 });
    game.castFusion();
    assert.ok(near.y < 404 && left.x > 530);
    assert.deepEqual([far.x, far.y, boss.x, boss.y], [680, 406, 805, 225]);
    game.mouse.x = 100;
    game.processDelayed(.64);
    assert.equal(near.statuses.burn, undefined);
    const hp = near.hp;
    game.processDelayed(.02);
    assert.ok(near.hp < hp && near.statuses.burn?.time > 0);
    assert.ok(left.statuses.burn?.time > 0);
    game.stop();
  });

  test(`Lithophone (${order}) dissipe à 0,45 s puis étourdit à 0,90 s depuis le point initial`, () => {
    const game = makeFusionGame('earth', 'sound', reverse);
    Object.assign(game.player, { x: 340, y: 270 });
    game.castFusion();
    game.processDelayed(.44);
    game.player.x = 150;
    for (const distance of [339, 341]) {
      game.spawnEnemyProjectile({ x: 340 + distance, y: 270 }, 0, 100, 8, '#fff');
    }
    game.processDelayed(.02);
    assert.equal(game.enemyProjectiles.length, 1);
    assert.equal(game.enemyProjectiles[0].x, 681);
    const near = Object.assign(game.spawnEnemy(), { x: 729, y: 270, hp: 10000 });
    const far = Object.assign(game.spawnEnemy(), { x: 780, y: 270, hp: 10000 });
    game.processDelayed(.43);
    assert.equal(near.statuses.stun, undefined);
    game.processDelayed(.02);
    assert.ok(near.statuses.stun?.time > 0);
    assert.equal(far.statuses.stun, undefined);
    game.stop();
  });

  test(`Hiver Vivant (${order}) absorbe trois tirs, laisse passer le quatrième et expire après 5,5 s`, () => {
    const game = makeFusionGame('ice', 'nature', reverse);
    const { player } = game;
    const hit = () => {
      game.spawnEnemyProjectile({ x: player.x - 100, y: player.y }, 0, 300, 8, '#fff');
      for (let frame = 0; frame < 20; frame++) game.updateProjectiles(1 / 60);
      assert.equal(game.enemyProjectiles.length, 0);
    };
    game.castFusion();
    assert.equal(game.frostPetals, 3);
    for (let frame = 0; frame < 90; frame++) game.update(1 / 60);
    assert.equal(player.invuln, 0);
    const hp = player.hp;
    for (const remaining of [2, 1, 0]) {
      hit();
      game.castFusion();
      assert.equal(game.frostPetals, remaining);
      assert.equal(player.hp, hp);
      const thorn = game.projectiles.at(-1);
      assert.equal(thorn.element, 'ice');
      assert.ok(thorn.vx < 0);
    }
    hit();
    assert.ok(player.hp < hp);
    player.cooldowns.fusion = 0;
    game.castFusion();
    for (let frame = 0; frame < 329; frame++) game.update(1 / 60);
    assert.equal(game.frostPetals, 3);
    game.update(1 / 60);
    game.update(1 / 60);
    assert.equal(game.frostPetals, 0);
    const afterExpiry = player.hp;
    hit();
    assert.ok(player.hp < afterExpiry);
    game.stop();
  });
}

test('au plafond de la dynastie, protéger le premier héritier et accepter une revanche', () => {
  const runtime = createRuntime();
  const { storage, validation } = runtime.LF;
  storage.load();
  const oldest = makeChild(runtime, 'FONDATEUR');
  const next = makeChild(runtime, 'NOUVEAU');
  storage.data.dynasty = intoRuntime(runtime, Array.from({ length: validation.LIMITS.maxDynasty },
    (_, index) => index ? { ...oldest, id: 'heir_' + index, code: null } : oldest));
  assert.equal(storage.save(), true);
  const before = runtime.localStorage.getItem(storage.key);
  assert.equal(storage.canArchive(oldest.id), true);
  assert.equal(storage.canArchive(next.id), false);
  assert.equal(storage.addOrUpdateHeir(next), null);
  assert.equal(storage.lastError.code, 'DYNASTY_FULL');
  assert.equal(storage.completeRun(next, makeResult(runtime, { essence: 50 })), null);
  assert.equal(runtime.localStorage.getItem(storage.key), before);
  assert.equal(storage.data.essence, 0);
  assert.equal(storage.completeRun(oldest, makeResult(runtime)).defeats, 1);
  assert.equal(storage.load().dynasty[0].id, oldest.id);
  assert.equal(storage.removeHeir('heir_1'), true);
  assert.equal(storage.canArchive(next.id), true);
  assert.ok(storage.addOrUpdateHeir(next));
});

test('la Sangsue respecte les esquives, le bouclier et la résistance des Années d’exil', () => {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  const child = LF.fusion.generateChild(LF.ORIGINS[0], LF.ORIGINS[1],
    { mentor: 'zero', discipline: 'engineer', event: 'exile' }, 'EXIL');
  const game = new LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  const p = game.player;
  assert.equal(p.statusResist, .35);
  p.phaseChance = 0;
  const source = { x: p.x, y: p.y, hp: 1, maxHp: 100 };
  const hit = () => {
    game.spawnEnemyProjectile(source, 0, 210, 8, '#fff', true);
    game.updateProjectiles(1 / 60);
  };
  p.dashTimer = .1;
  hit();
  p.dashTimer = 0;
  p.shieldReady = true;
  hit();
  assert.equal(source.hp, 1);
  const hp = p.hp;
  hit();
  assert.ok(p.hp < hp);
  assert.ok(Math.abs((source.hp - 1) - (hp - p.hp) * 2 * .65) < .00001);
  const healed = source.hp;
  hit();
  assert.equal(source.hp, healed);
});
