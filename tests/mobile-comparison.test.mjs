import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain } from './runtime.mjs';

function session(save) {
  const rt = createRuntime({ arena: true });
  const { LF } = rt;
  const s = LF.storage;
  s.load();
  if (save) s.import(save);
  else s.addOrUpdateHeir(makeChild(rt, 'GRAINE_PERSONNELLE'), makeResult(rt));
  function start(duration = 30) {
    const game = new LF.device.DeviceGame(makeCanvas(), emptyHud(), { duration });
    game.start();
    return game;
  }
  function finish() {
    const game = start();
    game.measure.frames.push(10, 15, 20, 25);
    game.measure.commands.push(31, 48);
    game.measure.layout('Portrait', '', true);
    game.measure.layout('Paysage', '', false);
    game.time = 30;
    game.end(true);
    game.stop();
    return LF.device.report(game, [3,0,0,0,0]);
  }
  return { ...rt, s, ...LF.device, start, finish };
}

test('REP1 · réimportation compatible sans identité, historique, date brute ni données du joueur', () => {
  const source = session();
  const destination = session(source.s.export());
  const a = source.finish();
  const code = source.encodeReport(a);
  assert.match(code, /^REP1-/);
  const b = destination.finish();
  assert.ok(destination.s.data.revision > source.s.data.revision);
  assert.deepEqual(plain(a), plain(destination.decodeReport(code)));
  assert.deepEqual(plain(source.differences(a, b)), []);
  assert.deepEqual(plain(b.frames), [4,15,25]);
  assert.deepEqual(plain(b.commands), [2,31,48]);
  assert.equal(b.portrait, true);
  assert.equal(b.landscape, false);
  assert.deepEqual(plain(b.manual), [3,0,0,0,0]);
  const raw = JSON.stringify(source.LF.utils.decodeData(code.slice(5)));
  const heir = source.s.data.dynasty[0];
  for (const value of [heir.id, heir.name, heir.seed, source.s.data.createdAt, 'dynasty', 'activeRun', 'progression']) {
    assert.ok(!raw.includes(value), value);
  }
  destination.s.data.essence++;
  assert.match(String(source.differences(a, destination.finish())), /sauvegardes différentes/);
});

test('REP1 · distingue une révision, un profil partiel, un essai court et des graphismes différents', () => {
  const s = session();
  const a = s.finish();
  s.s.data.settings.quality = 'medium';
  const b = s.finish();
  assert.equal(a.reference, b.reference);
  assert.match(String(s.differences(a, b)), /réglages visuels/);
  const g = s.start(600);
  g.update(.01);
  g.end(false);
  const c = s.report(g, [1,0,0,2,1]);
  c.reference = null;
  c.version = '1.0.0';
  assert.deepEqual(plain(s.differences(a, c)), [
    'sauvegarde illisible', 'versions différentes', 'durées différentes', 'séance écourtée', 'réglages visuels différents', 'mesures d’images absentes'
  ]);
  assert.equal(c.portrait, null);
  g.stop();
});

test('REP1 · rejette champs libres, charges mal formées ou trop longues et relevés incohérents', () => {
  const s = session();
  const a = s.finish();
  for (const text of [null, '', 'REP1-////', 'REP1-' + 'A'.repeat(2100), 'SOA1-AAAA', 'REP1-e30']) {
    assert.throws(() => s.decodeReport(text), /Relevé invalide/);
  }
  for (const fields of [
    {manual:[1, 0, 'oui', 1, 2]}, {manual:[3]}, {manual:[7, 0, 0, 0, 0]},
    {duration:60}, {elapsed:31}, {quality:'ultra'}, {reduced:'non'}, {returns:1,hidden:0},
    {reference:-1}, {first:[1,1,1]}, {frames:[25, 16, 8]}, {commands:[0,0,0]},
    {name:'Identité'}, {version:'<script>'}, {dashes:-1}, {portrait:'non'}, {last:[2,2,2]}
  ]) {
    assert.throws(() => s.decodeReport(s.encodeReport({...a, ...fields})), /Relevé invalide/);
  }
});

test('Endurance · 20 séquences bornées, 600 secondes jouées, mesures du début et de la fin, aucune sauvegarde', () => {
  const s = session();
  const before = s.localStorage.getItem(s.s.key);
  const g = s.start(600);
  let entries = 0, max = 0;
  const spawn = g.spawnEnemy.bind(g);
  g.spawnEnemy = (...args) => { entries++; return spawn(...args); };
  for (let step = 0; step < 18010 && !g.ended; step++) {
    g.measure.frame(step * 33.3);
    g.update(1 / 30);
    max = Math.max(max, g.enemies.length);
    if (step === 123) {
      g.setPaused(true);
      const time = g.time;
      g.update(2);
      assert.equal(g.time, time);
      g.setPaused(false);
    }
  }
  assert.ok(g.ended);
  assert.equal(g.sequence, 20);
  assert.equal(g.time, 600);
  assert.equal(entries, 480);
  assert.ok(max <= 24);
  assert.ok(g.knockouts > 0);
  const report = s.decodeReport(s.encodeReport(s.report(g, [3,0,0,0,0])));
  assert.ok(report.first[0] > 1700);
  assert.ok(report.last[0] > 1700);
  assert.equal(report.last[2], 33.3);
  assert.equal(report.first[2], 33.3);
  g.stop();
  assert.equal(s.localStorage.getItem(s.s.key), before);
  const other = s.start(900);
  assert.equal(other.duration, 30);
  other.stop();
});
