import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, makeCanvas, makeChild, emptyHud, plain } from './runtime.mjs';

function start(index = 0, callbacks = {}) {
  const runtime = createRuntime({ arena: true });
  const { LF } = runtime;
  const opts = { expansion: index >= 3, ...callbacks };
  const game = new LF.ArenaGame(makeCanvas(), makeChild(runtime, 'CLIMAT'), emptyHud(), opts);
  assert.equal(typeof LF.weather?.draw, 'function');
  assert.equal(typeof LF.weather?.update, 'function');
  game.realmIndex = index % 3;
  game.startWave();
  game.update(.01);
  return { runtime, LF, game, relic: game.weather?.relics[0] };
}

function breakFirst(index, callbacks) {
  const result = start(index, callbacks);
  const { game, relic } = result;
  game.damageArea(relic.x, relic.y, 3, 10, 'ice');
  game.damageLine(relic.x - 100, relic.y, relic.x + 100, relic.y, 1, 10, 'ice');
  assert.equal(relic.hp, 0);
  assert.equal(relic.life, 3);
  Object.assign(game.player, { x: relic.x, y: relic.y });
  return result;
}

test('deux impacts distincts, sans dévier les projectiles ni modifier les statistiques de tir', () => {
  const { game, relic } = start();
  const fire = speed => game.spawnPlayerProjectile({
    x: relic.x - (speed > 500 ? 60 : 1), y: relic.y, angle: 0, speed, pierce: 2
  });
  fire(50);
  for (let i = 0; i < 10; i++) game.updateProjectiles(.02);
  assert.equal(relic.hp, 1);
  fire(6000);
  game.updateProjectiles(.02);
  assert.equal(relic.hp, 0);
  assert.equal(game.projectiles.length, 2);
  assert.equal(game.projectiles[1].pierce, 2);
  assert.equal(game.stats.hits, 0);
  assert.equal(game.stats.kills, 0);
  game.update(.02);
  game.damageArea(relic.x, relic.y, 100, 90, 'fire');
  assert.ok(relic.life < 3);
});

test('la course traverse une capsule sans effet et une seule esquive la brise', () => {
  const { game, relic } = start();
  const p = game.player;
  Object.assign(p, { x: relic.x, y: relic.y });
  game.update(.02);
  assert.equal(relic.hp, 2);
  game.dash();
  game.update(.02);
  assert.equal(relic.hp, 0);
  assert.ok(relic.life > 0);
  assert.equal(p.hp, p.maxHp);
});

test('reprise au début de la vague, emplacement stable quel que soit le niveau graphique', () => {
  const { game, LF } = breakFirst(0, { quality: 'low' });
  const restored = new LF.ArenaGame(makeCanvas(), game.child, emptyHud(), { quality: 'high' });
  assert.equal(restored.restoreCheckpoint(game.exportCheckpoint()), true);
  restored.startRestoredCheckpoint();
  restored.update(.01);
  const coords = g => plain(g.weather.relics.map(({ x, y }) => [x, y]));
  assert.deepEqual(coords(restored), coords(game));
  assert.equal(restored.weather.relics[0].hp, 2);
  game.startWave();
  game.update(.01);
  assert.notDeepEqual(coords(restored), coords(game));
  assert.equal(game.weather.relics[0].hp, 2);
});

test('la pause, la fin de vague, le laboratoire et les Archives ne déclenchent aucun effet', () => {
  const { game, LF, relic } = breakFirst(0);
  game.player.cooldowns.a = 10;
  game.setPaused(true);
  LF.weather.update(game, 1);
  assert.equal(relic.life, 3);
  assert.equal(game.player.cooldowns.a, 10);
  game.setPaused(false);
  game.waveActive = false;
  LF.weather.update(game, 1);
  assert.equal(game.player.cooldowns.a, 10);
  for (const opts of [{ lab: true }, { reverse: true }]) {
    const { game: other } = start(0, opts);
    other.damageArea(0, 0, 2000, 10, 'fire');
    assert.equal(other.weather, undefined);
  }
});

test('Nurserie, accélération de A et B uniquement dans le cercle, plafonnée à trois secondes', () => {
  const { game, LF, relic } = breakFirst(0);
  const cd = game.player.cooldowns;
  Object.assign(cd, { a: 10, b: .1, fusion: 30 });
  game.player.x += 120;
  LF.weather.update(game, .5);
  assert.equal(cd.a, 10);
  game.player.x = relic.x;
  LF.weather.update(game, 2.8);
  assert.deepEqual(plain(cd), { a: 8.75, b: 0, fusion: 30 });
  assert.equal(relic.life, 0);
});

test('Déchets, soin limité par la durée, la vie maximale et la mort', () => {
  const { game, LF } = breakFirst(1);
  const p = game.player;
  p.healBonus = 1;
  p.hp = p.maxHp - 10;
  LF.weather.update(game, 1);
  assert.equal(p.hp, p.maxHp - 7);
  p.hp = p.maxHp - .5;
  LF.weather.update(game, 1);
  assert.equal(p.hp, p.maxHp);
  p.hp = 0;
  LF.weather.update(game, 1);
  assert.equal(p.hp, 0);
});

test('Couronne, quatre tirs absorbés avant la collision, aucune suppression en dehors du cercle', () => {
  const { game, relic } = breakFirst(2);
  game.player.x += 280;
  const distant = { x: relic.x + 190, y: relic.y };
  game.spawnEnemyProjectile(distant, 0, 1, 10, '#fff');
  for (let i = 0; i < 5; i++) game.spawnEnemyProjectile(relic, 0, 1, 10, '#fff');
  game.update(.02);
  assert.equal(relic.charges, 0);
  assert.equal(relic.life, 0);
  assert.equal(game.enemyProjectiles.length, 2);
  assert.equal(game.enemyProjectiles[0].source, distant);
  game.update(.02);
  assert.equal(game.enemyProjectiles.length, 2);
});

test('Verger, le cercle ralentit les adversaires ordinaires sans remplacer une entrave plus forte', () => {
  const { game, LF, relic } = breakFirst(3);
  const [runner, trapped, boss] = [game.spawnEnemy(), game.spawnEnemy(), game.spawnBoss()];
  for (const e of game.enemies) Object.assign(e, { x: relic.x, y: relic.y });
  game.applyStatus(trapped, 'slow', 2, .22);
  LF.weather.update(game, .02);
  assert.equal(LF.weather.speed(game, runner, 1), .55);
  assert.equal(LF.weather.speed(game, trapped, trapped.statuses.slow.factor), .22);
  assert.equal(LF.weather.speed(game, boss, 1), 1);
  assert.equal(runner.statuses.slow, undefined);
  runner.x += 130;
  assert.equal(LF.weather.speed(game, runner, 1), 1);
  assert.equal(trapped.statuses.slow.factor, .22);
  game.player.x += 100;
  runner.x = relic.x;
  game.updateEnemies(.02);
  assert.ok(Math.abs(trapped.x - relic.x - .02 * trapped.speed * .22) < .001);
  assert.ok(Math.abs(runner.x - relic.x - .02 * runner.speed * .55) < .001);
});

test('Forges et Observatoire, recharges locales distinctes et jamais négatives', () => {
  for (const index of [4, 5]) {
    const { game, LF } = breakFirst(index);
    const p = game.player;
    p.dashCooldown = p.cooldowns.fusion = 2;
    LF.weather.update(game, 1);
    assert.equal(p.dashCooldown, index === 4 ? 1 : 2);
    assert.equal(p.cooldowns.fusion, index === 5 ? .5 : 2);
    LF.weather.update(game, 2);
    assert.equal(index === 4 ? p.dashCooldown : p.cooldowns.fusion, 0);
  }
});

test('les motifs laissent le passage secret libre et réapparaissent au duel', () => {
  for (const index of [3, 4]) {
    const { game, LF } = start(index);
    for (let i = 1; i <= 3; i++) {
      game.wave = i;
      LF.weather.update(game, .01);
      const x = game.width * ((i + game.realmIndex) % 2 ? .33 : .67);
      for (const relic of game.weather.relics) {
        assert.ok(Math.hypot(relic.x - x, relic.y - game.height * .55) > 85);
      }
    }
    game.weather.relics[0].hp = 0;
    game.secret = true;
    LF.weather.update(game, .01);
    assert.equal(game.weather.relics[0].hp, 2);
  }
});

test('les six ambiances respectent les mouvements réduits et les limites de qualité', () => {
  const names = new Set();
  for (let i = 0; i < 6; i++) {
    const { game, LF, relic } = breakFirst(i, { quality: 'low' });
    const sky = game.weather;
    names.add(sky.theme.weather);
    assert.equal(sky.index, i);
    assert.equal(sky.motes.length, 22);
    const time = sky.time;
    game.reducedMotion = true;
    LF.weather.update(game, 1);
    assert.equal(sky.time, time);
    assert.equal(relic.life, 2);
  }
  assert.equal(names.size, 6);
});
