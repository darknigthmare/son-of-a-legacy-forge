import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

const route = ['warden', 'orchid', 'orbit'];
function fixture() {
  const rt = createRuntime({ arena: true });
  const { LF, timers } = rt;
  const s = LF.storage;
  s.load();
  s.data.progression.unlockedFeatures = [...LF.academy.roster.map(g => 'academy_' + g.id), 'quay_convoy'];
  assert.ok(s.save());
  const hero = makeChild(rt, 'GROUPE');
  function finish({ times = [10, 11, 12], ids = route, child = hero, hit = 0, damage = 0, ...options } = {}) {
    const run = new LF.academy.Relay(child, ids, options);
    for (const [i, t] of times.entries()) {
      const game = run.match(makeCanvas(), emptyHud());
      game.start();
      game.player.phaseChance = 0;
      game.time = Math.abs(t);
      if (t >= 0) {
        if (hit && i === 0) game.damagePlayer(hit, game.boss);
        game.damageEnemy(game.boss, 1e8);
      } else {
        game.boss.hp -= damage;
        game.damagePlayer(1e8, game.boss);
      }
      timers.runAll();
      game.stop();
    }
    return run;
  }
  return { ...rt, hero, s, finish, boards: () => s.data.progression.relays };
}

test('Palmarès · une seule écriture par résultat complet, aucune sur abandon', () => {
  const { finish, s, boards } = fixture();
  const before = s.export();
  assert.equal(finish({ times: [4, 5] }).archive(), null);
  assert.equal(s.export(), before);
  const win = finish();
  assert.equal(win.archive().record, true);
  const saved = s.export();
  win.archive();
  assert.equal(s.export(), saved);
  assert.deepEqual(plain(boards()[0].route), route);
  assert.deepEqual(plain(boards()[0].splits.map(r => r.time)), [10, 11, 12]);
  assert.equal(boards()[0].wins, 1);
  assert.equal(boards()[0].attempts, 1);
});

test('Palmarès · à la défaite comparer les gardiens vaincus, puis les dégâts au dernier', () => {
  const { finish, boards } = fixture();
  assert.ok(finish({ times: [-5], damage: 60 }).archive().record);
  assert.equal(finish({ times: [-2], damage: 50 }).archive().record, false);
  assert.ok(finish({ times: [-8], damage: 80 }).archive().record);
  assert.ok(finish({ times: [13, -8] }).archive().record);
  assert.equal(boards()[0].best.rows.length, 2);
  assert.equal(boards()[0].splits[1], null);
  assert.ok(finish().archive().record);
  assert.equal(finish({ times: [1, 2, -3] }).archive().record, false);
  assert.deepEqual(plain(boards()[0].splits.map(r => r.time)), [1, 2, 12]);
  assert.equal(boards()[0].best.rows[0].time, 10);
});

test('Palmarès · chrono complet puis PV, les records survivent au roulement des six essais', () => {
  const { finish, boards, s } = fixture();
  assert.ok(finish({ hit: 24 }).archive().record);
  assert.ok(finish({ hit: 10 }).archive().record);
  assert.equal(finish({ hit: 40 }).archive().record, false);
  assert.ok(finish({ times: [10, 10, 10], hit: 30 }).archive().record);
  for (let i = 0; i < 9; i++) finish({ times: [15, 15, 15 - i / 2] }).archive();
  s.load();
  const [board] = boards();
  assert.equal(board.attempts, 13);
  assert.equal(board.wins, 13);
  assert.equal(board.best.rows[1].time, 10);
  assert.equal(board.history.length, 6);
  assert.equal(board.history[0].rows[2].time, 11);
  assert.equal(board.splits[2].time, 10);
});

test('Palmarès · séparation par ordre, vitesse, héritier, équipement, fiche et rangs de combat', () => {
  const rt = fixture();
  const { finish, hero, s, boards } = rt;
  finish().archive();
  finish({ ids: [...route].reverse() }).archive();
  finish({ gear: 'boots' }).archive();
  finish({ slow: true }).archive();
  finish({ child: makeChild(rt, 'AUTRE') }).archive();
  const alternate = plain(hero);
  alternate.stats.power++;
  finish({ child: intoRuntime(rt, alternate) }).archive();
  s.data.progression.legacy.vitality = 2;
  finish().archive();
  s.data.progression.legacy.power = 2;
  finish().archive();
  assert.equal(boards().length, 8);
  s.data.progression.legacy.resonance = 3;
  finish().archive();
  assert.equal(boards().length, 8);
  assert.equal(boards()[0].attempts, 2);
  assert.ok(boards().slice(1).every(b => b.attempts === 1));
});

test('Palmarès · sauvegarde 1.7, campagne, réimport et réinitialisation', () => {
  const rt = fixture();
  const { LF, hero, s, boards, finish } = rt;
  assert.ok(s.addOrUpdateHeir(hero, makeResult(rt)));
  const old = JSON.parse(s.export());
  old.version = '1.7.0';
  old.schemaVersion = 6;
  delete old.progression.relays;
  s.import(JSON.stringify(old));
  assert.equal(s.lastWarnings.length, 0);
  assert.ok(s.setDraft(intoRuntime(rt, { mode: 'campaign', child: hero, seed: hero.seed })));
  const main = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  assert.ok(s.setActiveRun(main.exportCheckpoint('wave-start')));
  const before = plain(s.data);
  finish().archive();
  s.load();
  for (const key of ['dynasty', 'activeRun', 'activeDraft', 'statistics', 'essence', 'settings'])
    assert.deepEqual(plain(s.data[key]), before[key]);
  assert.deepEqual(plain(s.data.progression.unlockedFeatures), before.progression.unlockedFeatures);
  const backup = s.export(), saved = plain(boards());
  s.reset();
  assert.equal(boards(), undefined);
  s.import(backup);
  assert.deepEqual(plain(boards()), saved);
  s.import(JSON.stringify(old));
  assert.equal(boards(), undefined);
});

test('Palmarès · saturation, réessai, onglet concurrent', () => {
  const rt = fixture();
  const { finish, s, localStorage, boards } = rt;
  const win = finish(), disk = localStorage.getItem(s.key);
  localStorage.failWrites = true;
  assert.equal(win.archive(), null);
  assert.equal(localStorage.getItem(s.key), disk);
  assert.equal(boards(), undefined);
  localStorage.failWrites = false;
  assert.ok(win.archive());
  const stale = finish();
  const other = createRuntime({ arena: true, localStorage }).LF.storage;
  other.load();
  other.reset();
  const fresh = localStorage.getItem(s.key);
  assert.equal(stale.archive(), null);
  assert.equal(s.lastError.code, 'STALE_SAVE');
  assert.equal(localStorage.getItem(s.key), fresh);
});

test('Palmarès · les 336 parcours restent disponibles, un nouveau retire le moins récent', () => {
  const { finish, s, boards, LF } = fixture();
  finish().archive();
  const [base] = plain(boards());
  const ids = [...LF.academy.unlocked()];
  const data = JSON.parse(s.export());
  data.progression.relays = [];
  for (const a of ids) for (const b of ids) for (const c of ids) {
    if (new Set([a,b,c]).size === 3) data.progression.relays.push({ ...base, route: [a,b,c] });
  }
  s.import(JSON.stringify(data));
  assert.equal(boards().length, LF.validation.LIMITS.maxRelayBoards);
  const oldest = plain(boards().at(-1).route);
  assert.equal(finish({ ids: oldest }).archive().replaced, false);
  const dropped = plain(boards().at(-1).route);
  assert.ok(finish({ gear: 'boots' }).archive().replaced);
  assert.equal(boards().length, 336);
  assert.deepEqual(plain(boards()[1].route), oldest);
  assert.equal(boards().some(b => b.route.join() === dropped.join()), false);
});

test('Palmarès · validation stricte et conservation du fichier original illisible', () => {
  const { finish, s, localStorage } = fixture();
  finish().archive();
  for (const mutate of [
    b => b.route[1] = 'warden', b => b.route[0] = 'constructor', b => b.gear = 'gants',
    b => b.wins++, b => b.splits[0] = null, b => b.slow = 1, b => b.power = 6,
    b => b.history[0].rows[1].hp = 0, b => b.best.rows[2].time = -4,
    b => b.history = Array(7).fill(b.best), b => b.best.at = 'hier'
  ]) {
    const obj = JSON.parse(s.export());
    mutate(obj.progression.relays[0]);
    const preview = s.previewImport(JSON.stringify(obj));
    assert.equal(preview.issues.length, 1);
    assert.equal(preview.data.progression.relays.length, 0);
  }
  const raw = JSON.parse(s.export());
  raw.progression.relays.push(raw.progression.relays[0]);
  const serialized = JSON.stringify(raw);
  localStorage.setItem(s.key, serialized);
  s.load();
  assert.equal(s.lastLoadError.code, 'PARTIAL_SAVE');
  assert.equal(s.data.progression.relays.length, 1);
  assert.equal(localStorage.getItem(s.key), serialized);
});
