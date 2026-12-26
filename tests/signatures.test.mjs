import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas } from './runtime.mjs';

const { LF } = createRuntime({ arena: true });

function arena(key, reverse = false) {
  const parents = key.split('+').map(element => LF.ORIGINS.find(p => p.element === element));
  if (reverse) parents.reverse();
  let child;
  for (let seed = 0; seed < 24; seed++) {
    child = LF.fusion.generateChild(...parents, {}, 'SIG' + seed);
    if (!child.mutation) break;
  }
  assert.equal(child.mutation, null);
  const game = new LF.ArenaGame(makeCanvas(), child, emptyHud(), { quality: 'low' });
  Object.assign(game.player, { x: 260, y: 270, critChance: 0 });
  Object.assign(game.mouse, { active: true, x: 720, y: 270 });
  return game;
}

function enemy(game, x = 700, y = 270, boss = false) {
  return Object.assign(boss ? game.spawnBoss() : game.spawnEnemy(), {
    x, y, hp: 10000, maxHp: 10000, speed: 0, attackTimer: 100, summonTimer: 100, teleportTimer: 100
  });
}

function shot(game, x, y = 270) {
  game.spawnEnemyProjectile({ x, y }, 0, 0, 8, '#fff');
  return game.enemyProjectiles.at(-1);
}

function frames(game, count) {
  for (let i = 0; i < count; i++) game.update(1 / 60);
}

function draw(game) {
  const context = {};
  for (const method of ['beginPath', 'save', 'restore', 'arc', 'moveTo', 'lineTo', 'closePath', 'stroke']) {
    context[method] = (...args) => assert.ok(args.every(Number.isFinite), method);
  }
  LF.signatures.draw(game, context);
}

const checks = {
  'fire+ice'(game) {
    game.castFusion();
    for (let i = 0; i < 10; i++) {
      const e = enemy(game, 730, 165);
      game.applyStatus(e, 'slow', 1);
      game.damageEnemy(e, 10, 'fire', 'projectile');
      game.damageEnemy(e, 10, 'fire', 'projectile');
    }
    const near = shot(game, 735, 165), far = shot(game, 920, 165);
    frames(game, 3);
    assert.equal(game.signature.fronts.length, 4);
    assert.ok(!game.enemyProjectiles.includes(near) && game.enemyProjectiles.includes(far));
  },
  'fire+water'(game) {
    game.castFusion();
    frames(game, 20);
    assert.equal(game.signature.next, 0);
    for (const n of [1, 2, 3]) {
      const vent = game.signature.vents[n - 1];
      // Isolate the jets from the native wave's nine knockback projectiles.
      game.projectiles.length = 0;
      const e = enemy(game, vent.x, vent.y);
      frames(game, n === 1 ? 2 : 21);
      assert.equal(game.signature.next, n);
      assert.ok(e.statuses.burn && e.statuses.stun);
    }
  },
  'fire+nature'(game) {
    game.castFusion();
    frames(game, 16);
    const p = game.player;
    p.hp = 20;
    p.healBonus = 1.35;
    for (let i = 0; i < 12; i++) {
      const e = enemy(game);
      game.applyStatus(e, 'root', 1);
      game.damageEnemy(e, 10, 'fire', 'projectile');
      if (i < 5) assert.equal(e.statuses.burn, undefined);
    }
    assert.equal(game.signature.seen.size, 5);
    assert.equal(p.hp, 35);
  },
  'electric+fire'(game) {
    game.castFusion();
    const e = enemy(game, 535, 380);
    frames(game, 22);
    assert.equal(game.signature.charges, 4);
    assert.ok(e.statuses.burn);
    frames(game, 130);
    assert.equal(game.signature.charges, 0);
  },
  'fire+time'(game) {
    game.castFusion();
    const e = enemy(game, 90, 390);
    game.damageEnemy(e, 22, 'fire', 'projectile');
    assert.equal(game.signature.mark.x, 90);
    e.x = 930;
    frames(game, 118);
    const target = enemy(game, 90, 390);
    frames(game, 1);
    assert.equal(target.hp, 10000);
    frames(game, 2);
    assert.ok(target.hp < 10000);
    assert.equal(game.signature, null);
  },
  'electric+shadow'(game) {
    const near = enemy(game, 325), another = enemy(game, 365), far = enemy(game, 710);
    game.castFusion();
    frames(game, 18);
    assert.equal(game.player.x, 480);
    assert.deepEqual([...game.signature.links], [near, another]);
    assert.ok(near.statuses.stun && !game.signature.links.includes(far));
  },
  'shadow+spirit'(game) {
    game.basicAttack();
    game.mouse.y += 120;
    game.basicAttack();
    game.castFusion();
    frames(game, 32);
    assert.equal(game.stats.shots, 6);
    assert.equal(game.signature.next, 2);
    assert.equal(game.signature.echoes.length, 2);
    assert.ok(game.signature.echoes.every(p => p.x < game.player.x));
    frames(game, 30);
    assert.equal(game.signature, null);
    assert.equal(game.stats.shots, 6);
  },
  'shadow+time'(game) {
    const a = enemy(game, 330), b = enemy(game, 390), remote = enemy(game, 720);
    game.castFusion();
    frames(game, 55);
    assert.equal(game.signature.marked.size, 2);
    const before = [a.hp, b.hp, remote.hp];
    frames(game, 6);
    assert.ok(a.hp < before[0] && b.hp < before[1]);
    assert.equal(remote.hp, before[2]);
    assert.ok(game.player.invuln > .35);
  },
  'earth+electric'(game) {
    game.castFusion();
    for (let i = 0; i < 12; i++) shot(game, 720);
    frames(game, 115);
    assert.equal(game.signature.captured, 8);
    assert.equal(game.enemyProjectiles.length, 4);
    const e = enemy(game, 755, 430);
    frames(game, 6);
    assert.ok(e.hp < 10000 - game.player.damage * 2);
  },
  'earth+nature'(game) {
    game.castFusion();
    frames(game, 16);
    game.player.hp = 20;
    game.player.healBonus = 1;
    const [left, right] = game.signature.walls;
    for (let i = 0; i < 4; i++) shot(game, left.x);
    frames(game, 1);
    assert.equal(left.hp, 0);
    assert.equal(right.hp, 3);
    assert.equal(game.enemyProjectiles.length, 1);
    assert.equal(game.player.hp, 27);
    game.waveTransition = 1.5;
    frames(game, 1);
    assert.equal(game.signature, null);
  },
  'electric+sound'(game) {
    const targets = Array.from({ length: 10 }, (_, i) => enemy(game, 670, 230 + i * 6));
    game.castFusion();
    frames(game, 3);
    assert.equal(new Set(game.signature.marked).size, 6);
    frames(game, 100);
    assert.equal(game.signature.pulses, 3);
    assert.equal(targets.filter(e => e.hp < 10000).length >= 6, true);
  },
  'electric+time'(game) {
    game.castFusion();
    frames(game, 16);
    game.player.fireTimer = 1;
    const base = game.player.fireRate;
    frames(game, 30);
    assert.ok(Math.abs(game.player.fireTimer - .2) < .001);
    assert.equal(game.player.fireRate, base);
    frames(game, 340);
    assert.equal(game.player.fireRate, base);
    assert.equal(game.signature, null);
  },
  'ice+sound'(game) {
    game.castFusion();
    for (let i = 0; i < 5; i++) game.damageEnemy(enemy(game, 700, 140), 1, 'ice', 'projectile');
    frames(game, 60);
    assert.equal(game.signature.crystals.length, 3);
    draw(game);
    const near = enemy(game, 706, 130);
    frames(game, 7);
    assert.ok(near.statuses.slow && near.hp < 10000);
  },
  'bio+nature'(game) {
    game.castFusion();
    const a = enemy(game, 715, 372), b = enemy(game, 780, 372);
    game.damageEnemy(a, 2, 'bio', 'projectile');
    assert.equal(game.signature.spores.length, 1);
    frames(game, 9);
    assert.ok(b.statuses.poison);
    assert.equal(game.signature.spores.length, 0);
    assert.equal(game.signature.seen.size, 1);
    const alone = enemy(game, 168, 126);
    game.damageEnemy(alone, 2, 'bio', 'projectile');
    assert.equal(game.signature.spores[0].target, null);
    frames(game, 6);
    game.player.hp = 12;
    frames(game, 25);
    assert.ok(game.player.hp > 13);
  },
  'sound+water'(game) {
    for (let i = 0; i < 12; i++) shot(game, 460);
    game.castFusion();
    frames(game, 16);
    assert.equal(game.signature.charges, 8);
    const near = enemy(game, 470, 240), far = enemy(game, 470, 390);
    frames(game, 25);
    assert.ok(game.signature.hits.has(near));
    assert.ok(!game.signature.hits.has(far));
  },
  'time+water'(game) {
    const a = enemy(game, 740, 152), b = enemy(game, 702, 394, true);
    const projectile = shot(game, 690, 445), danger = shot(game, 290, 280);
    game.castFusion();
    a.x = b.x = projectile.x = danger.x = 840;
    frames(game, 84);
    assert.equal(a.x, 740);
    assert.notEqual(b.x, 702);
    assert.equal(projectile.x, 690);
    assert.equal(danger.x, 840);
  },
  'spirit+time'(game) {
    game.keys.add('KeyD');
    frames(game, 130);
    game.keys.clear();
    game.castFusion();
    const [recent, old] = game.signature.echoes;
    assert.ok(old.x < recent.x && recent.x < game.player.x);
    frames(game, 50);
    assert.equal(game.stats.shots, 2);
  },
  'beast+bio'(game) {
    const radius = game.player.radius;
    game.castFusion();
    frames(game, 17);
    const e = enemy(game, game.player.x, game.player.y);
    game.keys.add('KeyD');
    frames(game, 20);
    assert.ok(game.signature.count >= 1);
    assert.ok(e.statuses.poison);
    assert.ok(game.player.x > 510);
    assert.equal(game.player.radius, radius);
  },
  'beast+sound'(game) {
    const marked = enemy(game, 730, 270);
    game.castFusion();
    frames(game, 18);
    const { x, cooldowns } = game.player;
    const remaining = cooldowns.fusion;
    const hp = marked.hp;
    assert.equal(LF.signatures.canRecast(game), true);
    game.setPaused(true);
    game.castFusion();
    assert.equal(game.player.x, x);
    assert.equal(marked.hp, hp);
    assert.equal(LF.signatures.canRecast(game), false);
    game.setPaused(false);
    game.castFusion();
    assert.ok(game.player.x > x);
    assert.ok(marked.hp < hp);
    assert.equal(cooldowns.fusion, remaining);
    assert.equal(game.signature, null);
    game.castFusion();
    assert.equal(game.signature, null);
  }
};

test('les 22 synergies nommées ont une signature affichable', () => {
  assert.deepEqual(Object.keys(LF.SIGNATURES).sort(), Object.keys(LF.SYNERGIES).sort());
  assert.equal(Object.keys(checks).length, 19);
  assert.ok(Object.values(LF.SIGNATURES).every(text => text.length > 30));
});

for (const [key, check] of Object.entries(checks)) {
  for (const reverse of [false, true]) {
    const label = reverse ? 'B × A' : 'A × B';
    test(LF.SYNERGIES[key].name + ' · ' + label, () => {
      const game = arena(key, reverse);
      check(game);
      draw(game);
      game.stop();
    });
  }
}

test('Hurlement Royal sans second appui dissipe une salve, une seule fois', () => {
  const game = arena('beast+sound');
  game.castFusion();
  frames(game, 119);
  shot(game, game.player.x + 120);
  frames(game, 2);
  assert.equal(game.enemyProjectiles.length, 0);
  shot(game, game.player.x + 120);
  frames(game, 2);
  assert.equal(game.enemyProjectiles.length, 1);
  game.stop();
});

test('Hurlement Royal ne réagit plus après la fin de partie', () => {
  const game = arena('beast+sound');
  const e = enemy(game, 715);
  game.castFusion();
  frames(game, 20);
  assert.equal(LF.signatures.canRecast(game), true);
  const before = [e.hp, game.player.x, game.player.y];
  game.end(false);
  game.castFusion();
  assert.equal(LF.signatures.canRecast(game), false);
  assert.deepEqual([e.hp, game.player.x, game.player.y], before);
  game.stop();
});

test('une fusion lancée juste avant une vague reste active à son ouverture', () => {
  const game = arena('earth+nature');
  game.waveTransition = .1;
  game.castFusion();
  frames(game, 12);
  assert.equal(game.wave, 1);
  assert.equal(game.signature.walls.length, 2);
  game.stop();
});

test('les 19 signatures supportent une arène vide, les mouvements réduits et un changement de vague', () => {
  for (const key of Object.keys(checks)) {
    const game = arena(key);
    game.reducedMotion = true;
    game.castFusion(true);
    frames(game, 20);
    draw(game);
    if (key === 'spirit+time') {
      assert.equal(game.signature.echoes.length, 2);
      assert.notEqual(game.signature.echoes[0].y, game.signature.echoes[1].y);
    }
    game.wave++;
    frames(game, 1);
    assert.equal(game.signature, null, key);
    assert.ok(game.particles.length <= game.effectLimits.particles);
    game.stop();
  }
});

test('les 19 signatures expirent face à un boss, 25 ennemis et 100 projectiles sans dépasser les budgets', () => {
  for (const key of Object.keys(checks)) {
    const game = arena(key);
    game.player.hp = game.player.maxHp = 5000;
    enemy(game, 680, 155, true);
    for (let i = 0; i < 25; i++) enemy(game, 312 + (i % 5) * 65, 155 + Math.floor(i / 5) * 50);
    for (let i = 0; i < 100; i++) shot(game, 180 + (i % 10) * 55, 80 + Math.floor(i / 10) * 47);
    game.castFusion();
    for (let i = 0; i < 180; i++) {
      game.update(1 / 30);
      if (i % 8 === 0) draw(game);
      assert.ok(game.particles.length <= game.effectLimits.particles, key);
      assert.ok(game.damageTexts.length <= game.effectLimits.damageTexts, key);
      assert.ok(game.effects.length < 96, key);
    }
    assert.equal(game.signature, null, key);
    assert.equal(game.delayedActions.length, 0, key);
    assert.ok(Number.isFinite(game.stats.damage), key);
    assert.ok(game.enemies.every(e => Number.isFinite(e.x + e.y + e.hp)), key);
    assert.ok((game.ancestorTrail?.length || 0) <= 20, key);
    game.stop();
  }
});
