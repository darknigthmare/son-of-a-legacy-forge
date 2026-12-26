(function () {
  'use strict';
  const LF = window.LF;
  const TAU = Math.PI * 2;
  const point = ({ x, y }) => ({ x, y });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const offset = (a, angle, radius) => ({
    x: a.x + Math.cos(angle) * radius, y: a.y + Math.sin(angle) * radius
  });
  const inside = (game, p) => ({
    x: Math.max(34, Math.min(game.width - 34, p.x)),
    y: Math.max(52, Math.min(game.height - 34, p.y))
  });

  // One short-lived effect per arena. Nothing here mutates the saved genome or
  // permanent stats. The normal clock, pause and wave lifecycle drive all timers.
  const skills = {};
  function define(key, text, duration, start, update, draw) {
    LF.SIGNATURES[key] = text;
    skills[key] = { duration, start, update, draw };
  }
  // These powers need the original positions or the very first impact,
  // before the shared shockwave can move or eliminate its targets.
  const beforeImpact = new Set(['fire+time', 'ice+sound', 'fire+ice', 'fire+nature', 'bio+nature', 'time+water']);
  function arm(game, key, aim, damage) {
    if (!beforeImpact.has(key)) return false;
    cast(game, key, aim, damage);
    return true;
  }
  function cast(game, key, aim, damage) {
    const spec = skills[key];
    if (!spec) return;
    const origin = point(game.player);
    const effect = game.signature = {
      key, spec, origin, aim: inside(game, aim), angle: bearing(origin, aim), damage,
      age: 0, duration: spec.duration, wave: game.waveTransition > 0 ? game.wave + 1 : game.wave, realm: game.realmIndex
    };
    spec.start(game, effect);
  }
  function update(game, dt) {
    const { parentA, parentB } = game.child.abilities;
    if ((parentA.element === 'spirit' && parentB.element === 'time') ||
        (parentB.element === 'spirit' && parentA.element === 'time')) {
      const trail = game.ancestorTrail ||= [];
      if (trail.length && trail.at(-1).realm !== game.realmIndex) trail.length = 0;
      if (!trail.length || game.time - trail.at(-1).time >= .12) {
        trail.push({ ...point(game.player), time: game.time, realm: game.realmIndex });
        if (trail.length > 20) trail.shift();
      }
    }
    const s = game.signature;
    if (!s) return;
    const preparing = game.waveTransition > 0 && s.wave === game.wave + 1;
    if (s.realm !== game.realmIndex || (!preparing && s.wave !== game.wave) || game.ended) {
      game.signature = null;
      return;
    }
    s.age += dt;
    s.spec.update(game, s, dt);
    if (s.age + 1e-8 >= s.duration) game.signature = null;
  }
  function draw(game, ctx) {
    const s = game.signature;
    if (!s) return;
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.globalAlpha = .86;
    s.spec.draw(game, s, ctx);
    ctx.restore();
  }

  // Bounded target lists also keep the low quality setting readable.
  function nearby(game, center, radius, count, filter = () => true) {
    return game.enemies.filter(e => !e.dead && distance(e, center) <= radius && filter(e))
      .sort((a, b) => distance(a, center) - distance(b, center)).slice(0, count);
  }
  function clearShots(game, p, radius, limit = Infinity) {
    let count = 0;
    for (let i = game.enemyProjectiles.length - 1; i >= 0 && count < limit; i--) {
      if (distance(p, game.enemyProjectiles[i]) > radius) continue;
      game.enemyProjectiles.splice(i, 1);
      count++;
    }
    return count;
  }
  function hit(game, s, enemy, factor, element) {
    game.damageEnemy(enemy, s.damage * factor, element, 'signature', false, true);
  }
  function arc(game, a, b, color) {
    game.addEffect(game.reducedMotion ? 'line' : 'bolt', a.x, a.y, b.x, b.y, color, .24);
  }
  function pulse(game, p, radius, color) {
    game.addEffect('ring', p.x, p.y, 8, radius, color, .4);
  }
  function circle(ctx, p, r, color, fraction = 1) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.arc(p.x, p.y, r, -TAU / 4, TAU * (fraction - .25));
    ctx.stroke();
  }
  function line(ctx, a, b, color) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function facet(ctx, p, radius, color, sides = 4, angle = -TAU / 4) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    for (let i = 0; i < sides; i++) {
      const q = offset(p, angle + TAU * i / sides, radius);
      if (!i) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  function clock(ctx, p, r, color, fraction) {
    circle(ctx, p, r, color, Math.max(0, 1 - fraction));
    for (let i = 0; i < 12; i++) line(ctx, offset(p, TAU * i / 12, r - 6), offset(p, TAU * i / 12, r), color);
  }
  function echoShot(game, s, start, angle, element) {
    game.spawnPlayerProjectile({ ...point(start), angle, element, color: LF.ELEMENTS[element].color,
      speed: game.player.projectileSpeed, damage: s.damage * .62, radius: 7, life: 1.6 });
    game.stats.shots++;
  }
  function rememberShot(game, angle) {
    const { parentA, parentB } = game.child.abilities;
    if (parentA.element !== 'shadow' && parentB.element !== 'shadow') return;
    const angles = game.recentShotAngles ||= [];
    angles.push(angle);
    if (angles.length > 2) angles.shift();
  }

  // React to a direct hit before the arena removes its victim. A secondary
  // detonation, status tick or spore cannot seed a fresh chain.
  function impact(game, enemy, damage, source) {
    const s = game.signature;
    if (!s || source === 'signature' || source === 'status' || source === 'aura') return;
    if (s.key === 'fire+time' && !s.mark && s.age <= 1.5 && (source === 'projectile' || source === 'area')) {
      s.mark = point(enemy);
      s.echoDamage = Math.min(damage, s.damage * 1.8);
      s.duration = s.age + 2;
    } else if (s.key === 'ice+sound' && s.age < .6 && s.crystals.length < 3 && !s.seen.has(enemy)) {
      s.seen.add(enemy);
      s.crystals.push(point(enemy));
    } else if (s.key === 'bio+nature' && enemy.statuses.poison) {
      releaseSpore(game, s, enemy);
    } else if (s.key === 'fire+ice' || s.key === 'fire+nature') {
      consumeBurn(game, s, enemy);
    }
  }

  function consumeBurn(game, s, enemy) {
    if (!enemy.statuses.burn || s.seen.has(enemy)) return;
    if (s.key === 'fire+ice' && enemy.statuses.slow && s.seen.size < 4) {
      s.seen.add(enemy);
      const center = point(enemy);
      s.fronts.push({ center, age: 0 });
      pulse(game, center, 150, '#cefbff');
    } else if (s.key === 'fire+nature' && enemy.statuses.root && s.seen.size < 5) {
      s.seen.add(enemy);
      delete enemy.statuses.burn;
      game.healPlayer(3 / Math.max(1, game.player.healBonus), true);
      arc(game, enemy, game.player, '#b8ff8d');
    }
  }
  function scanBurn(game, s) {
    for (const enemy of game.enemies) if (!enemy.dead) consumeBurn(game, s, enemy);
  }
  define('fire+ice', 'Brûlure et ralentissement combinés déclenchent un front de vapeur qui dissipe les tirs. Quatre fronts maximum.',
    2.6, (game, s) => { s.seen = new Set(); s.fronts = []; scanBurn(game, s); },
    (game, s, dt) => {
      if (s.seen.size < 4 && s.age < 2.1) scanBurn(game, s);
      for (const front of s.fronts) {
        if (front.age >= .45) continue;
        front.age += dt;
        clearShots(game, front.center, Math.min(150, 32 + 270 * front.age));
      }
    },
    (game, s, ctx) => {
      for (const { center, age } of s.fronts) {
        if (age >= .45) continue;
        const radius = Math.min(150, 32 + age * 270);
        for (let i = 0; i < 6; i++) circle(ctx, offset(center, TAU * i / 6, radius * .7), radius * .29, '#d6faff');
      }
    });

  define('fire+water', 'Trois geysers jaillissent à la suite dans la direction visée, brûlent et étourdissent.',
    1.1, (game, s) => {
      s.vents = [110, 255, 400].map(r => inside(game, offset(s.origin, s.angle, r)));
      s.next = 0;
    },
    (game, s) => {
      while (s.next < 3 && s.age >= (s.next + 1) * .35) {
        const p = s.vents[s.next++];
        game.damageArea(p.x, p.y, 95, s.damage * 1.25, 'fire', { stun: .48 });
        game.addEffect('shockwave', p.x, p.y, 18, 98, '#ff8148', .5);
      }
    },
    (game, s, ctx) => {
      for (let i = s.next; i < 3; i++) {
        const p = s.vents[i];
        circle(ctx, p, 28, '#54ecff');
        facet(ctx, p, 18, '#ff8641', 3, s.angle);
        circle(ctx, p, 35, '#ffc08b', s.age / ((i + 1) * .35));
      }
    });

  define('fire+nature', 'Chaque racine consume la brûlure de sa cible et te rend jusqu’à 3 PV. Plafond de 15 PV par fusion.',
    2.4, (game, s) => { s.seen = new Set(); scanBurn(game, s); },
    scanBurn,
    (game, s, ctx) => {
      for (const e of s.seen) if (!e.dead) {
        line(ctx, game.player, e, '#98cb54');
        facet(ctx, e, e.radius + 6, '#ffd171', 6);
      }
    });

  define('electric+fire', 'Cinq charges orbitent autour de toi. Chaque charge lance un arc incendiaire sur une cible proche.',
    4, (game, s) => { s.charges = 5; s.next = .3; },
    (game, s) => {
      if (!s.charges || s.age < s.next) return;
      const target = game.nearestEnemy(game.player.x, game.player.y, 430);
      if (!target) return;
      const from = offset(game.player, crownAngle(game, s, --s.charges), 68);
      arc(game, from, target, '#ffd968');
      hit(game, s, target, .58, 'fire');
      s.next = s.age + .46;
    },
    (game, s, ctx) => {
      for (let i = 0; i < s.charges; i++) {
        const angle = crownAngle(game, s, i);
        const p = offset(game.player, angle, 68);
        facet(ctx, p, 11, '#ffb444', 3, angle);
        circle(ctx, p, 4, '#a7f2ff');
      }
    });
  const crownAngle = (game, s, i) => TAU * i / 5 + (game.reducedMotion ? 0 : s.age * 2);

  define('fire+time', 'Le premier impact de la fusion pose un cadran. Une détonation le rejoue au même endroit 2 s plus tard.',
    1.5, (game, s) => { s.mark = null; },
    (game, s) => {
      if (!s.mark || s.age + 1e-8 < s.duration) return;
      game.damageArea(s.mark.x, s.mark.y, 152, s.echoDamage, 'fire');
      pulse(game, s.mark, 152, '#ff9749');
    },
    (game, s, ctx) => {
      if (!s.mark) return;
      clock(ctx, s.mark, 55, '#ffca76', 1 - (s.duration - s.age) / 2);
      facet(ctx, s.mark, 9, '#ff7954', 3);
    });

  function crossed(enemy, a, b, margin) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((enemy.x - a.x) * dx + (enemy.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(enemy.x - a.x - t * dx, enemy.y - a.y - t * dy) <= margin + enemy.radius;
  }
  define('electric+shadow', 'Le Pas du néant relie les ennemis traversés par un arc qui les étourdit, sans second déplacement.',
    .65, (game, s) => { s.from = s.origin; s.links = []; },
    (game, s) => {
      if (s.fired) return;
      const to = game.player;
      if (distance(s.from, to) < .1) return;
      if (game.child.abilities.parentB.element === 'shadow' && s.age < .22) { s.from = point(to); return; }
      s.fired = true;
      s.links = nearby(game, s.from, 300, 8, e => crossed(e, s.from, to, 38));
      let last = s.from;
      for (const target of s.links) {
        arc(game, last, target, '#a098ff');
        hit(game, s, target, 1.2, 'electric');
        game.applyStatus(target, 'stun', .9);
        last = target;
      }
    },
    (game, s, ctx) => {
      for (const e of s.links) if (!e.dead) facet(ctx, e, e.radius + 7, '#c2baff', 3, s.angle);
    });

  function echoDraw(game, s, ctx) {
    for (const p of s.echoes) {
      circle(ctx, p, 19, '#c6faff');
      facet(ctx, p, 13, '#ca96ff', 3, s.angle);
      if (!game.reducedMotion) circle(ctx, p, 13 + s.age * 24, '#917bdd', .7);
    }
  }
  define('shadow+spirit', 'Deux ombres à ton point de départ rejouent tes deux derniers tirs, puis disparaissent.',
    .75, (game, s) => {
      s.echoes = [-1, 1].map(side => inside(game, offset(s.origin, s.angle + side * TAU / 4, 30)));
      s.angles = game.recentShotAngles?.slice() || [s.angle];
      s.next = 0;
    },
    (game, s) => {
      if (s.next >= s.angles.length || s.age < .22 + s.next * .26) return;
      const angle = s.angles[s.next++];
      for (const p of s.echoes) echoShot(game, s, p, angle, 'spirit');
    }, echoDraw);

  define('shadow+time', 'Pendant 1 s, traverse des cibles pour les marquer. Elles subissent ensemble un impact renforcé par leur nombre.',
    1, (game, s) => { s.previous = s.origin; s.marked = new Set(); },
    (game, s) => {
      for (const e of game.enemies) {
        if (s.marked.size >= 8) break;
        if (!e.dead && crossed(e, s.previous, game.player, game.player.radius)) s.marked.add(e);
      }
      s.previous = point(game.player);
      if (s.age + 1e-8 < 1) return;
      for (const e of s.marked) if (!e.dead) {
        hit(game, s, e, .85 + s.marked.size * .13, 'time');
        pulse(game, e, 48, '#be95ff');
      }
      game.player.invuln = Math.max(game.player.invuln, .45);
    },
    (game, s, ctx) => {
      clock(ctx, game.player, 44, '#ddb4ff', s.age);
      for (const e of s.marked) if (!e.dead) facet(ctx, e, e.radius + 9, '#ffb6ff');
    });

  define('earth+electric', 'Le noyau absorbe jusqu’à huit tirs près du point visé. Après 2 s il décharge son énergie sur l’ennemi le plus proche.',
    2, (game, s) => { s.captured = 0; },
    (game, s) => {
      s.captured += clearShots(game, s.aim, 142, 8 - s.captured);
      if (s.age + 1e-8 < 2) return;
      const target = game.nearestEnemy(s.aim.x, s.aim.y, 550);
      if (target) {
        arc(game, s.aim, target, '#aff5ff');
        hit(game, s, target, .85 + s.captured * .25, 'electric');
      }
      pulse(game, s.aim, 142, '#a3efff');
    },
    (game, s, ctx) => {
      facet(ctx, s.aim, 25, '#ffc58f', 6);
      circle(ctx, s.aim, 142, '#74e8fe', 1 - s.age * .5);
      for (let i = 0; i < s.captured; i++) facet(ctx, offset(s.aim, i * TAU / 8, 39), 7, '#c6ffff');
    });

  define('earth+nature', 'Deux talus autour de toi bloquent chacun trois tirs, puis éclatent et te soignent. Tu peux les traverser.',
    5, (game, s) => {
      s.walls = [-1, 1].map(side => ({
        ...inside(game, offset(s.origin, s.angle, side * 115)), hp: 3
      }));
    },
    (game, s) => {
      for (const wall of s.walls) {
        if (!wall.hp) continue;
        wall.hp -= clearShots(game, wall, 72, wall.hp);
        if (!wall.hp) {
          game.healPlayer(7, true);
          pulse(game, wall, 84, '#afff8a');
        }
      }
      if (s.wave === game.wave && !game.waveActive && game.waveTransition > 0) s.duration = s.age;
    },
    (game, s, ctx) => {
      for (const wall of s.walls) if (wall.hp) {
        facet(ctx, wall, 72, '#b8d87d', 8, s.angle);
        for (let i = 0; i < wall.hp; i++) {
          const p = offset(wall, s.angle + TAU / 4, (i - 1) * 32);
          facet(ctx, p, 16, '#eece76', 5, s.angle);
          line(ctx, p, offset(p, s.angle, 24), '#99ff91');
        }
      }
    });

  define('electric+sound', 'Trois impulsions marquent chacune jusqu’à six cibles. Un éclair relie chaque groupe après un court délai.',
    2.1, (game, s) => { s.pulses = 0; s.next = 0; },
    (game, s) => {
      if (s.age < s.next) return;
      if (s.marked) {
        let last = game.player;
        for (const e of s.marked) if (!e.dead) {
          arc(game, last, e, '#ffb2eb');
          hit(game, s, e, .45, 'electric');
          last = e;
        }
        s.marked = null;
        s.next = s.age + .35;
      } else if (s.pulses < 3) {
        s.pulses++;
        pulse(game, game.player, 445, '#ed9de7');
        s.marked = nearby(game, game.player, 445, 6);
        s.next = s.age + .28;
      }
    },
    (game, s, ctx) => {
      if (!s.marked) return;
      let previous = game.player;
      for (const e of s.marked) if (!e.dead) {
        line(ctx, previous, e, '#eeace4');
        circle(ctx, e, e.radius + 12, '#7bffe7');
        previous = e;
      }
    });

  define('electric+time', 'Le ralentissement du monde accélère tes tirs de base de 60 % pendant 5,5 s maximum.',
    5.5, (game, s) => {},
    (game, s, dt) => {
      if (game.timeSlowTimer > 0) game.player.fireTimer = Math.max(0, game.player.fireTimer - .6 * dt);
    },
    (game, s, ctx) => {
      if (game.timeSlowTimer <= 0) return;
      clock(ctx, game.player, 54, '#79e9ff', s.age / s.duration);
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + (game.reducedMotion ? 0 : s.age * 3);
        facet(ctx, offset(game.player, a, 43), 9, '#ffe894', 3, a + 1.57);
      }
    });

  define('ice+sound', 'Trois cristaux se forment aux impacts ou devant toi. La ligne de résonance annonce leur éclatement simultané.',
    1.1, (game, s) => { s.crystals = []; s.seen = new Set(); },
    (game, s) => {
      if (s.age >= .6) {
        while (s.crystals.length < 3) {
          const a = s.angle + (s.crystals.length - 1) * .58;
          s.crystals.push(inside(game, offset(s.origin, a, 225)));
        }
      }
      if (s.age + 1e-8 < s.duration) return;
      for (const p of s.crystals) {
        game.damageArea(p.x, p.y, 118, s.damage * .85, 'ice', { slow: 2 });
        pulse(game, p, 118, '#a4f9ff');
      }
    },
    (game, s, ctx) => {
      for (const [i, p] of s.crystals.entries()) {
        if (i) line(ctx, s.crystals[i - 1], p, '#ffa3eb');
        facet(ctx, p, 20, '#a9efff');
        facet(ctx, p, 11, '#f3a5ff');
      }
    });

  function releaseSpore(game, s, enemy) {
    if (s.age >= 2.5 || s.seen.size >= 6 || s.seen.has(enemy)) return;
    s.seen.add(enemy);
    const target = game.nearestEnemy(enemy.x, enemy.y, 330, e => e !== enemy && !s.seen.has(e));
    s.spores.push({ ...point(enemy), target });
  }
  define('bio+nature', 'Jusqu’à six spores quittent les cibles empoisonnées. Chacune contamine un voisin ou revient te soigner.',
    4, (game, s) => {
      s.seen = new Set();
      s.spores = [];
      for (const e of game.enemies) if (!e.dead && e.statuses.poison) releaseSpore(game, s, e);
    },
    (game, s, dt) => {
      for (let i = s.spores.length - 1; i >= 0; i--) {
        const spore = s.spores[i];
        const e = spore.target;
        const to = e && !e.dead ? e : game.player;
        if (distance(spore, to) <= 460 * dt + to.radius) {
          s.spores.splice(i, 1);
          if (to === game.player) game.healPlayer(2, true);
          else hit(game, s, e, .65, 'bio');
          pulse(game, to, 36, '#a8ff79');
        } else Object.assign(spore, offset(spore, bearing(spore, to), 460 * dt));
      }
    },
    (game, s, ctx) => {
      for (const p of s.spores) {
        for (let i = 0; i < 3; i++) circle(ctx, offset(p, TAU * i / 3, 5), 4, '#a9ff87');
        circle(ctx, p, 12, '#71dabb');
      }
    });

  function pressure(game, count) {
    const s = game.signature;
    if (s?.key === 'sound+water') s.charges = Math.min(8, s.charges + count);
  }
  const halfWidth = s => 155 - s.charges * 10;
  define('sound+water', 'Chaque tir effacé resserre la vague et amplifie sa pression centrale. Huit renforcements maximum.',
    1.25, (game, s) => { s.charges = 0; s.hits = new Set(); s.center = s.origin; },
    (game, s) => {
      if (s.age < .25) return;
      s.center = offset(s.origin, s.angle, (s.age - .25) * 640);
      pressure(game, clearShots(game, s.center, halfWidth(s)));
      for (const e of game.enemies) {
        if (s.hits.size >= 20) break;
        if (e.dead || s.hits.has(e)) continue;
        const d = distance(e, s.center);
        if (d > halfWidth(s) + e.radius) continue;
        s.hits.add(e);
        hit(game, s, e, .9 + (d < 80 ? s.charges * .17 : 0), 'water');
      }
    },
    (game, s, ctx) => {
      const perpendicular = s.angle + TAU / 4;
      for (const side of [-1, 1]) {
        const edge = offset(s.center, perpendicular, side * halfWidth(s));
        line(ctx, edge, offset(s.center, s.angle, 60), '#85e9ff');
        line(ctx, offset(s.origin, perpendicular, side * 75), offset(s.center, perpendicular, side * 75), '#b7bdff');
      }
      facet(ctx, s.center, 13 + s.charges * 2, '#f4c6ff', 3, s.angle);
    });

  define('time+water', 'Après 1,4 s, le reflux rappelle les ennemis ordinaires et tirs survivants à leurs traces, loin de toi.',
    1.4, (game, s) => {
      const enemies = nearby(game, s.origin, 550, 16, e => e.behavior !== 'boss');
      const shots = game.enemyProjectiles.slice(-24);
      s.ghosts = [...enemies, ...shots].map(target => ({ target, ...point(target) }));
    },
    (game, s) => {
      if (s.age + 1e-8 < s.duration) return;
      const alive = new Set([...game.enemies, ...game.enemyProjectiles]);
      for (const ghost of s.ghosts) {
        const t = ghost.target;
        if (!alive.has(t) || t.dead || distance(game.player, ghost) < game.player.radius + t.radius + 55) continue;
        arc(game, t, ghost, '#84dbf8');
        Object.assign(t, point(ghost));
      }
    },
    (game, s, ctx) => {
      for (const ghost of s.ghosts) {
        if (ghost.target.dead) continue;
        circle(ctx, ghost, ghost.target.radius + 3, '#81eaff', 1 - s.age / s.duration);
        if (game.quality !== 'low') line(ctx, ghost, ghost.target, '#798dae');
      }
    });

  define('spirit+time', 'Deux échos tirent depuis tes positions d’il y a une et deux secondes. Sans historique ils apparaissent à tes côtés.',
    1.15, (game, s) => {
      s.echoes = [1, 2].map(seconds => {
        const prior = game.ancestorTrail?.findLast(p => p.time <= game.time - seconds);
        return prior ? point(prior) : inside(game, offset(s.origin, s.angle + (seconds === 1 ? 1 : -1) * TAU / 4, 66));
      });
      s.next = 0;
    },
    (game, s) => {
      if (s.next >= 2 || s.age < .25 + s.next * .51) return;
      const p = s.echoes[s.next++];
      echoShot(game, s, p, bearing(p, game.nearestEnemy(p.x, p.y) || s.aim), 'time');
    }, echoDraw);

  define('beast+bio', 'Après ton bond, déplace-toi pour semer jusqu’à huit lames empoisonnées. Elles persistent 1 s.',
    4.5, (game, s) => { s.blades = []; s.count = 0; s.prev = s.origin; },
    (game, s, dt) => {
      if (s.age <= .25) { s.prev = point(game.player); return; }
      if (s.age < 3.5 && s.count < 8 && distance(game.player, s.prev) >= 48) {
        s.blades.push({ ...s.prev, angle: bearing(s.prev, game.player), life: 1 });
        s.count++;
        s.prev = point(game.player);
      }
      for (let i = s.blades.length - 1; i >= 0; i--) {
        const blade = s.blades[i];
        blade.life -= dt;
        const e = game.nearestEnemy(blade.x, blade.y, 48);
        if (e) {
          hit(game, s, e, .76, 'bio');
          pulse(game, blade, 48, '#c1f568');
        }
        if (e || blade.life <= 0) s.blades.splice(i, 1);
      }
    },
    (game, s, ctx) => {
      for (const blade of s.blades) {
        facet(ctx, blade, 15, '#c5f667', 3, blade.angle);
        line(ctx, blade, offset(blade, blade.angle, -23), '#fcd882');
      }
    });

  function canRecast(game) {
    const s = game.signature;
    return !game.paused && !game.ended && s?.key === 'beast+sound' && s.age >= .24 && s.age < 2 && s.marked.some(e => !e.dead);
  }
  function recast(game, forceAutoAim) {
    if (!canRecast(game)) return false;
    const s = game.signature;
    const aim = game.aimPosition(forceAutoAim);
    const target = s.marked.filter(e => !e.dead).sort((a, b) => distance(a, aim) - distance(b, aim))[0];
    const p = game.player, from = point(p);
    const angle = bearing(p, target);
    const landing = inside(game, offset(target, angle, -Math.min(50, distance(p, target))));
    game.signature = null;
    Object.assign(p, landing);
    p.invuln = Math.max(p.invuln, .4);
    arc(game, from, landing, '#ffcf77');
    game.addEffect('slash', p.x, p.y, angle, 120, '#ffb449', .42);
    hit(game, s, target, 2.15, 'beast');
    return true;
  }
  define('beast+sound', 'Après le bond, relance la fusion sous 2 s pour fondre sur une proie marquée. Sinon une onde dissipe les tirs.',
    2, (game, s) => { s.marked = nearby(game, s.origin, 580, 8); },
    (game, s) => {
      if (s.age + 1e-8 < 2) return;
      clearShots(game, game.player, 260);
      game.damageArea(game.player.x, game.player.y, 260, s.damage * .6, 'sound', { knockback: 160 });
      pulse(game, game.player, 260, '#ffbd79');
    },
    (game, s, ctx) => {
      if (!canRecast(game)) return;
      circle(ctx, game.player, 48, '#ffcc66', 1 - s.age / 2);
      for (const e of s.marked) if (!e.dead) {
        const p = { x: e.x, y: e.y - e.radius - 19 };
        facet(ctx, p, 11, '#ffca76', 3, TAU / 4);
      }
    });

  LF.signatures = { cast, arm, update, draw, impact, rememberShot, pressure, recast, canRecast };
})();
