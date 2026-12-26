(function () {
  'use strict';
  const LF = window.LF;
  const U = LF.utils;
  const TAU = Math.PI * 2;
  const SEAL_TIME = .85;
  const realms = [
    {
      id: 'orchard', index: 3, name: 'Verger de verre', waves: 4, boss: 'silk', secret: 'orchid',
      subtitle: 'Éveille le losange pour retrouver la graine.',
      intro: 'Les enfants sans nom ont poussé ici. Leurs souvenirs mûrissent dans des fruits de verre.',
      grid: '#9ab9bb', accent: '#7bffed', background: ['#082331', '#193143', '#6b2857'],
      packs: ['ccsccbcc', 'scssccbccs', 'cbsscccbsscc']
    },
    {
      id: 'foundry', index: 4, name: 'Forges noyées', waves: 4, boss: 'tide', secret: 'levy',
      subtitle: 'Éveille le losange pour réclamer le passage.',
      intro: 'Les forgerons ont coulé leurs enclumes pour empêcher le Progéniteur de frapper une seconde couronne.',
      grid: '#5589a3', accent: '#ffb058', background: ['#071729', '#103847', '#5a3122'],
      packs: ['bcscdsccbs', 'dclbcscscdsc', 'scdbslccdscbbc']
    },
    {
      id: 'observatory', index: 5, name: 'Observatoire d’ambre', waves: 4, boss: 'orbit',
      subtitle: 'Brise l’éclipse. Choisis l’avenir des enfants.',
      intro: 'L’Astrolabe a compté chaque naissance possible. Une seule étoile échappe encore à ses calculs.',
      grid: '#856391', accent: '#ffde90', background: ['#120d26', '#32194a', '#5b3951'],
      packs: ['slscbccdcscbc', 'scclbdsscclcbsc', 'bscldcsbccslcdccs']
    }
  ];
  const bosses = {
    silk: { name: 'La Tisseuse', hp: 1000, radius: 45, color: '#ff8ccd',
      hint: 'Quitte les fils roses avant qu’ils ne se tendent.' },
    tide: { name: 'Le Léviathan', hp: 1700, radius: 53, color: '#ffae70',
      hint: 'Sors du couloir de charge, puis passe entre les vagues.' },
    orbit: { name: 'L’Astrolabe', hp: 2600, radius: 49, color: '#ffda73',
      hint: 'Glisse entre les rayons. À mi-vie, repère aussi l’anneau.' },
    orchid: { name: 'L’Orchidée', hp: 670, radius: 40, color: '#86ffe0',
      hint: 'Les fleurs te suivent puis se figent. Écarte-toi avant l’éclosion.',
      relic: 'Graine de verre', bonus: '+28 PV maximum et soin de 28 PV.',
      scene: 'Une fleur bat comme un cœur. Dans le reflet de ses pétales, un enfant attend encore son premier souffle.' },
    levy: { name: 'Le Péager', hp: 1180, radius: 47, color: '#ffd36e',
      hint: 'Évite le harpon pour échapper à la traction et aux salves.',
      relic: 'Clef de cuivre', bonus: 'Recharge des pouvoirs et de la fusion réduite de 20 %.',
      scene: 'Sous l’eau, une cloche appelle le dernier passeur. Sa clef peut encore ouvrir la route du retour.' }
  };
  const endings = {
    refuge: { title: 'Le Refuge', action: 'Refermer le passage',
      promise: 'Garde les enfants ensemble, à l’abri du Berceau.',
      text: 'Tu suspends la dernière étoile au-dessus du Verger. Loin des registres, les enfants inventent des noms pour chaque fruit et chaque saison. Un matin, ils gravent le tien dans l’écorce.' },
    dawn: { title: 'L’Aube dispersée', action: 'Briser la voûte',
      promise: 'Rends à chaque lignée le droit de chercher son monde.',
      text: 'La voûte éclate en constellations. Un navire prend le large pour chacune. La nuit suivante, le Berceau reçoit un signal, puis cent. Aucun ne demande la permission de naître.' },
    concord: { title: 'La Concorde', action: 'Greffer les deux rives',
      promise: 'Plante la Graine et tourne la Clef. Les enfants pourront choisir leur foyer.',
      text: 'Des racines percent le fond des Forges et rejoignent la Nurserie. Le premier enfant franchit le pont, hésite et revient chercher sa sœur. Pour la première fois, le chemin fonctionne dans les deux sens.' }
  };
  const units = { c: 'crawler', b: 'brute', s: 'shooter', d: 'splitter', l: 'leech' };
  const pointName = point => {
    const realm = realms[point.realmIndex];
    const label = point.stage === 'ending' ? 'dénouement' : point.stage === 'secret' ? bosses[realm.secret].name :
      point.stage === 'gate' ? 'passage secret' : point.stage === 'reward' ? 'relique obtenue' : 'vague ' + Math.max(1, point.wave) + '/4';
    return realm.name + ' · ' + label;
  };

  class LostGame extends LF.ArenaGame {
    constructor(canvas, child, hudRoot, callbacks = {}) {
      super(canvas, child, hudRoot, { ...callbacks, expansion: true });
      this.runId = callbacks.resumeState?.id || U.randomId('lost');
      this.stage = 'wave';
      this.relics = [];
      this.attuned = false;
      this.charge = 0;
      this.saved = false;
    }

    get realm() { return realms[this.realmIndex]; }
    get secret() { return this.stage === 'secret'; }
    get seal() {
      if (!this.waveActive || this.attuned || !this.realm.secret || this.wave > 3) return null;
      const side = (this.wave + this.realmIndex) % 2;
      return { x: this.width * (side ? .33 : .67), y: this.height * .55 };
    }
    get objective() {
      if (this.boss) return bosses[this.boss.bossType].hint + ' Évite les zones rouges pour ouvrir une brèche.';
      if (this.seal) return 'Reste dans le losange pendant 0,85 s pour ouvrir le passage secret après la troisième vague.';
      if (this.attuned && this.wave < 4) return 'Sceau éveillé. Termine la vague 3 pour choisir ta route.';
      return this.realm.subtitle;
    }

    exportCheckpoint(reason) {
      return { ...super.exportCheckpoint(reason), id: this.runId, child: this.child,
        stage: this.stage, relics: [...this.relics], attuned: this.attuned };
    }

    restoreCheckpoint(raw) {
      if (!raw) return false;
      const state = LF.validation.sanitizeExpedition(raw);
      if (!super.restoreCheckpoint(state)) return false;
      this.runId = state.id;
      this.stage = state.stage;
      this.attuned = state.attuned;
      this.relics = [...state.relics];
      this.stats.bosses = [...state.stats.bosses];
      this.saved = true;
      return true;
    }

    startRestoredCheckpoint() {
      LF.audio.startMusic(this.realm.index);
      if (this.stage === 'ending' || this.stage === 'gate') return this.prompt();
      if (this.secret) return this.beginBoss(this.realm.secret);
      if (this.stage === 'reward') return this.showRelic();
      if (!this.wave) {
        this.waveTransition = 2.4;
        this.announce('EXPÉDITION REPRISE', this.realm.name, 2.2);
        LF.audio.voice?.(this.realm.id);
        return;
      }
      this.wave--;
      this.startWave();
    }

    enterRealm(index, first = false) {
      this.realmIndex = index;
      this.stage = 'wave';
      this.wave = 0;
      this.waveActive = this.attuned = false;
      this.charge = 0;
      this.boss = null;
      this.hud.bossHud?.classList.add('hidden');
      for (const list of [this.enemies, this.spawnQueue, this.enemyProjectiles, this.projectiles,
        this.pickups, this.delayedActions, this.effects, this.particles, this.damageTexts]) list.length = 0;
      LF.legend.init(this);
      this.frostPetals = this.timeSlowTimer = this.fusionAura = this.combo = this.comboTimer = 0;
      this.signature = null;
      this.ancestorTrail = [];
      this.recentShotAngles = [];
      Object.assign(this.player, { x: this.width / 2, y: this.height * .58, invuln: 0,
        dashTimer: 0, dashCooldown: 0, cooldowns: { a: 0, b: 0, fusion: 0 } });
      if (!first) this.healPlayer(this.player.maxHp * .25, false);
      LF.audio.startMusic(this.realm.index);
      LF.audio.voice?.(this.realm.id);
      this.announce(this.realm.name, this.realm.subtitle, 2.6);
      this.waveTransition = 2.8;
      this.emitCheckpoint('realm-entry');
    }

    startWave() {
      this.wave++;
      this.stage = 'wave';
      this.waveTransition = 0;
      if (this.wave === 4) return this.beginBoss(this.realm.boss);
      this.waveActive = true;
      this.charge = 0;
      this.breathUsed = false;
      this.spawnTimer = .2;
      this.spawnQueue = [...this.realm.packs[this.wave - 1]].map((unit, i) => ({
        type: units[unit], delay: i % 4 === 3 ? 1 : .29
      }));
      this.announce(this.realm.name + ' · ' + this.wave + '/4',
        this.seal ? 'Reste dans le losange · 0,85 s' : this.attuned ? 'Sceau éveillé' : 'Élimine les sentinelles', 1.6);
      this.emitCheckpoint('wave-start');
    }

    beginBoss(type) {
      this.waveActive = true;
      this.waveTransition = 0;
      this.breathUsed = false;
      this.spawnQueue = [];
      this.spawnTimer = .8;
      if (!this.secret) {
        this.spawnQueue.push(...['cc', 'csb', 'cscs'][this.realmIndex].split('').map(unit => ({ type: units[unit], delay: .65 })));
      }
      const spec = bosses[type];
      const boss = super.spawnBoss();
      // Limiter la croissance des PV pour que les lignées très anciennes restent viables.
      const hp = Math.round(spec.hp * 1.28 * (1 + Math.min(this.child.generation, 12) * .028));
      Object.assign(boss, { bossType: type, hp, maxHp: hp, name: spec.name, color: spec.color, radius: spec.radius,
        cycle: 0, attackTimer: 2.25, contactTimer: 1.3, warning: null, y: this.height * .24 });
      boss.model.name = spec.name;
      if (this.hud.bossName) this.hud.bossName.textContent = boss.name;
      LF.audio.play('boss');
      LF.audio.tension?.(true);
      LF.audio.voice?.(type);
      this.announce(this.secret ? 'GARDIEN SECRET' : spec.name, this.secret ? spec.name : this.realm.name, 1.35);
      this.emitCheckpoint('wave-start');
    }

    update(dt) {
      if (this.ended || this.paused) return;
      const seal = this.seal;
      if (seal) {
        const near = U.distance(this.player.x, this.player.y, seal.x, seal.y) <= 64;
        this.charge = near ? this.charge + dt : 0;
        if (this.charge >= SEAL_TIME) {
          this.attuned = true;
          this.addEffect('fusion', seal.x, seal.y, 26, 180, this.realm.accent, .62);
          this.announce('SCEAU ÉVEILLÉ', 'Un passage s’ouvrira après la vague 3', 1.65);
          LF.audio.play('level');
        }
      }
      super.update(dt);
    }

    checkWaveClear() {
      if (!this.waveActive || this.spawnQueue.length || this.enemies.some(e => !e.dead)) return;
      this.waveActive = false;
      this.enemyProjectiles.length = 0;
      this.projectiles.length = 0;
      this.delayedActions.length = 0;
      this.waveTransition = 0;
      this.healPlayer(this.player.maxHp * .08, false);
      if (this.secret) {
        const key = this.realm.secret;
        this.stage = 'reward';
        if (!this.relics.includes(key)) {
          this.relics.push(key);
          const p = this.player;
          if (key === 'orchid') {
            p.maxHp += 28;
            p.hp = Math.min(p.maxHp, p.hp + 28);
          } else {
            p.abilityCooldownMult = Math.max(.05, p.abilityCooldownMult * .8);
            p.fusionCooldownMult = Math.max(.05, p.fusionCooldownMult * .8);
            p.cooldowns = { a: 0, b: 0, fusion: 0 };
          }
        }
        this.emitCheckpoint('manual');
        this.showRelic();
      } else if (this.wave === 4) {
        const next = this.realmIndex + 1;
        if (next === realms.length) {
          this.stage = 'ending';
          this.emitCheckpoint('manual');
          return this.prompt();
        }
        this.announce('ROYAUME LIBÉRÉ', 'Route ouverte vers ' + realms[next].name, 1.55);
        this.delayedActions.push({ time: 1.6, fn: () => this.enqueueUpgrade('realm', () => this.enterRealm(next)) });
      } else if (this.wave === 3 && this.attuned) {
        this.stage = 'gate';
        this.emitCheckpoint('manual');
        this.prompt();
      } else {
        this.announce('VAGUE TERMINÉE', 'Vitalité restaurée', 1.3);
        this.waveTransition = 1.9;
      }
    }

    showRelic() {
      const reward = bosses[this.realm.secret];
      this.announce(reward.relic, reward.bonus, 2.6);
      this.waveTransition = 3;
    }

    prompt() {
      this.setPaused(true, 'chapter');
      this.callbacks.onChoice?.(this);
    }

    chooseRoute(key) {
      if (this.ended || !this.paused || this.stage !== 'gate' || !['secret', 'skip'].includes(key)) return false;
      this.setPaused(false);
      if (key === 'secret') {
        this.stage = 'secret';
        this.beginBoss(this.realm.secret);
      } else this.startWave();
      return true;
    }

    chooseEnding(key) {
      if (this.ended || !this.paused || this.stage !== 'ending' || !LF.validation.isEnding(key) ||
          (key === 'concord' && this.relics.length < 2)) return false;
      this.ending = key;
      this.end(true);
      return true;
    }

    end(victory) {
      if (this.ended || (victory && !this.ending)) return;
      this.ended = true;
      this.setPaused(true, 'end');
      LF.audio.stopMusic();
      LF.audio.play(victory ? 'victory' : 'defeat');
      const result = {
        victory, ending: this.ending || null, relics: [...this.relics], score: Math.round(this.stats.score),
        kills: this.stats.kills, bosses: [...this.stats.bosses], time: this.runTime,
        realm: this.realmIndex, wave: this.wave, abandoned: !victory && this.player.hp > 0
      };
      this.endTimer = window.setTimeout(() => {
        this.endTimer = 0;
        this.callbacks.onEnd?.(result);
      }, victory ? 800 : 500);
    }

    updateHud() {
      super.updateHud();
      const h = this.hud;
      if (h.realm && h.realm.textContent!==this.realm.name) h.realm.textContent = this.realm.name;
      if (h.wave && this.secret) h.wave.textContent = 'PASSAGE SECRET';
      if (h.objective && this.seal) h.objective.textContent = 'SCEAU · ' + Math.floor(100 * this.charge / SEAL_TIME) + ' %';
      if (h.bossName && this.boss) h.bossName.textContent = this.boss.name +
        (this.boss.exposed > 0 ? ' · BRÈCHE' : this.boss.hp <= this.boss.maxHp * .5 ? ' · II' : '');
    }

    drawBackground(ctx) {
      super.drawBackground(ctx, this.realm);
    }

    // Une seule géométrie sert à la prévisualisation et aux collisions.
    // Les couloirs restent fixes une fois dessinés, même après un recul du boss.
    prepare(boss) {
      const { x, y, cycle, bossType: type } = boss;
      const p = this.player;
      const angle = Math.atan2(p.y - y, p.x - x);
      const fierce = boss.hp < boss.maxHp / 2;
      const zones = [];
      const line = (a, r, length = 1650) => {
        zones.push({ x, y, r, x2: x + Math.cos(a) * length, y2: y + Math.sin(a) * length });
      };
      const disk = (cx, cy, r) => zones.push({ x: U.clamp(cx, 30, this.width - 30),
        y: U.clamp(cy, 50, this.height - 30), r });
      switch (type) {
        case 'silk':
          for (let i = -1; i <= 1; i++) line(angle + i * (fierce ? .6 : .77), 12);
          if (fierce) disk(p.x, p.y, 52);
          break;
        case 'orchid':
          disk(p.x, p.y, 62);
          for (let i = 0; i < (fierce ? 5 : 3); i++) {
            const a = i * TAU / (fierce ? 5 : 3) + cycle;
            disk(p.x + Math.cos(a) * 145, p.y + Math.sin(a) * 145, 44);
          }
          break;
        case 'tide':
          line(angle, 38, fierce ? 520 : 390);
          break;
        case 'levy':
          line(angle, 18);
          if (fierce) { line(angle + .62, 12); line(angle - .62, 12); }
          break;
        case 'orbit':
          for (let i = 0; i < (fierce ? 8 : 6); i++) line(angle + i * TAU / (fierce ? 8 : 6), 13);
          if (fierce) zones.push({ x, y, r: cycle % 2 ? 200 : 310, inner: cycle % 2 ? 160 : 270 });
          break;
      }
      return { zones, angle, fierce };
    }

    intersects(zone) {
      const p = this.player;
      if (zone.x2 == null) {
        const d = U.distance(p.x, p.y, zone.x, zone.y);
        return d <= zone.r + p.radius && (!zone.inner || d + p.radius >= zone.inner);
      }
      const dx = zone.x2 - zone.x, dy = zone.y2 - zone.y;
      const t = U.clamp(((p.x - zone.x) * dx + (p.y - zone.y) * dy) / (dx * dx + dy * dy), 0, 1);
      return U.distance(p.x, p.y, zone.x + t * dx, zone.y + t * dy) <= p.radius + zone.r;
    }

    // La carapace s’ouvre brièvement après une attaque évitée. La réduction
    // du vol de vie est locale au gardien, jamais appliquée aux soins ou à ses renforts.
    damageEnemy(enemy, amount, ...args) {
      if (!enemy || enemy !== this.boss) return super.damageEnemy(enemy, amount, ...args);
      const full = this.player.lifeSteal;
      this.player.lifeSteal *= .22;
      const exposed = enemy.exposed > 0;
      try {
        super.damageEnemy(enemy, amount * (exposed ? 1.48 : .76), ...args);
      } finally {
        this.player.lifeSteal = full;
      }
    }

    updateBoss(boss, dt, factor) {
      boss.exposed = Math.max(0, (boss.exposed || 0) - dt);
      const p = this.player;
      const type = boss.bossType;
      const aim = Math.atan2(p.y - boss.y, p.x - boss.x);
      boss.angle = aim;
      if (boss.attackTimer > .95) {
        const angle = type === 'orbit' ? boss.phase * .75 : aim + (type === 'silk' ? 1.1 : 0);
        const speed = type === 'tide' ? 78 : 48;
        boss.x += Math.cos(angle) * dt * factor * speed;
        boss.y += Math.sin(angle) * dt * factor * speed;
        if (type === 'orbit') {
          boss.x += (this.width / 2 - boss.x) * dt * factor;
          boss.y += (this.height / 2 - boss.y) * dt * factor;
        }
        boss.x = U.clamp(boss.x, 70, this.width - 70);
        boss.y = U.clamp(boss.y, 96, this.height - 70);
        return;
      }
      boss.warning ??= this.prepare(boss);
      if (boss.attackTimer > 0) return;
      const { zones, angle, fierce } = boss.warning;
      const hit = zones.some(z => this.intersects(z));
      const before = p.hp;
      if (hit) this.damagePlayer((fierce ? 1.68 : 1.34) * boss.damage, boss);
      if (this.ended) return;
      if (!hit || p.dashTimer > 0) {
        boss.exposed = 1.25;
        this.addEffect('ring', boss.x, boss.y, 100, boss.radius, '#92fff2', .6);
      }
      const fire = (source, a, speed = 215, damage = 14) =>
        this.spawnEnemyProjectile(source, a, speed, damage, boss.color);
      const ring = (count, offset) => {
        for (let i = 0; i < count; i++) fire(boss, offset + i * TAU / count);
      };
      for (const z of zones) {
        if (z.x2 != null) this.addEffect('line', z.x, z.y, z.x2, z.y2, boss.color, .32);
        else this.addEffect('shockwave', z.x, z.y, z.inner || 8, z.r, boss.color, .4);
      }
      if (type === 'silk') {
        // La Tisseuse tend un filet, puis ses petits arrivent par les bords.
        if (boss.cycle % 2 === 0) this.spawnEnemy('crawler', { mini: true });
        else ring(fierce ? 12 : 8, angle + .26);
      } else if (type === 'orchid') {
        for (const z of zones) fire(z, Math.atan2(p.y - z.y, p.x - z.x), 145, 9);
      } else if (type === 'tide') {
        boss.x = U.clamp(zones[0].x2, 70, this.width - 70);
        boss.y = U.clamp(zones[0].y2, 96, this.height - 70);
        for (const side of [-1, 1]) for (let i = -2; i <= 2; i++) {
          fire(boss, angle + side * Math.PI / 2 + i * .29, fierce ? 280 : 210);
        }
      } else if (type === 'levy') {
        if (before > p.hp) {
          p.x += (boss.x - p.x) * .48;
          p.y += (boss.y - p.y) * .48;
        }
        for (let i = -3; i <= 3; i++) fire(boss, aim + i * .25, 188, 12);
      } else {
        ring(fierce ? 15 : 10, angle + boss.cycle * .33);
      }
      LF.audio.play('pulse');
      boss.cycle++;
      boss.warning = null;
      boss.attackTimer = fierce ? 2.04 : 2.56;
    }

    drawEnemies(ctx) {
      ctx.save();
      const seal = this.seal;
      if (seal) {
        ctx.save();
        ctx.translate(seal.x, seal.y);
        ctx.beginPath(); ctx.arc(0, 0, 64, 0, TAU);
        ctx.fillStyle = '#091524a0'; ctx.fill();
        ctx.strokeStyle = '#9bffef'; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = '#fff5ae'; ctx.lineWidth = 7; ctx.beginPath();
        ctx.arc(0, 0, 61, -Math.PI / 2, TAU * this.charge / SEAL_TIME - Math.PI / 2); ctx.stroke();
        ctx.rotate(Math.PI / 4); ctx.lineWidth = 4;
        ctx.strokeRect(-19, -19, 38, 38);
        ctx.fillStyle = '#a0fff0'; ctx.fillRect(-8, -8, 16, 16);
        ctx.restore();
      }
      if (this.boss?.exposed > 0) {
        const { x, y, radius, exposed } = this.boss;
        ctx.beginPath();
        ctx.arc(x, y, radius + 16, -Math.PI / 2, TAU * exposed / 1.25 - Math.PI / 2);
        ctx.strokeStyle = '#9bfff2';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      if (this.boss?.warning) {
        const progress = U.clamp(1 - this.boss.attackTimer / .95, 0, 1);
        ctx.lineCap = 'round';
        for (const z of this.boss.warning.zones) {
          ctx.fillStyle = ctx.strokeStyle = U.alphaColor('#ff4e69', .18 + .19 * progress);
          if (z.x2 != null) {
            ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x2, z.y2);
            ctx.lineWidth = z.r * 2; ctx.stroke();
            ctx.strokeStyle = '#ffe0a6'; ctx.lineWidth = 3;
            ctx.setLineDash([12, 9]); ctx.stroke(); ctx.setLineDash([]);
          } else {
            ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU);
            if (z.inner) { ctx.moveTo(z.x + z.inner, z.y); ctx.arc(z.x, z.y, z.inner, 0, TAU, true); }
            ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffdb95'; ctx.stroke();
            ctx.beginPath(); ctx.arc(z.x, z.y, z.r,
              -Math.PI / 2, TAU * progress - Math.PI / 2); ctx.lineWidth = 6; ctx.stroke();
          }
        }
      }
      ctx.restore();
      super.drawEnemies(ctx);
    }
  }

  function el(tag, className = '', html = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.innerHTML = html;
    return node;
  }
  function button(label, className, handler) {
    const node = el('button', className);
    node.textContent = label;
    node.onclick = handler;
    return node;
  }
  function attach(app, node) {
    const open = node.querySelector('.menu-expansion') || el('button', 'ghost-button menu-expansion');
    const active = LF.storage.data.activeExpedition;
    const record = LF.storage.data.progression.expansion;
    open.classList.toggle('awakened', Boolean(active) || LF.storage.data.dynasty.some(c => c.legend));
    open.textContent = active ? 'Reprendre les Royaumes perdus' : 'Royaumes perdus' + (record.best ? ' · ' + record.best + '/12' : '');
    if (!open.parentNode) node.querySelector('.menu-actions').appendChild(open);
    open.onclick = () => hub(app);
  }
  function screen(app, title, kicker, css) {
    const node = app.mount(el('section', 'journal screen-enter ' + css,
      '<div class="section-heading"><div><p class="eyebrow">' + kicker + '</p><h2>' + title + '</h2></div></div>'), css, kicker);
    node.querySelector('.section-heading').appendChild(button('Retour au menu', 'ghost-button close-lost', () => app.showMenu()));
    return node;
  }
  function art(realm, type = realm.boss) {
    const node = el('div', 'lost-art lost-' + realm.id, '<canvas width="380" height="380" aria-hidden="true"></canvas>');
    LF.art.emblem(node.querySelector('canvas'), type);
    return node;
  }
  function hub(app, selectedId = null) {
    const data = LF.storage.data;
    const record = data.progression.expansion;
    const active = data.activeExpedition;
    const legends = data.dynasty.filter(hero => hero.legend);
    const node = screen(app, 'Les Royaumes perdus', 'SECONDE CAMPAGNE', 'lost-hub');
    const intro = el('section', 'lost-departure',
      '<div><p class="eyebrow">VAGUES · ' + record.best + '/12 &nbsp; / &nbsp; GARDIENS SECRETS · ' + record.secrets.length +
      '/2 &nbsp; / &nbsp; FINS · ' + record.endings.length + '/3</p><p>Chaque enfant rejeté a laissé un royaume de l’autre côté du verre. ' +
      'Traverse les trois royaumes avec une copie de ta Légende. L’expédition possède son propre point de reprise.</p>' +
      '<p><strong>Brèche</strong> · Évite les zones rouges du gardien. Son armure s’ouvre pendant 1,25 s. Vol de vie réduit contre les gardiens.</p></div>');
    node.appendChild(intro);
    const panel = el('div', 'lost-controls');
    intro.appendChild(panel);
    if (active) {
      panel.appendChild(el('p', '', '<strong>' + U.escapeHtml(active.child.name) + '</strong> · ' + pointName(active)));
      panel.appendChild(button('Reprendre l’expédition', 'primary-button lost-resume', () => launch(app, active.child, active)));
      panel.appendChild(button('Abandonner l’expédition', 'text-button lost-discard', () => {
        app.confirm('Abandonner l’expédition ?', 'La tentative comptera comme une défaite. Ta campagne initiale restera intacte.',
          'Abandonner', () => {
            app.closeModal();
            if (LF.storage.finishExpedition(active.id)) hub(app);
            else app.saveError('L’expédition n’a pas pu être retirée.');
          }, true);
      }));
    } else if (legends.length) {
      const field = el('label', '', 'Légende<select class="lost-hero"></select>');
      const select = field.querySelector('select');
      for (const hero of legends) select.add(new Option(hero.name + ' · G' + hero.generation, hero.id));
      if (legends.some(hero => hero.id === selectedId)) select.value = selectedId;
      panel.append(field, button('Traverser le verre', 'primary-button lost-start',
        () => launch(app, legends.find(hero => hero.id === select.value))));
    } else {
      panel.append(el('p', 'lost-lock', 'Une Légende est requise. Gagne la première campagne ou importe le code d’un héros victorieux.'),
        button('Ouvrir la forge', 'primary-button lost-locked', () => app.beginFusion('campaign')));
    }
    const route = el('div', 'journal-pages lost-route');
    for (const [i, realm] of realms.entries()) {
      const boss = bosses[realm.boss];
      const card = el('article', 'book-page');
      const body = el('div', 'page-text', '<p class="eyebrow">' + ['I', 'II', 'III'][i] + ' · VAGUES ' +
        (i * 4 + 1) + ' À ' + (i * 4 + 4) + '</p><h3>' + realm.name + '</h3><p>' + realm.intro +
        '</p><strong>' + boss.name + '</strong><p>' + boss.hint + '</p>');
      if (realm.secret) {
        const secret = bosses[realm.secret];
        const unlocked = record.secrets.includes(realm.secret);
        const detail = el('div', 'lost-detail', '<strong>' + (unlocked ? secret.name : 'Passage secret') + '</strong><p>' +
          (unlocked ? secret.relic + ' · ' + secret.bonus : 'Reste 0,85 s dans le losange pendant l’une des trois premières vagues de ce royaume.') + '</p>');
        if (unlocked) {
          const icon = el('canvas');
          icon.width = icon.height = 144;
          icon.setAttribute('aria-hidden', 'true');
          LF.art.emblem(icon, realm.secret);
          detail.prepend(icon);
        }
        body.appendChild(detail);
      } else {
        body.appendChild(el('div', 'lost-detail', '<strong>La troisième voie</strong><p>Rapporte les deux reliques au cours de la même expédition pour débloquer la fin secrète.</p>'));
      }
      card.append(art(realm), body);
      route.appendChild(card);
    }
    node.appendChild(route);
    const endingList = el('section', 'lost-library',
      '<p class="eyebrow">DÉNOUEMENTS · ' + record.wins + ' VICTOIRES · ' + record.losses + ' DÉFAITES</p>' +
      '<p>La première découverte de chaque fin rapporte 120 Essence à la dynastie.</p>');
    for (const key of record.endings) {
      const details = el('details', '', '<summary>' + endings[key].title + '</summary><p>' + endings[key].text + '</p>');
      const witnesses=data.progression.vows.filter(row=>row.endings.includes(key));
      for(const witness of witnesses){
        const hero=legends.find(h=>h.id===witness.legendId);
        if(hero)details.appendChild(button('Branche de '+hero.name+' · G'+hero.generation,'secondary-button lost-witness',()=>app.showDynasty(hero.id)));
      }
      if(!witnesses.length)details.appendChild(el('p','','Ce récit ne porte aucun nom dans les archives actuelles. Rejoue cette fin avec une Légende pour la transmettre.'));
      endingList.appendChild(details);
    }
    node.appendChild(endingList);
  }

  function showChoice(app, game) {
    const gate = game.stage === 'gate';
    const secret = bosses[game.realm.secret];
    const dialog = el('div', 'modal-card lost-dialog');
    const body = el('div', 'lost-options',
      '<p class="eyebrow">' + game.realm.name + ' · ' + (gate ? 'PASSAGE SECRET' : 'DERNIÈRE ÉTOILE') + '</p>' +
      '<h3>' + (gate ? secret.name : 'Que fera ta Légende ?') + '</h3><p>' +
      (gate ? secret.scene + ' ' + secret.hint : 'Tes futurs enfants se souviendront de ton choix. Chaque nouvelle fin rapporte 120 Essence.') + '</p>');
    dialog.append(art(game.realm, gate ? game.realm.secret : game.realm.boss), body);
    function option(id, title, subtitle) {
      const btn = el('button', 'story-option', '<strong>' + title + '</strong><span>' + subtitle + '</span>');
      btn.dataset[gate ? 'route' : 'ending'] = id;
      btn.onclick = () => {
        if (!dialog.isConnected || game !== app.activeGame || game.ended) return;
        app.closeModal();
        LF.audio.play('select');
        if (gate) game.chooseRoute(id);
        else game.chooseEnding(id);
      };
      body.appendChild(btn);
    }
    if (gate) {
      option('secret', 'Défier le gardien', secret.relic + ' · ' + secret.bonus);
      option('skip', 'Continuer vers ' + bosses[game.realm.boss].name, 'Le passage se refermera sans accorder de relique.');
    } else {
      for (const [id, story] of Object.entries(endings)) {
        if (id === 'concord' && game.relics.length !== 2) {
          body.appendChild(el('p', 'lost-lock', 'La troisième voie exige la Graine et la Clef dans une seule expédition.'));
        } else option(id, story.action, story.promise);
      }
    }
    app.showModal(dialog, { locked: true });
  }

  function launch(app, legend, resumeState = null) {
    if (app.storageChanged || LF.storage.readOnly) return app.saveError('Recharge le menu avant de lancer une expédition.');
    const child = U.deepClone(legend);
    const node = app.mount(app.template('gameTemplate'), 'game', 'LES ROYAUMES PERDUS');
    node.classList.add('lost-mode');
    app.resultHandled = false;
    const game = new LostGame(node.querySelector('#gameCanvas'), child, node, {
      resumeState, quality: LF.storage.data.settings.quality,
      onPause: instance => pause(app, instance),
      onUpgrade: (instance, payload) => app.showUpgradeModal(instance, payload),
      onChoice: instance => showChoice(app, instance),
      onCheckpoint: point => {
        if (app.activeGame !== game) return;
        game.saved = LF.storage.setExpedition(point);
        if (!game.saved) app.saveError('Point d’expédition non enregistré. Seul le dernier point confirmé reste disponible.');
      },
      onEnd: result => {
        if (app.activeGame !== game || app.resultHandled) return;
        app.resultHandled = true;
        summary(app, game, result);
      }
    });
    app.activeGame = game;
    game.start();
    // Bloquer un départ sans propriétaire persistant, avant la première vague.
    if (!resumeState && !game.saved) hub(app, child.id);
  }

  function summary(app, game, result) {
    const { ending, victory } = result;
    const story = endings[ending];
    const fresh = victory && !LF.storage.data.progression.expansion.endings.includes(ending);
    const prior = LF.storage.data.essence;
    const save = () => {
      // Si la dernière sauvegarde a échoué, restaurer le choix de fin avant
      // d’appliquer sa récompense. L’identité de la tentative reste obligatoire.
      if (LF.storage.data.activeExpedition?.id !== game.runId) return false;
      if (victory && !game.saved && !LF.storage.setExpedition(game.exportCheckpoint('manual'))) return false;
      return LF.storage.finishExpedition(game.runId, ending);
    };
    const saved = save();
    const screenNode = screen(app, story?.title || (result.abandoned ? 'Le retour' : 'La traversée interrompue'), 'ROYAUMES PERDUS', 'lost-result');
    const panel = el('section', 'lost-summary');
    const defeat = result.abandoned ? 'Ta Légende a regagné le Berceau.' :
      'La Légende survit dans tes archives. ' + game.objective;
    const copy = el('div', 'lost-options', '<p class="eyebrow">' + game.realm.name + ' · ' +
      U.formatTime(result.time) + '</p><h3>' + U.escapeHtml(game.child.name) + '</h3><p>' +
      (story?.text || defeat) + '</p><p>' + result.kills + ' éliminations · ' + result.bosses.length +
      ' gardiens · ' + result.relics.length + '/2 reliques · ' + U.formatNumber(result.score) + ' points</p>');
    if (victory) panel.dataset.ending = ending;
    const illustration = victory ? el('div', 'lost-ending-art') : art(game.realm, game.realm.boss);
    illustration.setAttribute('aria-hidden', 'true');
    panel.append(illustration, copy);
    screenNode.appendChild(panel);
    if (victory) LF.audio.voice?.(ending);
    const state = el('p', 'lost-lock');
    copy.appendChild(state);
    const status = () => {
      state.textContent = fresh ? 'Nouvelle fin · +' + (LF.storage.data.essence - prior) + ' Essence' : 'Bilan archivé.';
      if(victory && LF.storage.data.progression.vows.some(row=>row.legendId===game.child.id&&row.endings.includes(ending))){
        state.after(button('Voir l’héritage de '+game.child.name,'secondary-button lost-lineage',()=>app.showDynasty(game.child.id)));
        state.textContent+=' · '+LF.story.echoes[ending].token+' à transmettre.';
      }
      app.refreshMeta();
    };
    if (saved) status();
    else {
      state.textContent = 'Bilan non enregistré. Le dernier point de reprise confirmé est conservé.';
      app.saveError('Bilan d’expédition non enregistré.');
      const retry = button('Réessayer l’enregistrement', 'ghost-button lost-retry', () => {
        if (save()) { status(); retry.remove(); }
        else app.saveError('Enregistrement impossible.');
      });
      copy.appendChild(retry);
    }
    copy.appendChild(button('Retour aux Royaumes perdus', 'primary-button lost-again', () => hub(app, game.child.id)));
  }

  function confirmReturn(app, game, fromPause = false) {
    if (game.ended || ['upgrade', 'chapter'].includes(game.pauseReason)) return;
    game.setPaused(true, 'menu');
    const point = LF.storage.data.activeExpedition;
    const message = app.storageChanged ? 'Une autre fenêtre a modifié la sauvegarde. Quitter rechargera sa version.' :
      point?.id === game.runId ? 'Dernier point enregistré · ' + pointName(point) + '. Les actions suivantes seront perdues.' :
      'Aucun point confirmé. Quitter arrêtera cette expédition.';
    app.confirm('Retourner au Berceau ?', message, 'Quitter l’expédition', () => app.showMenu(), false,
      () => fromPause ? pause(app, game) : game.setPaused(false));
  }
  function pause(app, game) {
    if (game.ended || ['upgrade', 'chapter'].includes(game.pauseReason)) return;
    game.setPaused(true, 'manual');
    const resume = () => { app.closeModal(); game.setPaused(false); };
    const card = el('div', 'modal-card', '<p class="eyebrow">ROYAUMES PERDUS · ' + game.realm.name +
      '</p><h3>Pause</h3><p>' + game.objective + '</p><p>Reliques · ' +
      (game.relics.map(key => bosses[key].relic).join(' + ') || 'aucune') + '</p>');
    const controls = el('div', 'modal-actions');
    const play = button('Reprendre', 'primary-button resume', resume);
    play.setAttribute('autofocus', '');
    controls.append(button('Abandonner', 'ghost-button abandon', () => {
      app.confirm('Abandonner l’expédition ?', 'La tentative comptera comme une défaite et son point de reprise sera supprimé.',
        'Abandonner', () => { app.closeModal(); game.end(false); }, true, () => pause(app, game));
    }), button('Retour au Berceau', 'secondary-button return-menu', () => confirmReturn(app, game, true)), play);
    card.appendChild(controls);
    app.showModal(card, { onEscape: resume });
  }

  LF.LostGame = LostGame;
  LF.expansion = { attach, hub, pause, confirmReturn, realms, bosses, endings };
})();
