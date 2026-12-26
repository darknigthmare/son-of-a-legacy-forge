import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, intoRuntime, plain } from './runtime.mjs';

function session() {
  const rt = createRuntime({ arena: true });
  const { LF } = rt;
  LF.storage.load();
  const reports = [];
  const start = () => {
    const game = new LF.device.DeviceGame(makeCanvas(), emptyHud(), {
      onCheckpoint: () => assert.fail('Le diagnostic ne crée aucune sauvegarde.'),
      onPause: instance => instance.setPaused(true),
      onEnd: instance => reports.push(instance.time)
    });
    game.start();
    return game;
  };
  return { ...rt, start, reports, ...LF.device };
}

test('Diagnostic · les intervalles en pause et commandes interrompues restent hors mesure', () => {
  const { Measures, timing } = session();
  const m = new Measures();
  assert.equal(timing(m.frames), 'aucune mesure');
  for (const t of [5, 15, 15, 35, 40]) m.frame(t);
  m.pending.push(31, 35);
  m.drawn(42);
  m.pending.push(49);
  m.touches.add(7);
  m.visibility(true, true);
  m.visibility(false, true);
  m.visibility(false, true);
  m.frame(5000);
  m.frame(5011);
  m.drawn(5012);
  assert.deepEqual(plain(m.frames), [10,20,5,11]);
  assert.deepEqual(plain(m.commands), [11,7]);
  assert.equal(m.touches.size, 0);
  assert.equal(m.returns, 1);
  assert.equal(m.hidden, 1);
  assert.match(timing(m.frames), /médiane 10,0 ms · P95 20,0 ms/);
  m.visibility(true, true);
  m.visibility(false, false);
  assert.equal(m.returns, 1);
});

test('Diagnostic · cibles petites, invisibles, superposées, bords et rotation', () => {
  const { targets, Measures } = session();
  const sample = [
    { name:'Stick', left:0, top:1, width:64, height:64, hit:true },
    { name:'Tir', left:60, top:5, width:40, height:45, hit:true },
    { name:'A', left:110, top:5, width:48, height:48, hit:false },
    { name:'B', left:200, top:5, width:48, height:48, hit:true },
    { name:'Fusion', left:0, top:5, width:0, height:0, hit:false }
  ];
  const line = targets(sample, 220, 100);
  assert.match(line, /4\/7/);
  assert.match(line, /44 px CSS · Tir/);
  assert.match(line, /vérifier · A, B/);
  assert.match(line, /Stick\/Tir/);
  assert.doesNotMatch(line, /Fusion/);
  assert.doesNotMatch(targets([{...sample[0], width:43.99998}],100,100),/sous 44/);
  const m = new Measures();
  for (const mode of ['Portrait', 'Portrait', 'Paysage', 'Portrait']) m.layout(mode, line);
  assert.equal(m.turns, 2);
  assert.equal(m.layouts.size, 2);
});

test('Diagnostic · même héros, même équipement et mêmes arrivées malgré les rangs et le tir', () => {
  const { LF, start } = session();
  const a = start();
  Object.assign(LF.storage.data.progression.legacy, { power: 5, vitality: 5 });
  LF.storage.data.settings.quality = 'low';
  const b = start();
  assert.equal(a.child.id, b.child.id);
  assert.equal(a.child.gear, 'seal');
  assert.equal(a.player.damage, b.player.damage);
  assert.equal(a.player.maxHp, b.player.maxHp);
  assert.equal(b.quality, 'low');
  assert.equal(a.spawnQueue.length, 24);
  assert.deepEqual(plain(a.spawnQueue), plain(b.spawnQueue));
  a.castAbility('a');
  a.castAbility('b');
  a.castFusion();
  const coords = e => [e.x, e.y, e.attackTimer, e.type];
  for (const type of ['crawler', 'shooter', 'brute']) assert.deepEqual(coords(a.spawnEnemy(type)), coords(b.spawnEnemy(type)));
  a.stop();
  b.stop();
});

test('Un appui entre deux images donne un seul tir, sans contourner la recharge ni la pause',()=>{
  const game=session().start();
  game.firstShot();
  game.firstShot();
  game.touchBasic=true;
  game.update(1/60);
  assert.equal(game.stats.shots,1);
  game.player.fireTimer=0;
  game.setPaused(true);
  game.firstShot();
  assert.equal(game.stats.shots,1);
  game.setPaused(false);
  game.firstShot();
  assert.equal(game.stats.shots,2);
  game.stop();
});

test('Diagnostic · duo tactile simultané réellement actif et remise à zéro à la pause', () => {
  const { start } = session();
  const g = start();
  const m = g.measure;
  g.touchStickId = 2;
  g.touchShotId = 5;
  g.touchVector.x = 1;
  g.touchBasic = true;
  m.touches.add(2);
  g.update(.01);
  g.updateHud();
  assert.equal(m.multitouch, false);
  m.touches.add(5);
  g.updateHud();
  assert.ok(m.multitouch);
  const time = g.time;
  g.callbacks.onPause(g);
  assert.ok(g.paused && m.cleared);
  assert.equal(m.touches.size, 0);
  g.update(1);
  assert.equal(g.time, time);
  g.setPaused(false);
  g.update(.01);
  assert.ok(g.time > time);
  assert.equal(g.touchBasic, false);
  assert.equal(g.touchVector.x, 0);
  g.stop();
  assert.equal(g.boundEvents.length, 0);
});

test('Diagnostic · K.-O., fin automatique unique, aucune écriture des deux campagnes ni des réglages', () => {
  const rt = session();
  const { LF, reports, timers, start, localStorage } = rt;
  const s = LF.storage, hero = makeChild(rt);
  const legend = s.addOrUpdateHeir(makeChild(rt, 'G2'), makeResult(rt, { victory: true }));
  const lost = new LF.LostGame(makeCanvas(), legend, emptyHud(), { onCheckpoint: p => s.setExpedition(p) });
  lost.start();
  lost.startWave();
  const main = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  assert.ok(s.setDraft(intoRuntime(rt, { mode: 'campaign', child: hero, seed: hero.seed })));
  assert.ok(s.setActiveRun(main.exportCheckpoint('wave-start')));
  const disk = localStorage.getItem(s.key), before = s.export();
  const g = start();
  g.player.phaseChance = 0;
  g.damagePlayer(1e6, { x: 0, y: 0 });
  assert.equal(g.knockouts, 1);
  assert.equal(g.player.hp, g.player.maxHp);
  assert.equal(g.ended, false);
  for (let i = 0; i < 1801; i++) g.update(1 / 60);
  assert.ok(g.ended);
  assert.equal(g.player.level, 1);
  assert.equal(g.time, 30);
  assert.equal(g.measure.cleared, false, 'La clôture ne doit pas compter comme une pause manuelle.');
  g.end(false);
  timers.runAll();
  assert.deepEqual(reports, [30]);
  g.stop();
  assert.equal(localStorage.getItem(s.key), disk);
  assert.equal(s.export(), before);
});

test('Diagnostic · bilan écourté sans identifiant ni nom et annulation de la sortie tardive', () => {
  const { start, timers, reports, readings } = session();
  const g = start();
  g.child.name = 'Secret du joueur';
  g.child.id = 'heir_donnee_000';
  g.update(.01);
  g.end(false);
  const summary = JSON.stringify(readings(g, { effect: 'coupé', voice: 'coupée', captions: 'affichés' }));
  assert.match(summary, /écourtée/);
  assert.match(summary, /coupée/);
  assert.match(summary, /affichés/);
  assert.doesNotMatch(summary, /Secret du joueur|heir_donnee_000/);
  g.stop();
  timers.runAll();
  assert.equal(reports.length, 0);
});
