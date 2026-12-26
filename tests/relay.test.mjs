import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

const route = ['warden', 'orchid', 'orbit'];
function fixture() {
  const rt = createRuntime({ arena: true });
  const { LF } = rt;
  LF.storage.load();
  const hero = makeChild(rt, 'PASSAGE');
  LF.storage.data.progression.unlockedFeatures = LF.academy.roster.map(g => 'academy_' + g.id);
  assert.ok(LF.storage.save());
  function match(relay, callbacks) {
    const game = relay.match(makeCanvas(), emptyHud(), callbacks);
    game.start();
    return game;
  }
  function finish(game, hp) {
    game.player.hp = hp;
    game.damageEnemy(game.boss, 1e8);
    assert.ok(game.ended);
    rt.timers.runAll();
    game.stop();
  }
  return { ...rt, hero, Relay: LF.academy.Relay, match, finish };
}

test('Relais · trois gardiens distincts déjà découverts et équipement connu', () => {
  const { LF, Relay, hero } = fixture();
  for (const bad of [null, [], ['warden'], ['warden', 'silk', 'warden'], ['constructor', 'silk', 'maw'], [...route, 'tide']])
    assert.throws(() => new Relay(hero, bad), /trois gardiens/);
  assert.throws(() => new Relay(hero, route, { gear: 'prototype' }), /Équipement/);
  LF.storage.data.progression.unlockedFeatures = ['academy_warden', 'academy_orbit'];
  assert.throws(() => new Relay(hero, route), /trois gardiens/);
  assert.throws(() => LF.academy.create(makeCanvas(), hero, emptyHud(), { id: 'warden', lesson: 'relay' }), /indisponible/);
});

test('Relais · les 336 parcours sont disponibles une fois les huit rencontres enregistrées', () => {
  const { LF, Relay, hero } = fixture();
  const ids = [...LF.academy.unlocked()];
  const routes = new Set();
  for (const a of ids) for (const b of ids) for (const c of ids) {
    if (new Set([a,b,c]).size !== 3) continue;
    const run = new Relay(hero, [a,b,c]);
    routes.add(run.route.join('/'));
  }
  assert.equal(routes.size, 336);
});

test('Relais · PV fractionnaires, réinitialisation des pouvoirs, météo et double clic', () => {
  const { Relay, hero, match, finish, LF, timers } = fixture();
  const original = plain(hero);
  const run = new Relay(hero, route, { gear: 'fang', slow: true });
  assert.equal(run.next, 'warden');
  const first = match(run);
  assert.equal(first.child.gear, 'fang');
  assert.equal(first.drill, false);
  assert.equal(first.slow, true);
  assert.throws(() => match(run), /déjà lancée/);
  first.castAbility('a');
  first.castAbility('b');
  first.castFusion();
  first.update(.03);
  assert.ok(first.player.cooldowns.a > 0);
  assert.equal(first.weather.index, 0);
  const hp = first.player.maxHp * .7315;
  finish(first, hp);
  assert.equal(run.rows.length, 1);
  assert.equal(run.next, 'orchid');
  first.callbacks.onEnd({ victory: true });
  assert.equal(run.rows.length, 1);
  const second = match(run);
  assert.ok(second instanceof LF.LostGame);
  assert.equal(second.secret, true);
  assert.equal(second.child.gear, 'fang');
  assert.equal(second.player.hp, hp);
  assert.equal(second.player.damage, first.player.damage);
  assert.deepEqual(plain(second.player.cooldowns), { a: 0, b: 0, fusion: 0 });
  assert.deepEqual(plain(second.relics), []);
  assert.equal(second.fusionAura, 0);
  second.update(.03);
  assert.equal(second.weather.index, 3);
  first.callbacks.onEnd({ victory: true });
  assert.equal(run.rows.length, 1);
  finish(second, .378);
  const last = match(run);
  assert.equal(last.player.hp, .378);
  assert.equal(last.secret, false);
  last.update(.03);
  assert.equal(last.weather.index, 5);
  last.healPlayer(7, false);
  const healed = last.player.hp;
  assert.ok(healed > .378);
  finish(last, healed);
  timers.runAll();
  const report = run.report();
  assert.ok(run.done && report.victory);
  assert.equal(report.cleared, 3);
  assert.equal(report.rows[2].startHP, .378);
  assert.equal(report.hp, healed);
  assert.equal(run.next, undefined);
  assert.throws(() => match(run), /terminé/);
  assert.deepEqual(plain(hero), original);
});

test('Relais · la défaite arrête la série et le nouvel essai garde le même équipement', () => {
  const { Relay, hero, match, finish, timers } = fixture();
  const run = new Relay(hero, route, { gear: 'boots', slow: true });
  const a = match(run);
  a.update(.1);
  finish(a, 50.413);
  const b = match(run);
  b.player.phaseChance = 0;
  b.update(.1);
  b.damagePlayer(1e6, b.boss);
  timers.runAll();
  assert.ok(run.done);
  assert.equal(run.next, undefined);
  assert.equal(run.report().victory, false);
  assert.equal(run.report().cleared, 1);
  assert.equal(run.report().hp, 0);
  assert.equal(run.report().hits, 1);
  assert.ok(Math.abs(run.report().time - .14) < 1e-8);
  assert.throws(() => match(run), /terminé/);
  assert.throws(() => run.replay('unknown'), /Ordre/);
  const replay = run.replay('reverse');
  assert.equal(replay.hero.gear, 'boots');
  assert.equal(replay.slow, true);
  assert.equal(replay.next, 'orbit');
  assert.equal(replay.previous.cleared, 1);
  assert.equal(replay.rows.length, 0);
  assert.deepEqual([...replay.route], route.slice().reverse());
  assert.deepEqual([...run.replay('rotate').route], ['orchid','orbit','warden']);
  assert.deepEqual([...run.route], route);
  const fresh = match(replay);
  assert.equal(fresh.player.hp, fresh.player.maxHp);
  assert.equal(fresh.player.speed, a.player.speed);
  assert.deepEqual(plain(replay.replay().previous), plain(run.report()));
  fresh.stop();
});

test('Relais · identité des deux sauvegardes et du brouillon après trois victoires et un abandon', () => {
  const rt = fixture();
  const { hero, LF, localStorage, Relay, match, finish, timers } = rt;
  const s = LF.storage;
  const legend = s.addOrUpdateHeir(makeChild(rt, 'AUTRE'), makeResult(rt, { victory: true }));
  const lost = new LF.LostGame(makeCanvas(), legend, emptyHud(), { onCheckpoint: p => s.setExpedition(p) });
  lost.start();
  lost.startWave();
  const main = new LF.ArenaGame(makeCanvas(), hero, emptyHud());
  assert.ok(s.setDraft(intoRuntime(rt, { mode: 'campaign', child: hero, seed: hero.seed })));
  main.wave = 4;
  assert.ok(s.setActiveRun(main.exportCheckpoint('wave-start')));
  const disk = localStorage.getItem(s.key), before = s.export();
  const run = new Relay(s.data.activeDraft.child, route, { gear: 'fang' });
  for (let i = 0; i < 3; i++) {
    const game = match(run);
    assert.equal(game.callbacks.onCheckpoint, undefined);
    assert.equal(game.child.gear, 'fang');
    finish(game, 90 - i * 10);
  }
  assert.equal(run.report().victory, true);
  const again = run.replay();
  assert.deepEqual(plain(again.previous), plain(run.report()));
  const stopped = match(again);
  stopped.damageEnemy(stopped.boss, 1e8);
  stopped.stop();
  timers.runAll();
  assert.equal(again.rows.length, 0);
  assert.equal(localStorage.getItem(s.key), disk);
  assert.equal(s.export(), before);
});

test('Relais · la comparaison conserve uniquement l’essai précédent et distingue les rangs', () => {
  const { Relay, hero, match, finish, LF } = fixture();
  let run = new Relay(hero, ['levy','progenitor','tide']);
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 3; i++) {
      const game = match(run);
      assert.equal(game.guardian.id, run.route[i]);
      if (i < n) {
        game.player.phaseChance = 0;
        game.damagePlayer(10, game.boss);
      }
      finish(game, game.player.hp);
    }
    const report = run.report();
    assert.equal(report.hits, n);
    assert.equal(report.cleared, 3);
    assert.ok(LF.academy.rank(report).startsWith(n ? 'Argent' : 'Or'));
    if (n > 0) {
      assert.equal(run.previous.hits, n - 1);
      assert.equal(run.previous.previous, undefined);
    }
    run = run.replay('rotate');
  }
});
