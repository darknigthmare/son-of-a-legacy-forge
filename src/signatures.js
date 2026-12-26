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
    if (game.signature?.key === 'sound+time') game.signature.played = true;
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


  // The new mixed lineages share an effect clock, bounded geometry and the two
  // parental colours. Keep their player-facing rules next to the lineage names.
  function weave(key, duration, start, update, draw) {
    const [a, b] = key.split('+').map(element => LF.ELEMENTS[element].color);
    define(key, LF.SYNERGIES[key].desc, duration, (g, s) => {
      Object.assign(s, { a, b, step: 0 });
      start(g, s);
    }, update, draw);
  }
  // Fire a bounded sequence even when a frame lands on a step boundary.
  function rhythm(first, interval, count, action) {
    return (g, s) => {
      while (s.step < count && s.age + 1e-8 >= first + s.step * interval) action(g, s, s.step++);
    };
  }
  const once = (at, action) => rhythm(at, 0, 1, action);
  const none = () => {};
  const pair = fn => [-1, 1].map(fn);
  const across = (s, center, reach) => pair(sign => offset(center, s.angle + TAU / 4, reach * sign));
  const lane = (p, ends, width) => crossed(p, ends[0], ends[1], width);
  const project = (g, s, p, a, type, scale, props = {}) => {
    g.spawnPlayerProjectile({ ...point(p), angle: a, speed: g.player.projectileSpeed * .78,
      element: type, color: LF.ELEMENTS[type].color, radius: 7, life: 1.65,
      damage: s.damage * scale, ...props });
    g.stats.shots++;
  };
  function trace(ctx, s, p, r, sides = 4) {
    facet(ctx, p, r, s.a, sides, s.angle);
    circle(ctx, p, r + 5, s.b, Math.max(0, 1 - s.age / s.duration));
  }
  function barrier(ctx, s, ends, charges) {
    const [a, b] = ends;
    line(ctx, a, b, s.a);
    for (const p of ends) trace(ctx, s, p, 12, 6);
    for (let i = 0; i < charges; i++) {
      const t = (i + 1) / (charges + 1);
      facet(ctx, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }, 6, s.b);
    }
  }
  function intercept(g, limit, accepts) {
    let count = 0;
    for (let i = g.enemyProjectiles.length - 1; i >= 0 && count < limit; i--) {
      if (!accepts(g.enemyProjectiles[i])) continue;
      g.enemyProjectiles.splice(i, 1);
      count++;
    }
    return count;
  }
  function weakest(g, p, radius, count) {
    return g.enemies.filter(e => !e.dead && distance(p, e) < radius)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || distance(a, p) - distance(b, p)).slice(0, count);
  }
  function cone(g, s, origin, r, spread, drawColor) {
    g.addEffect('slash', origin.x, origin.y, s.angle, r, drawColor, .34);
    return nearby(g, origin, r, 8, e => Math.cos(bearing(origin, e) - s.angle) >= Math.cos(spread));
  }
  function fan(ctx, s, p, r, angle) {
    for (const sign of [-1, 1]) line(ctx, p, offset(p, s.angle + sign * angle, r), s.a);
    facet(ctx, offset(p, s.angle, r), 10, s.b, 3, s.angle);
  }

  // Pyra · geothermal bursts, resonance and the conversion of hostile effects.
  weave('earth+fire', 1.24, (g, s) => { s.forges = across(s, s.aim, 98); },
    rhythm(.4, .38, 3, (g, s, i) => {
      const p = i === 2 ? s.aim : s.forges[i];
      g.damageArea(p.x, p.y, 100, s.damage * (i === 2 ? 1.2 : .8), i === 2 ? 'earth' : 'fire', i === 2 ? { root: 1.8 } : {});
      pulse(g, p, 100, i === 2 ? s.a : s.b);
    }),
    (g, s, ctx) => {
      for (const end of s.forges.slice(s.step)) { trace(ctx, s, end, 28, 6); line(ctx, end, s.aim, s.a); }
      trace(ctx, s, s.aim, 46, 4);
    });

  weave('fire+sound', 1.55, none,
    rhythm(.5, .5, 3, (g, s, i) => {
      const radius = 265 - i * 95;
      pulse(g, s.aim, radius, s.a);
      for (const e of nearby(g, s.aim, radius + 56, 12, e => i === 2 || distance(e, s.aim) >= radius - 56)) {
        const burn = i === 2 && e.statuses.burn;
        hit(g, s, e, burn ? 1.75 : .75, 'fire');
        if (burn) { delete e.statuses.burn; pulse(g, e, 40, s.b); }
      }
    }),
    (g, s, ctx) => {
      for (let i = s.step; i < 3; i++) circle(ctx, s.aim, 265 - i * 95, i === s.step ? s.a : s.b);
    });

  weave('fire+spirit', 2, (g, s) => {
    s.lights = [0, 1, 2].map(i => inside(g, offset(s.aim, s.angle + i * TAU / 3, 110)));
  }, rhythm(.52, .66, 3, (g, s, i) => {
    const p = s.lights[i], target = g.nearestEnemy(p.x, p.y, 230);
    arc(g, p, target || g.player, target ? s.a : s.b);
    if (target) hit(g, s, target, .88, 'fire');
    else g.healPlayer(3, true);
  }), (g, s, ctx) => {
    for (const p of s.lights.slice(s.step)) {
      trace(ctx, s, p, 18, 3);
      circle(ctx, p, 6, s.b);
    }
  });

  weave('beast+fire', 1.07, none, rhythm(.36, .55, 2, (g, s, i) => {
    for (const e of cone(g, s, g.player, 235, 1.1, i ? s.a : s.b)) {
      hit(g, s, e, i && e.statuses.bleed ? 1.65 : .85, 'fire');
    }
  }), (g, s, ctx) => fan(ctx, s, g.player, 235, 1.1));

  weave('bio+fire', 2.45, (g, s) => { s.hives = new Map(); },
    (g, s) => {
      if (s.age <= 1.65 && s.hives.size < 4) {
        for (const e of nearby(g, s.aim, 500, 4 - s.hives.size, e => !s.hives.has(e) && (e.statuses.poison || e.statuses.burn))) {
          s.hives.set(e, { p: point(e), hatch: s.age + .65 });
        }
      }
      for (const [host, hive] of s.hives) {
        if (hive.spent) continue;
        if (!host.dead) hive.p = point(host);
        if (s.age < hive.hatch) continue;
        hive.spent = true;
        pulse(g, hive.p, 145, s.b);
        for (const e of nearby(g, hive.p, 145, 4)) {
          hit(g, s, e, .55, 'bio');
          g.applyStatus(e, 'burn', 2.4, Math.max(2, s.damage * .12));
        }
      }
    }, (g, s, ctx) => {
      for (const { p, spent } of s.hives.values()) if (!spent) trace(ctx, s, p, 25, 6);
    });

  // Nyx · capture the landing after both parental abilities have fired.
  function pathOfNight(g, s) {
    if (s.age < .25) return false;
    s.ends ||= [s.origin, point(g.player)];
    return true;
  }
  weave('earth+shadow', 4.25, (g, s) => { s.charges = 6; s.seen = new Set(); },
    (g, s) => {
      if (!pathOfNight(g, s)) return;
      s.charges -= intercept(g, s.charges, shot => lane(shot, s.ends, 24));
      for (const e of g.enemies) {
        if (s.seen.size >= 12) break;
        if (e.dead || s.seen.has(e) || !lane(e, s.ends, 24)) continue;
        s.seen.add(e);
        hit(g, s, e, 1, 'earth');
        g.applyStatus(e, 'stun', 1.65);
      }
    }, (g, s, ctx) => { if (s.ends) barrier(ctx, s, s.ends, s.charges); });

  weave('ice+shadow', 1.12, none,
    (g, s) => {
      if (!pathOfNight(g, s) || s.age < .8 || s.step) return;
      s.step++;
      for (const p of s.ends) arc(g, p, s.aim, s.a);
      for (const e of nearby(g, s.origin, 1100, 12, e => s.ends.some(p => crossed(e, p, s.aim, 42)))) {
        if (e.statuses.slow) g.applyStatus(e, 'root', 2.2);
        hit(g, s, e, 1.55, 'ice');
      }
    }, (g, s, ctx) => {
      for (const p of s.ends || []) { trace(ctx, s, p, 19); line(ctx, p, s.aim, s.a); }
    });

  weave('nature+shadow', 4.8, none,
    (g, s) => {
      if (!pathOfNight(g, s)) return;
      s.seeds ||= [s.origin, offset(s.origin, bearing(...s.ends), distance(...s.ends) / 2), s.ends[1]];
      if (s.age < .5) return;
      for (const p of s.seeds) {
        if (p.spent || !g.nearestEnemy(p.x, p.y, 56)) continue;
        p.spent = true;
        pulse(g, p, 88, s.a);
        g.damageArea(p.x, p.y, 88, s.damage * .87, 'nature', { root: 2 });
      }
    }, (g, s, ctx) => {
      for (const p of s.seeds || []) if (!p.spent) { trace(ctx, s, p, 17, 5); circle(ctx, p, 56, s.a); }
    });

  weave('shadow+water', 1.85, (g, s) => { s.seen = new Set(); s.p = s.aim; s.charges = 10; },
    (g, s) => {
      if (s.age < .3) return;
      const prev = s.p;
      s.p = offset(s.aim, s.angle, -distance(s.origin, s.aim) * (s.age - .3) / 1.55);
      s.charges -= intercept(g, s.charges, shot => crossed(shot, prev, s.p, 66));
      for (const e of g.enemies) {
        if (e.dead || s.seen.has(e) || !crossed(e, prev, s.p, 66)) continue;
        s.seen.add(e);
        hit(g, s, e, 1.25, 'shadow');
        if (e.behavior !== 'boss') Object.assign(e, inside(g, offset(e, s.angle, -75)));
      }
    }, (g, s, ctx) => {
      for (const p of across(s, s.p, 66)) line(ctx, p, offset(s.p, s.angle, -36), s.b);
      line(ctx, s.p, s.origin, s.a);
    });

  const shooter = e => ['ranged', 'leech', 'boss'].includes(e.behavior);
  weave('shadow+sound', 1.75, (g, s) => { s.muted = []; }, once(.3, (g, s) => {
    s.muted = nearby(g, g.player, 255, 8);
    pulse(g, g.player, 255, s.b);
    for (const e of s.muted) {
      e.attackTimer = Math.max(1.4, e.attackTimer);
      e.contactTimer = Math.max(1.4, e.contactTimer);
      hit(g, s, e, .75, 'shadow');
      if (shooter(e)) g.player.dashCooldown = Math.max(0, g.player.dashCooldown - .4);
    }
  }), (g, s, ctx) => {
    for (const e of s.muted) if (!e.dead) {
      const p = offset(e, -TAU / 4, e.radius + 15);
      trace(ctx, s, p, 8);
      line(ctx, offset(p, -.8, -14), offset(p, -.8, 14), s.b);
    }
  });

  weave('beast+shadow', 1.36, none,
    rhythm(.55, .55, 2, (g, s, i) => {
      const from = across(s, s.aim, 130)[i];
      g.addEffect('slash', from.x, from.y, bearing(from, s.aim), 148, s.a, .42);
      for (const e of nearby(g, s.aim, 155, 6)) {
        const alone = !g.nearestEnemy(e.x, e.y, 132, o => o !== e);
        hit(g, s, e, alone ? 1.25 : .625, 'beast');
      }
    }), (g, s, ctx) => {
      for (const p of across(s, s.aim, 130).slice(s.step)) {
        line(ctx, p, s.aim, s.b);
        trace(ctx, s, p, 20, 3);
      }
    });

  weave('bio+shadow', 1.8, (g, s) => { s.shell = 0; },
    (g, s) => {
      s.shell += clearShots(g, s.origin, 104, 4 - s.shell);
      if (s.age + 1e-8 < s.duration) return;
      const target = g.nearestEnemy(s.origin.x, s.origin.y) || s.aim;
      const n = s.shell + 2;
      for (let i = 0; i < n; i++) project(g, s, s.origin, bearing(s.origin, target) + (i - (n - 1) * .5) * .13, 'bio', .72, { poison: 3 });
    }, (g, s, ctx) => {
      trace(ctx, s, s.origin, 32, 6);
      circle(ctx, s.origin, 104, s.b);
      for (let i = 0; i < s.shell + 2; i++) facet(ctx, offset(s.origin, i * TAU / 6, 50), 8, s.a, 3, s.angle);
    });

  // Bront · aim the front precisely, or move to exploit the edge of a field.
  weave('earth+ice', 1.65, (g, s) => {
    s.teeth = Array.from({ length: 5 }, (_, i) => inside(g, offset(s.origin, s.angle, 95 + i * 105)));
    s.last = new Map();
  }, rhythm(.25, .31, 5, (g, s, i) => {
    const p = s.teeth[i];
    pulse(g, p, 92, s.b);
    for (const e of nearby(g, p, 92, 8)) {
      if (s.last.get(e) === i - 1) g.applyStatus(e, 'stun', 1.5);
      hit(g, s, e, .75, 'ice');
      s.last.set(e, i);
    }
  }), (g, s, ctx) => {
    for (const p of s.teeth.slice(s.step)) trace(ctx, s, p, 21, 3);
  });

  weave('earth+water', 2, (g, s) => {
    s.center = inside(g, offset(s.origin, s.angle, 145));
    s.ends = across(s, s.center, 150);
    s.stock = 0;
  }, (g, s) => {
    s.stock += intercept(g, 8 - s.stock, shot => lane(shot, s.ends, 18));
    if (s.age + 1e-8 < 2) return;
    for (const p of [...across(s, s.center, 80), s.center]) {
      project(g, s, p, s.angle, 'water', .85 + s.stock * .13, { radius: 25, pierce: 4, knockback: 100 });
    }
  }, (g, s, ctx) => barrier(ctx, s, s.ends, 8 - s.stock));

  weave('earth+spirit', 3.2, none, rhythm(.75, 1, 3, (g, s) => {
    pulse(g, s.origin, 108, s.b);
    if (distance(g.player, s.origin) <= 108) g.healPlayer(4, true);
    else {
      const t = g.nearestEnemy(s.origin.x, s.origin.y);
      if (t) { arc(g, s.origin, t, s.b); hit(g, s, t, .85, 'spirit'); }
    }
  }), (g, s, ctx) => {
    circle(ctx, s.origin, 108, s.b);
    for (let i = s.step; i < 3; i++) facet(ctx, offset(s.origin, TAU / 4, (i - 1) * 22), 10 + i * 3, s.a, 5);
  });

  weave('earth+time', 2.45, none, rhythm(.6, .9, 3, (g, s, i) => {
    const r = 228 - i * 69;
    pulse(g, s.aim, r, s.b);
    const status = [{ slow: 2, slowFactor: .25 }, { root: 1.55 }, { stun: 1 }][i];
    g.damageArea(s.aim.x, s.aim.y, r, s.damage * [.25, .55, 1.9][i], 'earth', status);
  }), (g, s, ctx) => {
    if (s.step < 3) clock(ctx, s.aim, 228 - 69 * s.step, s.b, s.age / s.duration);
    facet(ctx, s.aim, 32, s.a, 6);
  });

  weave('beast+earth', 1.2, none, once(.55, (g, s) => {
    pulse(g, g.player, 230, s.b);
    for (const e of nearby(g, g.player, 230, 10)) {
      if (e.behavior !== 'boss') {
        g.knockback(e, g.player.x, g.player.y, 330);
        Object.assign(e, inside(g, e));
      }
      const edge = Math.min(e.x, e.y, g.width - e.x, g.height - e.y);
      hit(g, s, e, 1, 'earth');
      if (edge < 92 && !e.dead) { hit(g, s, e, 1.2, 'beast'); pulse(g, e, 48, s.a); }
    }
  }), (g, s, ctx) => {
    if (!s.step) trace(ctx, s, g.player, 230, 8);
  });

  weave('bio+earth', 2.7, none, rhythm(.4, 1, 3, (g, s) => {
    pulse(g, s.aim, 136, s.a);
    for (const e of nearby(g, s.aim, 136, 10)) {
      if (e.statuses.poison) g.applyStatus(e, 'stun', .85);
      hit(g, s, e, .55, 'bio');
    }
  }), (g, s, ctx) => {
    trace(ctx, s, s.aim, 131, 8);
    for (let i = s.step; i < 3; i++) facet(ctx, offset(s.aim, i * TAU / 3, 32), 14, s.a, 6);
  });

  // Volt-9 · links, conduction, load sharing and reactive counterattacks.
  weave('electric+ice', 1.6, (g, s) => { s.ends = across(s, s.aim, 205); },
    once(1, (g, s) => {
      arc(g, ...s.ends, s.a);
      const struck = new Set();
      for (const e of nearby(g, s.aim, 265, 8, e => lane(e, s.ends, 51))) {
        hit(g, s, e, 1.03, 'electric');
        if (!e.statuses.slow) continue;
        const t = g.nearestEnemy(e.x, e.y, 225, t => e !== t && !struck.has(t));
        if (t) { struck.add(t); hit(g, s, t, .75, 'ice'); arc(g, e, t, s.b); }
      }
    }), (g, s, ctx) => barrier(ctx, s, s.ends, s.step ? 0 : 4));

  weave('electric+nature', 1.6, (g, s) => { s.vines = []; },
    once(.55, (g, s) => {
      const seen = new Set();
      for (const e of nearby(g, g.player, 480, 6, e => !!e.statuses.root)) {
        s.vines.push(e);
        hit(g, s, e, 1.15, 'electric');
        const t = g.nearestEnemy(e.x, e.y, 330, t => !t.statuses.root && !seen.has(t));
        if (t) { seen.add(t); hit(g, s, t, .77, 'electric'); arc(g, e, t, s.a); }
      }
    }), (g, s, ctx) => {
      for (const e of s.vines) if (!e.dead) { line(ctx, s.origin, e, s.b); trace(ctx, s, e, e.radius + 3, 5); }
    });

  const pool = (g, s) => Math.min(1, distance(g.player, s.aim) / 490);
  weave('electric+water', 2.7, none, rhythm(.4, 1, 3, (g, s) => {
    const extent = pool(g, s), radius = 76 + 132 * extent;
    pulse(g, s.aim, radius, s.b);
    g.damageArea(s.aim.x, s.aim.y, radius, s.damage * (1.1 - extent * .55), 'electric');
  }), (g, s, ctx) => {
    circle(ctx, s.aim, 76 + 132 * pool(g, s), s.b);
    line(ctx, s.aim, g.player, s.a);
    trace(ctx, s, s.aim, 11, 3);
  });

  weave('electric+spirit', 2.4, (g, s) => {
    s.marked = nearby(g, s.aim, 500, 3);
    for (const e of s.marked) { arc(g, s.aim, e, s.a); hit(g, s, e, .6, 'electric'); }
  }, (g, s) => {
    const alive = s.marked.filter(e => !e.dead);
    if (s.age < .55 || s.step || !alive.length || (alive.length > 1 && s.age + 1e-8 < s.duration)) return;
    s.step++;
    for (const e of alive) {
      hit(g, s, e, 1.95 / alive.length, 'spirit');
      pulse(g, e, 65, s.b);
    }
  }, (g, s, ctx) => {
    if (!s.step) for (const e of s.marked) if (!e.dead) trace(ctx, s, e, e.radius + 6, 3);
  });

  weave('beast+electric', 4.5, (g, s) => { s.run = 0; }, (g, s) => {
    if (s.prev && s.age >= .3) s.run += distance(g.player, s.prev);
    s.prev = point(g.player);
    if (s.step >= 4 || s.run < 90) return;
    const target = g.nearestEnemy(g.player.x, g.player.y);
    if (!target) return;
    s.step++;
    s.run -= 90;
    arc(g, g.player, target, s.b);
    hit(g, s, target, .74, 'electric');
  }, (g, s, ctx) => {
    if (s.step < 4) circle(ctx, g.player, 44, s.b, Math.min(1, s.run / 90));
    for (let i = s.step; i < 4; i++) facet(ctx, offset(g.player, i * TAU / 4, 52), 7, s.a, 3);
  });

  weave('bio+electric', 4.6, (g, s) => {
    s.parasites = new Set(nearby(g, s.aim, 675, 4, shooter));
    for (const e of s.parasites) { arc(g, s.aim, e, s.b); hit(g, s, e, .65, 'bio'); }
  }, (g, s) => {
    intercept(g, s.parasites.size, shot => {
      const e = shot.source;
      if (!s.parasites.delete(e)) return false;
      arc(g, shot, e, s.b);
      if (!e.dead) hit(g, s, e, 1.45, 'bio');
      return true;
    });
  }, (g, s, ctx) => {
    for (const e of s.parasites) if (!e.dead) trace(ctx, s, e, e.radius + 6, 6);
  });


  // Glacia · moving ice, stasis, traps and selective status conversion.
  weave('ice+water', 1.5, (g, s) => { s.floe = s.origin; s.seen = new Set(); },
    (g, s) => {
      const t = Math.min(1, s.age / s.duration);
      s.floe = { x: s.origin.x * (1 - t) + s.aim.x * t, y: s.origin.y * (1 - t) + s.aim.y * t };
      for (const e of g.enemies) {
        if (e.dead || s.seen.has(e) || distance(s.floe, e) > 85 + e.radius) continue;
        s.seen.add(e);
        hit(g, s, e, .95, 'ice');
      }
      if (s.age + 1e-8 >= s.duration) {
        for (let i = 0; i < 6; i++) project(g, s, s.aim, s.angle + i * TAU / 6, 'ice', .75, { pierce: 2 });
      }
    }, (g, s, ctx) => {
      trace(ctx, s, s.floe, 80, 6);
      for (let i = 0; i < 6; i++) line(ctx, s.floe, offset(s.floe, s.angle + i * TAU / 6, 79), s.a);
    });

  weave('ice+spirit', 1.25, (g, s) => { s.judged = weakest(g, s.aim, 560, 4); },
    once(1, (g, s) => {
      for (const e of s.judged) {
        if (e.dead) { arc(g, e, g.player, s.b); g.healPlayer(3, true); }
        else { hit(g, s, e, 1.3, 'ice'); pulse(g, e, 64, s.a); }
      }
    }), (g, s, ctx) => {
      if (!s.step) for (const e of s.judged) trace(ctx, s, offset(e, -TAU / 4, e.radius + 22), 14, 3);
    });

  weave('ice+time', 1.65, (g, s) => {
    s.stasis = [];
    intercept(g, 8, shot => {
      if (distance(shot, s.aim) > 242) return false;
      s.stasis.push(point(shot));
      return true;
    });
  }, once(1.45, (g, s) => {
    for (const p of s.stasis) project(g, s, p, bearing(p, g.nearestEnemy(p.x, p.y) || s.aim), 'ice', .48);
  }), (g, s, ctx) => {
    if (s.step) return;
    clock(ctx, s.aim, 74, s.b, s.age / 1.45);
    for (const p of s.stasis) trace(ctx, s, p, 11);
  });

  weave('beast+ice', 4.25, none,
    (g, s) => {
      if (s.age < .3 || s.step) return;
      s.jaw ||= point(g.player);
      if (!g.nearestEnemy(s.jaw.x, s.jaw.y, 100)) return;
      s.step++;
      pulse(g, s.jaw, 172, s.b);
      g.damageArea(s.jaw.x, s.jaw.y, 172, s.damage * 1.75, 'beast', { root: 2.2 });
    }, (g, s, ctx) => {
      if (s.jaw && !s.step) {
        circle(ctx, s.jaw, 100, s.b);
        for (let i = 0; i < 8; i++) facet(ctx, offset(s.jaw, i * TAU / 8, 92), 15, s.a, 3, Math.PI + i * TAU / 8);
      }
    });

  function refund(g, amount) {
    const timers = g.player.cooldowns;
    for (const slot of ['a', 'b']) timers[slot] = Math.max(0, timers[slot] - amount);
  }
  weave('bio+ice', 1.35, (g, s) => { s.targets = []; s.used = 0; },
    once(.9, (g, s) => {
      s.targets = nearby(g, s.aim, 450, 6);
      for (const e of s.targets) {
        const venom = e.statuses.poison;
        if (venom) {
          s.used++;
          delete e.statuses.poison;
          refund(g, .45);
          arc(g, e, g.player, s.a);
        }
        hit(g, s, e, venom ? 1.9 : .77, 'ice');
      }
    }), (g, s, ctx) => {
      const targets = s.step ? s.targets : nearby(g, s.aim, 450, 6);
      for (const e of targets) if (!e.dead) trace(ctx, s, e, e.radius + 8, e.statuses.poison ? 6 : 4);
    });

  // Verdance · seed collection, garden defence and inherited growth.
  weave('nature+water', 5.2, (g, s) => {
    s.pads = [104, 221, 338].map(d => inside(g, offset(s.origin, s.angle, d)));
  }, (g, s) => {
    for (const p of s.pads) {
      if (p.spent || distance(g.player, p) > 46) continue;
      p.spent = true;
      g.healPlayer(4, true);
      g.damageArea(p.x, p.y, 146, s.damage * .6, 'nature', { root: 1.4 });
      pulse(g, p, 146, s.a);
    }
  }, (g, s, ctx) => {
    for (const p of s.pads) if (!p.spent) {
      trace(ctx, s, p, 32, 7);
      line(ctx, offset(p, 0, 12), offset(p, Math.PI, 12), s.a);
      line(ctx, offset(p, TAU / 4, 12), offset(p, -TAU / 4, 12), s.a);
    }
  });

  weave('nature+sound', 2, (g, s) => { s.waves = [new Set(), new Set()]; },
    (g, s) => {
      for (const [i, seen] of s.waves.entries()) {
        const r = (s.age - i * .78) * 465;
        if (r <= 0 || r > 535) continue;
        for (const e of g.enemies) {
          if (e.dead || seen.has(e) || Math.abs(distance(e, s.origin) - r) > e.radius + 26) continue;
          seen.add(e);
          if (!i) { hit(g, s, e, .5, 'nature'); g.applyStatus(e, 'root', 2); }
          else if (e.statuses.root) { hit(g, s, e, 1.2, 'sound'); g.applyStatus(e, 'stun', 1.5); }
        }
      }
    }, (g, s, ctx) => {
      for (let i = 0; i < 2; i++) {
        const r = (s.age - i * .78) * 465;
        if (r > 0 && r <= 535) circle(ctx, s.origin, r, i ? s.b : s.a);
      }
    });

  beforeImpact.add('nature+spirit');
  weave('nature+spirit', 4.5, (g, s) => { s.souls = new Set(nearby(g, s.aim, 460, 5)); },
    (g, s) => {
      for (const e of s.souls) if (e.dead) {
        s.souls.delete(e);
        g.damageArea(e.x, e.y, 137, s.damage * .55, 'nature', { root: 1.5 });
        pulse(g, e, 137, s.a);
        arc(g, e, g.player, s.b);
        g.healPlayer(2, true);
      }
    }, (g, s, ctx) => {
      for (const e of s.souls) trace(ctx, s, offset(e, -TAU / 4, e.radius + 13), 9, 5);
    });

  weave('nature+time', 4, none,
    (g, s, dt) => {
      if (distance(g.player, s.origin) <= 144) refund(g, .7 * dt);
      if (s.age + 1e-8 >= s.duration) {
        g.damageArea(s.origin.x, s.origin.y, 144, s.damage * .9, 'nature', { root: 2.4 });
        pulse(g, s.origin, 144, s.a);
      }
    }, (g, s, ctx) => {
      clock(ctx, s.origin, 144, s.b, s.age / 4);
      facet(ctx, s.origin, 125, s.a, 8);
    });

  weave('beast+nature', 3.65, (g, s) => { s.seen = new Set(); s.charges = 6; },
    (g, s) => {
      if (s.age < .25) return;
      const touches = p => Math.abs(distance(p, g.player) - 112) < 14 + p.radius;
      s.charges -= intercept(g, s.charges, touches);
      for (const e of g.enemies) {
        if (e.dead || s.seen.has(e) || !touches(e)) continue;
        s.seen.add(e);
        hit(g, s, e, 1.15, 'beast');
        g.applyStatus(e, 'root', 1.5);
      }
    }, (g, s, ctx) => {
      circle(ctx, g.player, 112, s.b);
      for (let i = 0; i < s.charges; i++) facet(ctx, offset(g.player, i * TAU / 6, 112), 11, s.a, 3, i * TAU / 6);
    });

  // Abyss · moving fronts and returning spirits.
  weave('spirit+water', 3.2, (g, s) => {
    s.boats = across(s, s.aim, 105).map(p => ({ ...inside(g, p), seen: new Set() }));
  }, (g, s, dt) => {
    for (const p of s.boats) {
      if (p.arrived) continue;
      for (const e of g.enemies) {
        if (e.dead || p.seen.has(e) || distance(p, e) > 54 + e.radius) continue;
        p.seen.add(e);
        hit(g, s, e, .88, 'spirit');
      }
      if (distance(p, g.player) <= 34 + dt * 500) {
        p.arrived = true;
        g.healPlayer(2 + Math.min(4, p.seen.size), true);
        pulse(g, g.player, 48, s.a);
      } else Object.assign(p, offset(p, bearing(p, g.player), 500 * dt));
    }
  }, (g, s, ctx) => {
    for (const p of s.boats) if (!p.arrived) {
      trace(ctx, s, p, 20, 3);
      line(ctx, p, offset(p, bearing(p, g.player), -55), s.b);
    }
  });

  weave('beast+water', 1.6, none,
    rhythm(.4, .8, 2, (g, s) => {
      for (const e of cone(g, s, g.player, 345, .76, s.b)) {
        hit(g, s, e, e.statuses.bleed ? 1.4 : .77, 'water');
        g.knockback(e, g.player.x, g.player.y, 100);
      }
    }), (g, s, ctx) => {
      if (s.step < 2) { fan(ctx, s, g.player, 345, .76); circle(ctx, g.player, 92, s.b, .48); }
    });

  weave('bio+water', 2.45, (g, s) => {
    s.pools = [-1, 0, 1].map(side => offset(s.origin, s.angle + side * .56, 90));
    s.hits = new Map();
  }, (g, s) => {
    for (const [i, p] of s.pools.entries()) Object.assign(p, inside(g, offset(s.origin, s.angle + (i - 1) * .56, 90 + s.age * 165)));
    for (const e of g.enemies) {
      const first = s.hits.get(e);
      if (e.dead || (first !== undefined && s.age - first < .32) || !s.pools.some(p => distance(p, e) <= 88 + e.radius)) continue;
      s.hits.set(e, first === undefined ? s.age : Infinity);
      if (first === undefined) hit(g, s, e, .69, 'bio');
      else { hit(g, s, e, .8, 'water'); g.knockback(e, s.origin.x, s.origin.y, 280); }
    }
  }, (g, s, ctx) => {
    for (const p of s.pools) { trace(ctx, s, p, 19, 5); circle(ctx, p, 88, s.a); }
  });

  // Echo · support and timing. A volley counts once, regardless of pellet count.
  weave('sound+spirit', 3.25, none,
    rhythm(.85, 1, 3, (g, s) => {
      pulse(g, g.player, 208, s.a);
      if (clearShots(g, g.player, 208, 1)) {
        const to = g.nearestEnemy(g.player.x, g.player.y) || s.aim;
        project(g, s, g.player, bearing(g.player, to), 'spirit', 1.25, { homing: .1 });
      } else g.healPlayer(2, true);
    }), (g, s, ctx) => {
      for (let i = s.step; i < 3; i++) trace(ctx, s, offset(g.player, i * TAU / 3, 52), 13, 5);
    });

  weave('sound+time', 2.95, (g, s) => { s.played = false; },
    rhythm(.75, 1, 3, (g, s) => {
      const r = s.played ? 235 : 126;
      clearShots(g, g.player, r, s.played ? 5 : 2);
      g.damageArea(g.player.x, g.player.y, r, s.damage * (s.played ? .88 : .43), 'sound');
      pulse(g, g.player, r, s.a);
      s.played = false;
    }), (g, s, ctx) => {
      if (s.step < 3) clock(ctx, g.player, s.played ? 76 : 49, s.played ? s.a : s.b, Math.max(0, s.age + .25 - s.step));
    });

  weave('bio+sound', 1.95, none, rhythm(.5, 1.15, 2, (g, s, i) => {
    pulse(g, s.aim, 238, s.b);
    for (const e of nearby(g, s.aim, 238, 6)) {
      if (!i) hit(g, s, e, .74, 'bio');
      else if (e.statuses.poison) {
        hit(g, s, e, .96, 'sound');
        for (const side of [-1, 1]) project(g, s, e, s.angle + side * TAU / 4, 'bio', .36);
      }
    }
  }), (g, s, ctx) => {
    circle(ctx, s.aim, 238, s.b);
    for (const p of across(s, s.aim, 55)) trace(ctx, s, p, 15, 3);
  });

  // Vesper and Aion · focus on a wounded prey, spectral debts and incubation.
  weave('beast+spirit', 2.25, none, rhythm(.45, .72, 3, (g, s, i) => {
    const [e] = weakest(g, g.player, 510, 1);
    if (!e) return;
    arc(g, offset(g.player, s.angle + i * TAU / 3, 82), e, s.b);
    hit(g, s, e, e.statuses.bleed ? 1.05 : .63, 'beast');
  }), (g, s, ctx) => {
    for (let i = s.step; i < 3; i++) trace(ctx, s, offset(g.player, s.angle + i * TAU / 3, 82), 13, 3);
    const [e] = weakest(g, g.player, 510, 1);
    if (e) circle(ctx, e, e.radius + 6, s.a);
  });

  weave('bio+spirit', 2.9, (g, s) => { s.host = g.nearestEnemy(s.aim.x, s.aim.y, 535); },
    rhythm(.48, 1, 3, (g, s) => {
      const e = s.host;
      if (!e || e.dead) return;
      if (distance(g.player, e) > 380) {
        pulse(g, e, 77, s.a);
        hit(g, s, e, 1.35, 'bio');
        s.host = null;
      } else {
        hit(g, s, e, .68, 'spirit');
        g.healPlayer(3, true);
        arc(g, e, g.player, s.b);
      }
    }), (g, s, ctx) => {
      if (!s.host || s.host.dead) return;
      line(ctx, s.host, g.player, distance(g.player, s.host) > 380 ? s.a : s.b);
      trace(ctx, s, s.host, s.host.radius + 8, 6);
    });

  weave('beast+time', 2.2, (g, s) => { s.seen = new Set(); },
    (g, s) => {
      if (s.age < .3 || s.step) return;
      s.from ||= point(g.player);
      const old = s.ghost || s.from;
      const t = Math.min(1, (s.age - .3) / 1.6);
      s.ghost = offset(s.from, bearing(s.from, s.origin), distance(s.from, s.origin) * t);
      for (const e of g.enemies) {
        if (e.dead || s.seen.has(e) || !crossed(e, old, s.ghost, 51)) continue;
        hit(g, s, e, 1.35, 'beast');
        s.seen.add(e);
      }
      if (t >= 1) { s.step++; g.player.dashCooldown = 0; pulse(g, s.origin, 70, s.b); }
    }, (g, s, ctx) => {
      if (!s.ghost || s.step) return;
      line(ctx, s.ghost, s.origin, s.b);
      trace(ctx, s, s.ghost, 29, 3);
    });

  weave('bio+time', 3.2, (g, s) => {
    s.hosts = nearby(g, s.aim, 495, 3);
    for (const e of s.hosts) hit(g, s, e, .5, 'bio');
  }, rhythm(.85, 1, 3, (g, s, i) => {
    const e = s.hosts[i];
    if (!e || e.dead) return;
    pulse(g, e, 61, s.a);
    const targets = nearby(g, e, 505, 2, t => t !== e);
    for (let j = 0; j < 2; j++) {
      const t = targets[j] || targets[0];
      const a = t ? bearing(e, t) : s.angle + Math.PI * j;
      project(g, s, offset(e, a, e.radius + 10), a, 'bio', .63);
    }
  }), (g, s, ctx) => {
    for (const [i, e] of s.hosts.entries()) if (!e.dead && i >= s.step) {
      clock(ctx, e, e.radius + 12, s.b, s.age / (.85 + i));
      facet(ctx, e, e.radius + 4, s.a, 6);
    }
  });

  LF.signatures = { cast, arm, update, draw, impact, rememberShot, pressure, recast, canRecast };
})();
