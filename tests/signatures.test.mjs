import test from 'node:test';
import { readFileSync } from 'node:fs';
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
  },

  // 44 additional pairs. Use the actual cast (and both parental abilities),
  // then isolate individual mechanics from unrelated projectiles when needed.
  'earth+fire'(game) {
    game.castFusion();
    frames(game, 19);
    game.projectiles.length = 0;
    const vent = enemy(game, 720, 172), seam = enemy(game, 720);
    frames(game, 8);
    assert.ok(vent.statuses.burn && !seam.statuses.root);
    frames(game, 45);
    assert.ok(seam.statuses.root);
  },
  'fire+sound'(game) {
    game.castFusion();
    frames(game, 21);
    game.projectiles.length = 0;
    const rim = enemy(game, 720, 80), center = enemy(game, 720);
    game.applyStatus(center, 'burn', 3, 5);
    frames(game, 42);
    assert.ok(rim.statuses.burn && center.statuses.burn);
    frames(game, 28);
    assert.ok(!center.statuses.burn && center.hp < 9990);
  },
  'fire+spirit'(game) {
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 10, healBonus: 1 });
    frames(game, 18);
    assert.equal(game.player.hp, 13);
    const e = enemy(game, 720);
    frames(game, 39);
    assert.ok(e.statuses.burn);
    assert.equal(game.player.hp, 13);
  },
  'beast+fire'(game) {
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    const rear = enemy(game, game.player.x - 112), front = enemy(game, game.player.x + 113);
    frames(game, 5);
    assert.ok(front.statuses.burn && !rear.statuses.burn);
    game.applyStatus(front, 'bleed', 2, 2);
    const hp = front.hp;
    frames(game, 35);
    assert.ok(hp - front.hp > game.player.damage * 1.5);
  },
  'bio+fire'(game) {
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    const host = enemy(game, 730), neighbour = enemy(game, 810);
    game.applyStatus(host, 'poison', 2, 10);
    frames(game, 44);
    assert.ok(neighbour.statuses.poison && neighbour.statuses.burn);
    assert.ok(game.signature.hives.get(host).spent);
  },
  'earth+shadow'(game) {
    game.castFusion();
    frames(game, 17);
    const e = enemy(game, 365);
    for (let i = 0; i < 9; i++) shot(game, 350);
    frames(game, 2);
    assert.equal(game.enemyProjectiles.length, 3);
    assert.ok(e.statuses.stun);
    const hp = e.hp;
    frames(game, 18);
    assert.equal(e.hp, hp);
  },
  'ice+shadow'(game) {
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    const slowed = enemy(game, 640), fresh = enemy(game, 560);
    game.applyStatus(slowed, 'slow', 2, .5);
    frames(game, 31);
    assert.ok(slowed.statuses.root && !fresh.statuses.root);
    assert.ok(slowed.statuses.slow && fresh.statuses.slow);
  },
  'nature+shadow'(game) {
    game.castFusion();
    frames(game, 34);
    const atSeed = enemy(game, 363), beside = enemy(game, 363, 345), beyond = enemy(game, 702);
    frames(game, 3);
    assert.ok(atSeed.statuses.root && beside.statuses.root && !beyond.statuses.root);
    assert.equal(game.signature.seeds.filter(p => p.spent).length, 1);
  },
  'shadow+water'(game) {
    game.castFusion();
    frames(game, 17);
    game.projectiles.length = 0;
    // Freeze the boss AI to measure displacement caused solely by the return wave.
    game.updateBoss = () => {};
    const e = enemy(game, 650), boss = enemy(game, 666, 290, true);
    shot(game, 700);
    frames(game, 8);
    assert.equal(game.enemyProjectiles.length, 0);
    assert.equal(e.x, 575);
    assert.equal(boss.x, 666);
    assert.ok(boss.hp < boss.maxHp);
  },
  'shadow+sound'(game) {
    game.castFusion();
    frames(game, 15);
    const e = Object.assign(enemy(game, 600), { behavior: 'ranged', attackTimer: .8 });
    game.player.dashCooldown = 2;
    frames(game, 5);
    assert.ok(e.attackTimer > 1.3 && e.contactTimer > 1.3);
    assert.ok(game.player.dashCooldown < 1.6);
  },
  'beast+shadow'(game) {
    game.castFusion();
    frames(game, 18);
    const lone = enemy(game, 615), group = enemy(game, 815);
    enemy(game, 834);
    frames(game, 17);
    assert.ok(Math.abs((lone.maxHp - lone.hp) / (group.maxHp - group.hp) - 2) < .001);
  },
  'bio+shadow'(game) {
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    for (let i = 0; i < 6; i++) shot(game, 300);
    frames(game, 89);
    assert.equal(game.enemyProjectiles.length, 2);
    assert.equal(game.projectiles.filter(p => p.poison === 3).length, 6);
  },
  'earth+ice'(game) {
    game.castFusion();
    frames(game, 16);
    game.projectiles.length = 0;
    const e = enemy(game, 510);
    frames(game, 20);
    assert.ok(e.statuses.slow && !e.statuses.stun);
    frames(game, 19);
    assert.ok(e.statuses.stun);
  },
  'earth+water'(game) {
    game.castFusion();
    frames(game, 21);
    game.projectiles.length = 0;
    for (let i = 0; i < 10; i++) shot(game, 405);
    frames(game, 100);
    assert.equal(game.enemyProjectiles.length, 2);
    assert.equal(game.projectiles.length, 3);
    assert.ok(game.projectiles.every(p => p.damage > game.player.damage * 1.8 && p.pierce === 4));
  },
  'earth+spirit'(game) {
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 13, healBonus: 1 });
    frames(game, 30);
    assert.equal(game.player.hp, 17);
    game.player.x += 130;
    const t = enemy(game);
    frames(game, 57);
    assert.equal(game.player.hp, 17);
    assert.ok(t.hp < 10000);
  },
  'earth+time'(game) {
    game.castFusion();
    frames(game, 15);
    const rim = enemy(game, 900), core = enemy(game, 728);
    frames(game, 23);
    assert.ok(rim.statuses.slow && !rim.statuses.root);
    frames(game, 54);
    assert.ok(core.statuses.root && !rim.statuses.root);
    frames(game, 54);
    assert.ok(core.statuses.stun && !rim.statuses.stun);
  },
  'beast+earth'(game) {
    Object.assign(game.player, { x: 470 });
    game.mouse.x = 920;
    game.castFusion();
    frames(game, 26);
    const a = enemy(game, 853), b = enemy(game, 575);
    frames(game, 8);
    assert.ok(a.statuses.bleed && !b.statuses.bleed);
    assert.ok(a.hp < b.hp && a.x <= game.width - 34);
  },
  'bio+earth'(game) {
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    const e = enemy(game);
    frames(game, 8);
    assert.ok(e.statuses.poison && !e.statuses.stun);
    frames(game, 60);
    assert.ok(e.statuses.stun);
  },
  'electric+ice'(game) {
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    const onLine = enemy(game, 720), neighbour = enemy(game, 862);
    game.applyStatus(onLine, 'slow', 3, .4);
    frames(game, 41);
    assert.ok(onLine.hp < 10000 && neighbour.statuses.slow);
  },
  'electric+nature'(game) {
    game.castFusion();
    frames(game, 19);
    const root = enemy(game, 553), free = enemy(game, 766);
    game.applyStatus(root, 'root', 2);
    frames(game, 15);
    assert.ok(root.hp < free.hp && free.hp < 10000);
    assert.deepEqual([...game.signature.vines], [root]);
  },
  'electric+water'(game) {
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    const edge = enemy(game, 720, 420), core = enemy(game, 720);
    frames(game, 7);
    const edgeHp = edge.hp, farHit = 10000 - core.hp, coreHp = core.hp;
    game.player.x = 634;
    frames(game, 60);
    assert.ok(edgeHp < 10000 && edge.hp === edgeHp);
    assert.ok(coreHp - core.hp > farHit);
  },
  'electric+spirit'(game) {
    const group = [enemy(game), enemy(game), enemy(game)];
    game.castFusion();
    frames(game, 18);
    game.projectiles.length = 0;
    group[0].dead = group[1].dead = true;
    const hp = group[2].hp;
    frames(game, 18);
    assert.ok(hp - group[2].hp > game.player.damage * 1.9);
  },
  'beast+electric'(game) {
    game.castFusion();
    frames(game, 24);
    const t = enemy(game, 670, 470);
    assert.equal(game.signature.step, 0);
    game.keys.add('KeyD');
    frames(game, 128);
    assert.equal(game.signature.step, 4);
    assert.ok(t.hp < 10000 - game.player.damage * 2);
  },
  'bio+electric'(game) {
    const e = Object.assign(enemy(game, 685), { behavior: 'ranged' });
    game.castFusion();
    frames(game, 22);
    game.projectiles.length = 0;
    for (let i = 0; i < 2; i++) game.spawnEnemyProjectile(e, 0, 0, 7, '#fff');
    const hp = e.hp;
    frames(game, 1);
    assert.equal(game.enemyProjectiles.length, 1);
    assert.equal(game.signature.parasites.size, 0);
    assert.ok(e.hp < hp && e.statuses.poison);
  },

  'ice+water'(game) {
    game.castFusion();
    frames(game, 19);
    game.projectiles.length = 0;
    const e = enemy(game, 485);
    frames(game, 30);
    assert.ok(e.statuses.slow);
    frames(game, 41);
    assert.equal(game.projectiles.filter(p => p.pierce === 2 && p.element === 'ice').length, 6);
  },
  'ice+spirit'(game) {
    const low = enemy(game), high = enemy(game, 746);
    low.hp = 1500;
    game.castFusion();
    assert.equal(game.signature.judged[0], low);
    frames(game, 17);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 10, healBonus: 1 });
    low.dead = true;
    frames(game, 44);
    assert.ok(high.statuses.slow);
    assert.equal(game.player.hp, 13);
  },
  'ice+time'(game) {
    for (let i = 0; i < 10; i++) shot(game, 700);
    game.castFusion();
    assert.equal(game.signature.stasis.length, 8);
    assert.equal(game.enemyProjectiles.length, 2);
    frames(game, 20);
    game.projectiles.length = 0;
    frames(game, 67);
    assert.equal(game.projectiles.length, 8);
  },
  'beast+ice'(game) {
    game.castFusion();
    frames(game, 35);
    game.projectiles.length = 0;
    const near = enemy(game, 577), edge = enemy(game, 650);
    frames(game, 1);
    assert.ok(near.statuses.root && near.statuses.bleed && edge.statuses.root);
    const fresh = enemy(game, 570);
    frames(game, 4);
    assert.ok(!fresh.statuses.root);
  },
  'bio+ice'(game) {
    game.castFusion();
    frames(game, 19);
    game.projectiles.length = 0;
    const t = enemy(game, 716), e = enemy(game, 689);
    game.applyStatus(t, 'poison', 4, 5);
    Object.assign(game.player.cooldowns, { a: 2, b: .3 });
    frames(game, 36);
    assert.ok(t.statuses.slow && e.statuses.slow && !t.statuses.poison);
    assert.ok(t.hp < e.hp && game.player.cooldowns.a < 1);
    assert.equal(game.player.cooldowns.b, 0);
  },
  'nature+water'(game) {
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    Object.assign(game.player, { x: 364, hp: 10, healBonus: 1, regen: 0 });
    const e = enemy(game, 476);
    frames(game, 20);
    assert.equal(game.player.hp, 14);
    assert.ok(e.statuses.root);
    assert.equal(game.signature.pads.filter(p => p.spent).length, 1);
  },
  'nature+sound'(game) {
    game.castFusion();
    frames(game, 20);
    const e = enemy(game, 631);
    frames(game, 34);
    assert.ok(e.statuses.root && !e.statuses.stun);
    frames(game, 44);
    assert.ok(e.statuses.stun);
    assert.ok(game.signature.waves.every(wave => wave.has(e)));
  },
  'nature+spirit'(game) {
    const e = enemy(game, 713);
    game.castFusion();
    frames(game, 20);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 10, healBonus: 1, regen: 0, lifeSteal: 0 });
    e.dead = true;
    const fresh = enemy(game, 634);
    frames(game, 20);
    assert.ok(fresh.statuses.root);
    assert.equal(game.signature.souls.size, 0);
    assert.equal(game.player.hp, 12);
  },
  'nature+time'(game) {
    game.castFusion();
    Object.assign(game.player.cooldowns, { a: 6, b: 7 });
    frames(game, 60);
    assert.ok(Math.abs(game.player.cooldowns.a - 4.3) < 1e-6);
    game.player.x += 204;
    frames(game, 60);
    assert.ok(Math.abs(game.player.cooldowns.b - 4.3) < 1e-6);
    const e = enemy(game, 295);
    frames(game, 121);
    assert.ok(e.statuses.root);
  },
  'beast+nature'(game) {
    game.castFusion();
    frames(game, 22);
    const e = enemy(game, game.player.x + 113);
    for (let i = 0; i < 8; i++) shot(game, game.player.x + 113);
    frames(game, 1);
    assert.equal(game.enemyProjectiles.length, 2);
    assert.ok(e.statuses.bleed && e.statuses.root);
  },
  'spirit+water'(game) {
    game.castFusion();
    frames(game, 16);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 10, healBonus: 1 });
    const e = enemy(game, 503, 326);
    frames(game, 58);
    assert.ok(e.hp < 10000 && game.player.hp > 14);
    assert.ok(game.signature.boats.every(p => p.arrived));
  },
  'beast+water'(game) {
    game.castFusion();
    frames(game, 17);
    game.projectiles.length = 0;
    const cut = enemy(game, 696), fresh = enemy(game, 739);
    game.applyStatus(cut, 'bleed', 3, 5);
    frames(game, 58);
    assert.ok(cut.hp < fresh.hp && fresh.hp < 10000);
    assert.ok(cut.x > 746 && fresh.x > 789);
  },
  'bio+water'(game) {
    game.castFusion();
    frames(game, 17);
    game.projectiles.length = 0;
    const e = enemy(game, 550);
    frames(game, 32);
    assert.ok(e.statuses.poison && e.x === 550);
    frames(game, 32);
    assert.ok(e.x > 600);
  },
  'sound+spirit'(game) {
    game.castFusion();
    frames(game, 24);
    game.projectiles.length = 0;
    Object.assign(game.player, { hp: 10, healBonus: 1 });
    shot(game, 365);
    frames(game, 28);
    assert.equal(game.enemyProjectiles.length, 0);
    assert.ok(game.projectiles.some(p => p.homing > 0));
    frames(game, 60);
    assert.equal(game.player.hp, 12);
  },
  'sound+time'(game) {
    game.castFusion();
    frames(game, 17);
    const e = enemy(game, 450);
    shot(game, 458);
    frames(game, 36);
    assert.equal(game.enemyProjectiles.length, 1);
    assert.equal(e.hp, 10000);
    game.basicAttack();
    game.projectiles.length = 0;
    assert.equal(game.signature.played, true);
    frames(game, 54);
    assert.equal(game.enemyProjectiles.length, 0);
    assert.ok(e.hp < 10000 && !game.signature.played);
  },
  'bio+sound'(game) {
    game.castFusion();
    frames(game, 16);
    game.projectiles.length = 0;
    const e = enemy(game, 790);
    frames(game, 16);
    assert.ok(e.statuses.poison);
    frames(game, 67);
    assert.equal(game.projectiles.length, 2);
    assert.ok(game.projectiles[0].vy * game.projectiles[1].vy < 0);
  },
  'beast+spirit'(game) {
    game.castFusion();
    frames(game, 17);
    game.projectiles.length = 0;
    const strong = enemy(game, 600), wounded = enemy(game, 728);
    wounded.hp = 5000;
    frames(game, 14);
    assert.ok(wounded.statuses.bleed && !strong.statuses.bleed);
    const hp = wounded.hp;
    frames(game, 47);
    assert.ok(hp - wounded.hp > game.player.damage);
  },
  'bio+spirit'(game) {
    const host = enemy(game, 702);
    game.castFusion();
    frames(game, 16);
    game.projectiles.length = 0;
    Object.assign(game.player, { x: 460, hp: 10, healBonus: 1 });
    frames(game, 18);
    assert.equal(game.player.hp, 13);
    game.player.x = 100;
    frames(game, 60);
    assert.ok(host.statuses.poison && game.signature.host === null);
    assert.equal(game.player.hp, 13);
  },
  'beast+time'(game) {
    game.castFusion();
    frames(game, 24);
    game.player.dashCooldown = 5;
    const e = enemy(game, 368);
    frames(game, 90);
    assert.ok(e.statuses.bleed);
    frames(game, 2);
    assert.equal(game.player.dashCooldown, 0);
    assert.equal(game.signature.seen.size, 1);
  },
  'bio+time'(game) {
    const a = enemy(game, 720), b = enemy(game, 757), c = enemy(game, 803);
    game.castFusion();
    assert.ok([a, b, c].every(e => e.statuses.poison));
    frames(game, 22);
    game.projectiles.length = 0;
    b.dead = true;
    frames(game, 29);
    assert.equal(game.projectiles.length, 2);
    game.projectiles.length = 0;
    frames(game, 60);
    assert.equal(game.projectiles.length, 0);
    frames(game, 60);
    assert.equal(game.projectiles.length, 2);
  }
};

test('les 66 synergies nommées ont une signature affichable', () => {
  assert.deepEqual(Object.keys(LF.SIGNATURES).sort(), Object.keys(LF.SYNERGIES).sort());
  assert.equal(Object.keys(LF.SIGNATURES).length, 66);
  assert.equal(Object.keys(checks).length, 63);
  const names = new Set(), abilities = new Set();
  for (const [i, a] of LF.ORIGINS.entries()) {
    for (const b of LF.ORIGINS.slice(i + 1)) {
      const synergy = LF.fusion.getSynergy(a, b);
      assert.deepEqual(synergy, LF.fusion.getSynergy(b, a));
      names.add(synergy.name);
      abilities.add(synergy.ability);
      assert.ok(LF.SIGNATURES[synergy.key], synergy.name);
    }
    assert.equal(LF.SIGNATURES[LF.fusion.getSynergy(a, a).key], undefined);
  }
  assert.equal(names.size, 66);
  assert.equal(abilities.size, 66);
  assert.ok(Object.values(LF.SIGNATURES).every(text => text.length > 30));
});


test('le guide reprend les 66 signatures et les pouvoirs de la forge sans dérive', () => {
  const guide = readFileSync(new URL('../docs/FUSIONS.md', import.meta.url), 'utf8');
  for (const [k, sy] of Object.entries(LF.SYNERGIES)) {
    assert.ok(guide.includes('**' + sy.name + '** · ' + sy.ability + ' | ' + LF.SIGNATURES[k] + ' | '), k);
  }
});

test('les anciennes confluences gardent leur fiche et activent la signature des deux parents', () => {
  const original = LF.fusion.generateChild(LF.ORIGINS[0], LF.ORIGINS[2], {}, 'CENDRE');
  const old = LF.utils.deepClone(original);
  Object.assign(old, { lineageName: 'Nexus Feu-Pierre', title: 'L’Héritier de Feu et de Pierre' });
  old.abilities.fusion.name = 'Feu Pierre : Confluence';
  old.abilities.fusion.desc = 'Combine feu et pierre dans une décharge qui applique les deux héritages.';
  const code = LF.fusion.encodeChild(old);
  const loaded = LF.fusion.decodeChild(code);
  const game = new LF.ArenaGame(makeCanvas(), loaded, emptyHud(), { quality: 'low' });
  game.castFusion();
  frames(game, 35);
  assert.equal(loaded.id, original.id);
  assert.equal(loaded.code, code);
  assert.equal(loaded.abilities.fusion.name, old.abilities.fusion.name);
  assert.equal(loaded.lineageName, old.lineageName);
  assert.equal(game.signature.key, 'earth+fire');
  assert.equal(game.signature.step, 1);
  assert.deepEqual(loaded.stats, original.stats);
  game.stop();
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

test('les 63 signatures supportent une arène vide, les mouvements réduits et un changement de vague', () => {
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

test('les 63 signatures expirent face à un boss, 25 ennemis et 100 projectiles sans dépasser les budgets', () => {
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
