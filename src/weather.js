(function () {
  'use strict';
  const LF = window.LF;
  const { seeded, clamp, alphaColor } = LF.utils;
  const TAU = Math.PI * 2;
  const RELIC = 25, FIELD = 112, DURATION = 3;
  const themes = [
    { name: 'Capsule de veille', weather: 'Pluie ionique', effect: 'Recharge de A et B accélérée de 50 %', label: 'A + B  ×1,5',
      light: '#73ffef', shade: '#22768d', edge: '#a5bada' },
    { name: 'Cœur mycélien', weather: 'Brume de spores', effect: 'Soin de base de 3 PV par seconde', label: '+3 PV/s',
      light: '#d8ff75', shade: '#54891b', edge: '#d79d61' },
    { name: 'Sceau du régent', weather: 'Braises pourpres', effect: 'Absorption de quatre tirs ennemis', label: 'BARRIÈRE',
      light: '#ff809e', shade: '#a32457', edge: '#ffd17b' },
    { name: 'Lotus de verre', weather: 'Neige de pétales', effect: 'Ennemis ordinaires ralentis de 45 %', label: 'LENTEUR',
      light: '#82faff', shade: '#7645ae', edge: '#ffafe4' },
    { name: 'Vanne d’air', weather: 'Marée de vapeur', effect: 'Recharge d’esquive doublée', label: 'ESQUIVE  ×2',
      light: '#8de7ff', shade: '#176481', edge: '#ff9956' },
    { name: 'Astrolabe d’ambre', weather: 'Éclipse filante', effect: 'Recharge de fusion accélérée de 150 %', label: 'FUSION  ×2,5',
      light: '#ffda80', shade: '#873cca', edge: '#c3aaff' }
  ];

  // La sauvegarde ramène au début de la vague. Sa graine doit reproduire les deux emplacements.
  function terrain(game, index) {
    const random = seeded('terrain:' + game.decorSeed + ':' + index);
    const motes = [];
    const count = game.quality === 'low' ? 22 : game.quality === 'medium' ? 44 : 72;
    for (let i = 0; i < count; i++) {
      motes.push({ x: random(), y: random(), size: .45 + random(), phase: random() * TAU });
    }
    return { index, theme: themes[index], motes, wave: -1, relics: [], time: 0 };
  }

  function place(game, sky) {
    sky.wave = game.wave;
    sky.secret = !!game.secret;
    sky.relics = [];
    if (!game.wave) return;
    const random = seeded([game.decorSeed, sky.index, game.wave, sky.secret].join('/'));
    // Dans les deux premiers royaumes perdus, ne jamais recouvrir le losange du passage secret.
    const seal = game.callbacks.expansion && game.realmIndex < 2 && game.wave <= 3 && !game.secret;
    const direction = seal ? ((game.wave + game.realmIndex) % 2 ? 1 : -1) : random() < .5 ? 1 : -1;
    for (const side of [-1, 1]) {
      sky.relics.push({
        x: Math.round(game.width * (.5 + side * (.18 + .09 * random()))),
        y: Math.round(game.height * (.5 + direction * side * ((seal ? .18 : .13) + .05 * random()))),
        hp: 2, life: 0, charges: 4, hits: new WeakSet()
      });
    }
  }

  function within(a, b, distance) {
    return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= distance * distance;
  }

  function shatter(game, relic, power) {
    relic.hp = Math.max(0, relic.hp - power);
    const pan = relic.x / game.width * 2 - 1;
    if (relic.hp) {
      (game.audio || LF.audio).play('hit', pan);
    } else {
      (game.audio || LF.audio).play('pulse', pan);
      relic.life = DURATION;
    }
  }

  function canBreak(game) {
    const sky = game.weather;
    return sky && game.waveActive && !game.paused && !game.ended &&
      sky.wave === game.wave && sky.secret === !!game.secret;
  }

  // Les tirs rapides croisent parfois tout le motif en une image. L’impact ne consomme aucun perçage.
  function line(game, x, y, x2, y2, width, shot) {
    if (!canBreak(game)) return;
    const dx = x2 - x, dy = y2 - y;
    const length2 = dx * dx + dy * dy || 1;
    for (const relic of game.weather.relics) {
      if (!relic.hp || (shot && relic.hits.has(shot))) continue;
      const t = clamp(((relic.x - x) * dx + (relic.y - y) * dy) / length2, 0, 1);
      const distance2 = (relic.x - x - t * dx) ** 2 + (relic.y - y - t * dy) ** 2;
      if (distance2 > (width + RELIC) ** 2) continue;
      if (shot) relic.hits.add(shot);
      shatter(game, relic, 1);
    }
  }

  function shot(game, p, dt) {
    line(game, p.x - p.vx * dt, p.y - p.vy * dt, p.x, p.y, p.radius, p);
  }

  function area(game, x, y, radius) {
    line(game, x, y, x, y, radius);
  }

  // Le Lotus ne raccourcit pas les entraves déjà appliquées par l’héritier.
  function speed(game, enemy, current) {
    const sky = game.weather;
    if (sky?.index === 3 && game.waveActive && enemy.behavior !== 'boss' && current > .55) {
      for (const relic of sky.relics) if (relic.life > 0 && within(relic, enemy, FIELD)) return .55;
    }
    return current;
  }

  function field(game, relic, dt) {
    const p = game.player;
    const inCircle = within(relic, p, FIELD);
    switch (game.weather.index) {
      case 0:
        if (inCircle) {
          p.cooldowns.a = Math.max(0, p.cooldowns.a - dt * .5);
          p.cooldowns.b = Math.max(0, p.cooldowns.b - dt * .5);
        }
        break;
      case 1:
        if (inCircle) game.healPlayer(3 * dt, false);
        break;
      case 2:
        for (let i = game.enemyProjectiles.length - 1; i >= 0; i--) {
          const bullet = game.enemyProjectiles[i];
          if (bullet.dispelled || !within(relic, bullet, FIELD)) continue;
          game.enemyProjectiles.splice(i, 1);
          if (!--relic.charges) { relic.life = 0; break; }
        }
        break;
      case 4:
        if (inCircle) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        break;
      case 5:
        if (inCircle) p.cooldowns.fusion = Math.max(0, p.cooldowns.fusion - 1.5 * dt);
        break;
    }
  }

  function update(game, dt) {
    if (game.paused || game.ended || game.callbacks.reverse || game.callbacks.quay || game.callbacks.lab) return;
    const index = game.realmIndex + (game.callbacks.expansion ? 3 : 0);
    if (!themes[index]) return;
    if (game.weather?.index !== index) game.weather = terrain(game, index);
    const sky = game.weather;
    if (!game.reducedMotion) sky.time += dt;
    if (sky.wave !== game.wave || sky.secret !== !!game.secret) place(game, sky);
    if (!game.waveActive) return;
    const player = game.player;
    for (const relic of sky.relics) {
      if (relic.hp && player.dashTimer > 0) {
        const step = player.speed * 3.5 * dt;
        const end = { x: player.x + player.dashDir.x * step, y: player.y + player.dashDir.y * step };
        if (within(relic, player, RELIC + player.radius) || within(relic, end, RELIC + player.radius)) {
          shatter(game, relic, 2);
        }
      }
      if (relic.life > 0) {
        field(game, relic, Math.min(dt, relic.life));
        relic.life = Math.max(0, relic.life - dt);
      }
    }
  }

  // Dessiner le relief en haute résolution une fois par royaume.
  function path(ctx, color, points, stroke, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    if (color) { ctx.closePath(); ctx.fillStyle = color; ctx.fill(); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function oval(ctx, x, y, w, h, color, stroke, weight = 1, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, TAU);
    if (color) { ctx.fillStyle = color; ctx.fill(); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function radiance(ctx, x, y, radius, color, alpha) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, alphaColor(color, alpha));
    light.addColorStop(.42, alphaColor(color, alpha * .38));
    light.addColorStop(1, alphaColor(color, 0));
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function relief(ctx, index, theme) {
    const { light, shade, edge } = theme;
    const dark = '#090d21', pearl = '#faffff';
    const bevel = ctx.createLinearGradient(-18, -14, 12, 21);
    for (const [stop, color] of [[0, edge], [.25, dark], [.49, edge], [.54, pearl], [.6, edge], [1, dark]]) {
      bevel.addColorStop(stop, color);
    }
    const gem = ctx.createRadialGradient(-4, -7, 0, 0, 0, 22);
    gem.addColorStop(0, pearl);
    gem.addColorStop(.35, light);
    gem.addColorStop(.66, shade);
    gem.addColorStop(1, dark);
    ctx.lineJoin = 'round';
    oval(ctx, 2, 15, 31, 12, '#030512ab');
    oval(ctx, 0, 12, 22, 11, dark, bevel, 3);
    oval(ctx, 0, 11, 18, 8, shade, dark, 2);
    radiance(ctx, 0, -4, 55, light, .46);
    switch (index) {
      case 0:
        path(ctx, gem, [-15,-20,15,-20,15,12,10,16,-10,16,-15,12], dark, 3);
        for (const side of [-1, 1]) {
          const points = [];
          for (let y = -17; y <= 13; y += 2) points.push(side * Math.sin(y * .27) * 7, y);
          path(ctx, null, points, side < 0 ? pearl : shade, 2);
          path(ctx, null, [side*12,-15,side*12,12], side < 0 ? pearl : edge, 2);
        }
        for (const y of [-17, -14, -8, -5, 4, 7]) {
          const w = Math.abs(Math.sin(y * .27)) * 6;
          path(ctx, null, [-w, y, w, y], pearl, 1);
        }
        for (const y of [-21, 14]) {
          path(ctx, bevel, [-18,y,-13,y-5,13,y-5,18,y,16,y+4,-16,y+4], dark, 2);
          path(ctx, null, [-11,y,11,y], light, 2);
        }
        oval(ctx, 0, -25, 10, 3, shade, dark);
        oval(ctx, 0, -26, 6, 2, light);
        break;
      case 1:
        for (let i = -2; i < 3; i++) {
          const side = i % 2 ? 1 : -1;
          const root = [0,4,i*6,7+side*2,i*11,15,i*13,15-side*4];
          path(ctx, null, root, dark, 7);
          path(ctx, null, root, edge, 3);
        }
        for (const side of [-1, 1]) {
          oval(ctx, side*15, 1, 8, 15, gem, dark, 2, side*.6);
          oval(ctx, side*17, -7, 3, 5, light, dark, 1, side*.6);
        }
        oval(ctx, 0, -6, 14, 21, gem, dark, 3);
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * TAU;
          oval(ctx, Math.cos(a)*10, Math.sin(a)*16-6, 1.6, 2.2, light, shade);
        }
        oval(ctx, -2, -9, 6, 10, shade, pearl, 1, .34);
        oval(ctx, -3, -11, 3, 5, light);
        break;
      case 2:
        oval(ctx, 0, -4, 19, 20, dark, bevel, 4);
        for (const side of [-1, 1]) {
          path(ctx, bevel, [0,17,side*17,11,side*25,-20,side*12,-8,side*10,3], dark, 2);
          path(ctx, null, [side*9,8,side*15,4,side*19,-8], edge, 1.5);
        }
        path(ctx, bevel, [-8,-16,0,-34,8,-16,0,15], dark, 2);
        path(ctx, gem, [0,-19,10,-4,0,12,-10,-4], edge, 2);
        path(ctx, pearl, [0,-16,0,-5,-7,-4]);
        path(ctx, shade, [0,-5,7,-4,0,8]);
        break;
      case 3:
        for (let i = 0; i < 7; i++) {
          ctx.save();
          ctx.rotate((i - 3) * .75);
          path(ctx, bevel, [0,-31,10,-14,0,0,-10,-14], dark, 2);
          path(ctx, shade, [0,-27,7,-14,0,-6]);
          path(ctx, i % 2 ? edge : light, [0,-27,-7,-14,0,-4]);
          path(ctx, null, [-6,-14,0,-27,5,-18], pearl, 1);
          ctx.restore();
        }
        oval(ctx, 0, 0, 10, 10, gem, dark, 2);
        path(ctx, pearl, [0,-7,2,-2,7,0,2,2,0,7,-2,2,-7,0,-2,-2]);
        break;
      case 4:
        for (const side of [-1, 1]) {
          path(ctx, bevel, [side*14,-8,side*30,-8,side*30,6,side*14,6], dark, 2);
          path(ctx, null, [side*26,-7,side*26,6], dark, 3);
        }
        oval(ctx, 0, -2, 23, 23, bevel, dark, 3);
        oval(ctx, 0, -2, 18, 18, gem, dark, 2);
        for (let i = 0; i < 6; i++) {
          const a = i * TAU / 6;
          const x = Math.cos(a) * 20, y = Math.sin(a) * 20;
          path(ctx, null, [0,-2,x,y-2], dark, 6);
          path(ctx, null, [0,-2,x,y-2], edge, 3);
          oval(ctx, x, y-2, 2, 2, pearl, dark);
        }
        oval(ctx, 0, -2, 8, 8, bevel, dark, 2);
        oval(ctx, 0, -2, 5, 5, light, dark, 1);
        break;
      case 5:
        path(ctx, bevel, [0,-33,6,-14,2,14,12,20,-12,20,-2,14,-6,-14], dark, 2);
        oval(ctx, 0, -5, 24, 24, dark, bevel, 3);
        for (const angle of [-.8, .8]) {
          oval(ctx, 0, -5, 27, 11, null, edge, 1.6, angle);
        }
        oval(ctx, 0, -5, 13, 13, gem, light, 2);
        oval(ctx, 4, -8, 10, 10, dark);
        path(ctx, pearl, [-10,-18,-9,-12,-3,-11,-9,-10,-10,-4,-11,-10,-17,-11,-11,-12]);
        break;
    }
  }

  function stamp(ctx, sky) {
    if (!sky.sprite) {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 224;
      const paint = sprite.getContext?.('2d');
      if (!paint) return relief(ctx, sky.index, sky.theme);
      paint.scale(2, 2);
      paint.translate(56, 56);
      relief(paint, sky.index, sky.theme);
      sky.sprite = sprite;
    }
    ctx.drawImage(sky.sprite, -56, -56, 112, 112);
  }

  function atmosphere(game, ctx, sky, contrast) {
    const { width: w, height: h } = game;
    const { time, index, theme, motes } = sky;
    const { light, edge } = theme;
    const current = Math.sin(time * .57);
    const surge = 1 + .18 * current + (game.boss ? .2 : 0);
    const low = game.quality === 'low';
    if (contrast) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (!low) {
      // Garder les lumières les plus fortes en périphérie pour distinguer les salves.
      const rise = h * (.35 + .21 * Math.sin(time * .29));
      radiance(ctx, 0, rise, h * .53, light, .21 * surge);
      radiance(ctx, w, h - rise, h * .58, index < 2 ? light : edge, .19 * surge);
      if (index === 0 || index === 4) {
        const shafts = ctx.createLinearGradient(0, 0, 0, h * .72);
        shafts.addColorStop(0, alphaColor(light, .075 * surge));
        shafts.addColorStop(1, alphaColor(light, 0));
        for (let i = 0; i < 6; i++) {
          const left = w * ((i * .393) % 1) + current * 30;
          const thickness = i % 2 ? 10 : 49;
          const base = left + (index === 4 ? -.19 : .25) * w;
          path(ctx, shafts, [left,0,left+thickness,0,base+thickness*2,h*.72,base,h*.72]);
        }
      }
      if (index === 1) {
        for (let i = 0; i < 3; i++) {
          const x = w * (.5 + .45 * Math.cos(i * 2 + time * .24));
          radiance(ctx, x, h * (.5 + .43 * Math.sin(i * 2 + time * .24)), 115, light, .075);
        }
      }
      if (index === 4) {
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          for (let x = 0; x <= w + 40; x += 38) {
            const y = h * (.14 + i * .24) + 10 * Math.sin(x * .02 + time * 1.4) +
              6 * Math.sin(i * 3 + x * .045 - time);
            if (!x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.lineWidth = i % 2 ? 2 : 5;
          ctx.strokeStyle = alphaColor(light, .045);
          ctx.stroke();
        }
      }
    }
    if (index === 5) {
      const x = w * .5, y = h * .5;
      const orbit = time * .22;
      const moon = .45 + .5 * Math.sin(orbit);
      if (!low) radiance(ctx, x, y, 170, light, .09 + .11 * moon);
      ctx.globalAlpha = .21;
      oval(ctx, x, y, 88, 88, null, light, 1.6);
      oval(ctx, x, y, 110, 110, null, edge);
      oval(ctx, x, y, 174, 53, null, edge, 2, -.47);
      ctx.globalCompositeOperation = 'source-over';
      oval(ctx, x + 24 * Math.cos(orbit), y, 75, 75, '#090925', edge, 2);
      ctx.globalCompositeOperation = 'lighter';
      oval(ctx, x + Math.cos(orbit) * 110, y + Math.sin(orbit) * 110, 5, 5, light);
    }
    if (game.reducedMotion) { ctx.restore(); return; }
    const density = game.boss ? 1 : .68 + .05 * game.wave;
    const count = Math.floor(motes.length * density);
    const wrap = a => a - Math.floor(a);
    for (let i = 0; i < count; i++) {
      const { x, y, size, phase } = motes[i];
      const sway = Math.sin(time + phase);
      const alpha = .24 + .12 * sway;
      const color = i % 4 ? light : edge;
      ctx.globalAlpha = alpha * 1.35;
      if (index === 0) {
        const t = wrap(y + time * size * .42);
        const left = wrap(x + time * .027 + current * .017) * w;
        const ground = (.3 + .7 * x) * h;
        if (t < .88) {
          const top = t * ground / .88;
          path(ctx, null, [left,top,left-2*size,top-12*size], light, size);
        } else {
          const progress = (t - .88) / .12;
          ctx.globalAlpha *= 1 - progress;
          oval(ctx, left, ground, 13 * progress, 5 * progress, null, light);
        }
      } else if (index === 1 || index === 4) {
        const top = wrap(y - time * size * .064) * h;
        const left = x * w + sway * 19;
        const r = size * (index === 4 ? 3.2 : 2);
        oval(ctx, left, top, r, r, index === 4 ? null : color, light, .9);
        if (!low && size > 1) oval(ctx, left - r * .38, top - r * .46, .8, .8, '#fff');
      } else if (index === 2) {
        const top = wrap(y - time * size * .123) * h;
        const left = x * w + 34 * Math.sin(phase + time * 1.35);
        path(ctx, color, [left,top,left+size*2,top+size*3,left+sway*5,top+size*9,left-size,top+size*2]);
      } else if (index === 3) {
        const top = wrap(y + time * size * .089) * h;
        const left = wrap(x + time * .033) * w + sway * 21;
        oval(ctx, left, top, 1 + size, size * 4, color, null, 0, phase + time * .98);
      } else {
        const left = wrap(x - time * size * .077) * w;
        const top = wrap(y + time * size * .056) * h;
        if (i % 6 === 0) {
          path(ctx, null, [left,top,left+20*size,top-8*size], color, size);
        }
        ctx.fillStyle = color;
        ctx.fillRect(left - 2*size, top, 4*size, 1);
        ctx.fillRect(left, top - 2*size, 1, 4*size);
      }
    }
    ctx.restore();
  }

  function drawRelic(ctx, sky, relic, reduced, contrast, compact) {
    const { light, edge, label } = sky.theme;
    const ink = contrast ? '#ffffff' : light;
    ctx.save();
    ctx.translate(relic.x, relic.y);
    if (relic.hp) {
      if (relic.hp === 1) {
        // Le premier impact annonce exactement la zone qui s’activera au second.
        ctx.setLineDash([6, 9]);
        oval(ctx, 0, 0, FIELD, FIELD, null, alphaColor(ink, .52), 1.5);
        ctx.setLineDash([]);
      }
      if (compact) ctx.scale(1.2, 1.2);
      stamp(ctx, sky);
      if (relic.hp === 1) {
        const crack = [-9,-21,2,-11,-4,-1,6,6,0,17];
        path(ctx, null, crack, '#070a19', 5);
        path(ctx, null, crack, '#fffaeb', 2);
      }
      for (const x of [-7, 7]) {
        const filled = x < 0 || relic.hp === 2;
        const points = [x,23,x+5,28,x,33,x-5,28];
        path(ctx, '#081125', points, '#090e1f', 5);
        path(ctx, filled ? ink : null, points, '#f4ffff', 1.2);
      }
    } else {
      const elapsed = DURATION - relic.life;
      const burst = reduced ? 1 : Math.min(1, elapsed / .43);
      oval(ctx, 0, 7, 22, 10, '#020311a1', '#1d2131');
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4;
        const dist = (9 + i * 2.8) * burst;
        const x = Math.cos(angle) * dist, y = Math.sin(angle) * dist - Math.sin(Math.PI * burst) * 17;
        ctx.globalAlpha = relic.life ? .72 : .34;
        path(ctx, i % 2 ? light : edge, [x-4,y,x+2,y-6,x+4,y+1,x,y+2], '#0d0e25');
      }
      ctx.globalAlpha = 1;
      if (relic.life > 0) {
        const radius = FIELD;
        oval(ctx, 0, 0, radius, radius, alphaColor(light, .11), '#040921bb', 5);
        oval(ctx, 0, 0, radius, radius, null, alphaColor(ink, .48), 1.5);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, radius, -Math.PI / 2, TAU * relic.life / DURATION - Math.PI / 2);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          path(ctx, ink, [-6,-radius,0,-radius+7,6,-radius], '#070d22');
        }
        const short = ['A+B ×1,5', '+3 PV/s', 'BLOC', 'LENT', 'ESQ. ×2', 'F ×2,5'];
        const text = (compact ? short[sky.index] : label) + (sky.index === 2 ? ' ' + relic.charges : '');
        ctx.font = compact ? 'bold 36px Oxanium, sans-serif' : 'bold 19px Oxanium, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = compact ? 9 : 5;
        ctx.strokeStyle = '#0a0c1a';
        ctx.strokeText(text, 0, -44, 178);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, 0, -44, 178);
      }
    }
    ctx.restore();
  }

  // Les veilleurs longent le bord et s’effacent à proximité du héros ou d’une attaque.
  function watch(game,ctx,sky) {
    if(!LF.art?.watcher || !game.wave || game.quality==='low')return;
    const {index,time,theme}=sky;
    const t=game.reducedMotion?0:time;
    const speed=[.62,.31,.25,.74,.29,.45][index];
    const phase=t*speed;
    const left=(game.wave+index)%2===0;
    const size=[92,108,118,104,121,96][index];
    const x=(left?0:game.width)+(left?1:-1)*(size*.6+10*Math.sin(phase*1.6));
    const y=game.height*(.5+.24*Math.cos(phase+index))+Math.sin(phase*3)*6;
    const dist=Math.hypot(game.player.x-x,game.player.y-y);
    const alpha=clamp((dist-74)/135,0,1)*(game.boss?.warning ? .16 : game.boss ? .29 : .66);
    if(!alpha)return;
    const beat=game.reducedMotion?false:Math.sin(t*[18,2,4,13,3,2][index])>0;
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=alpha;
    if((index===3&&!left)||(index===4&&left))ctx.scale(-1,1);
    radiance(ctx,0,0,size*.93,theme.light,.34);
    LF.art.watcher(ctx,index,beat,size);
    ctx.restore();
  }

  function draw(game, ctx) {
    const sky = game.weather;
    if (!sky || game.callbacks.reverse || game.callbacks.quay || game.callbacks.lab) return;
    const contrast = LF.storage?.data?.settings?.highContrast;
    if(!contrast)watch(game,ctx,sky);
    atmosphere(game, ctx, sky, contrast);
    if (game.waveActive) {
      const compact = window.innerWidth < 750;
      for (const relic of sky.relics) drawRelic(ctx, sky, relic, game.reducedMotion, contrast, compact);
    }
  }

  LF.weather = { themes, update, draw, shot, line, area, speed };
})();
