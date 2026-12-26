import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain } from './runtime.mjs';

function trial(gift = 'a', uses) {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  vm.runInContext('Math.random = LF.utils.seeded(123)', runtime.context);
  const child = makeChild(runtime, 'INVERSE');
  child.legend = true;
  if (uses) child.runHistory.push(makeResult(runtime, { victory: true, abilityUses: uses }));
  const events = [];
  const results = [];
  const game = new LF.ReverseGame(makeCanvas(), child, emptyHud(), {
    gift, quality: 'low',
    onChapter: () => events.push('chapter'),
    onUpgrade: () => events.push('upgrade'),
    onCheckpoint: () => events.push('checkpoint'),
    onEnd: result => results.push(plain(result))
  });
  game.start();
  return { ...runtime, game, results, events, child };
}

// Same fixed step as the arena loop, without a real display or wall clock.
function run(game, seconds, control) {
  for (let step = 0; step < Math.round(seconds * 50) && !game.ended; step++) {
    control?.(game);
    game.update(.02);
    if (!game.paused) game.runTime += .02;
  }
}

test('le miroir lit la dernière mission mesurée et verrouille son tir annoncé', () => {
  const { game, child, LF } = trial('a', { a: 2, b: 4, fusion: 1 });
  child.runHistory.push({ abilityUses: { a: 0, b: 0, fusion: 0 } });
  assert.equal(LF.ReverseGame.mirrorFor(child), 'b');
  run(game, 3.6);
  assert.equal(game.realmIndex, 2);
  assert.equal(game.boss.warning.slot, 'b');
  game.castAbility('a', true);
  assert.equal(game.mirrorSlot, 'b');
  run(game, .72);
  assert.equal(game.enemyProjectiles.length, 3);
  assert.ok(game.enemyProjectiles.every(s => s.homing && s.color === LF.ELEMENTS.electric.color));
});

test('sans historique, le reflet apprend des gestes réellement lancés et respecte la pause', () => {
  const { game } = trial();
  assert.equal(game.mirrorSlot, null);
  run(game, 2.4);
  game.setPaused(true);
  const time = game.time;
  game.castAbility('b');
  run(game, 3);
  assert.equal(game.time, time);
  assert.equal(game.mirrorSlot, null);
  game.setPaused(false);
  game.castAbility('a', true);
  assert.equal(game.mirrorSlot, 'a');
  run(game, 2);
  assert.ok(game.enemyProjectiles.some(s => s.color === '#ff6b4a'));
});

test('le Clone récupère dans le cercle, la pause fige le délai et la perte du Clone termine la tentative', () => {
  const { game, results, timers } = trial();
  run(game, 2.3);
  game.damageEnemy(game.boss, 9000);
  run(game, 3.8);
  assert.equal(game.cleared, 1);
  game.clone.hp = 75;
  run(game, 1);
  assert.ok(game.clone.hp > 77);
  const elapsed = game.elapsed;
  game.setPaused(true);
  run(game, 20);
  assert.equal(game.elapsed, elapsed);
  game.setPaused(false);
  run(game, 18);
  timers.runAll();
  assert.equal(game.clone.hp, 0);
  assert.equal(results.length, 1);
  assert.equal(results[0].cleared, 1);
  assert.equal(results[0].victory, false);
  assert.match(results[0].epilogue, /Clone/);
});

test('la Nurserie exige le bon geste dans le cercle et le prototype combat avec les éléments reçus', () => {
  for (const gift of ['a', 'b', 'fusion']) {
    const { game, child } = trial(gift);
    game.cleared = 2;
    game.enterRealm(2);
    run(game, 2.4);
    const cast = slot => slot === 'fusion' ? game.castFusion(true) : game.castAbility(slot, true);
    cast(gift);
    assert.equal(game.transmitted, false);
    assert.equal(game.player.cooldowns[gift], 0);
    game.player.y = game.height / 2;
    cast(gift === 'a' ? 'b' : 'a');
    run(game, .5);
    assert.equal(game.transmitted, false);
    assert.equal(game.boss, null);
    game.setPaused(true);
    cast(gift);
    assert.equal(game.transmitted, false);
    game.setPaused(false);
    cast(gift);
    assert.equal(game.transmitted, true);
    assert.equal(game.boss.bossType, 'warden');
    const before = game.boss.hp;
    game.projectiles.length = game.delayedActions.length = 0;
    game.assist(.25);
    assert.deepEqual(plain(game.projectiles.map(p => p.element)),
      gift === 'fusion' ? ['fire', 'electric'] : [gift === 'a' ? 'fire' : 'electric']);
    run(game, .45);
    assert.ok(game.boss.hp < before, 'le prototype atteint effectivement Null');
    assert.equal(child.legend, true);
  }
});

test('trois épreuves terminées au tir et aux pouvoirs, sans récompense de campagne ni modification de la Légende', () => {
  const { game, results, events, timers, child, LF } = trial('fusion', { fusion: 3 });
  const original = plain(child);
  const before = plain(LF.storage.data);
  game.touchBasic = true;
  run(game, 100, g => {
    if (!g.waveActive) return;
    if (g.prototype && !g.transmitted) {
      g.touchVector.y = g.inCircle() ? 0 : -1;
      if (g.inCircle()) g.castFusion(true);
      return;
    }
    if (g.clone && g.elapsed < 2) return;
    game.castAbility('a', true);
    game.castAbility('b', true);
    game.castFusion(true);
  });
  timers.runAll();
  assert.equal(game.cleared, 3);
  assert.equal(results.length, 1);
  assert.equal(results[0].victory, true);
  assert.equal(results[0].gift, 'fusion');
  assert.match(results[0].epilogue, /prototype/);
  assert.ok(results[0].score >= 9000 && results[0].kills > 2 && results[0].time > 18);
  assert.equal('essence' in results[0], false);
  assert.deepEqual(events, []);
  assert.deepEqual(plain(child), original);
  assert.deepEqual(plain(LF.storage.data), before);
});

test('défaite, abandon et arrêt ne produisent jamais deux bilans ni de rappel tardif', () => {
  const { game, timers, results } = trial('b');
  game.damagePlayer(9999);
  game.end(false);
  timers.runAll();
  assert.equal(results.length, 1);
  assert.equal(results[0].cleared, 0);
  assert.equal(results[0].victory, false);
  const next = trial('fusion');
  next.game.setPaused(true);
  next.game.end(false);
  next.game.stop();
  next.timers.runAll();
  assert.deepEqual(next.results, []);
});
