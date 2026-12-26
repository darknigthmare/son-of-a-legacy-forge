(function () {
  const LF = window.LF;
  const U = LF.utils;
  const TAU = Math.PI * 2;
  const SLOTS = ['a', 'b', 'fusion'];
  const LABELS = { a: 'A', b: 'B', fusion: 'Fusion' };
  const STAND_TIME = 18;
  const RADIUS = 126;
  const MINT = '#78ffe1';
  const ROSE = '#ff668a';

  function favourite(uses) {
    let choice = null;
    for (const slot of SLOTS) {
      if ((uses?.[slot] || 0) > (uses?.[choice] || 0)) choice = slot;
    }
    return choice;
  }

  class ReverseGame extends LF.ArenaGame {
    static mirrorFor(child) {
      const history = child.runHistory || [];
      for (let i = history.length - 1; i >= 0; i--) {
        const slot = favourite(history[i].abilityUses);
        if (slot) return slot;
      }
      return null;
    }

    constructor(canvas, child, hudRoot, callbacks = {}) {
      super(canvas, child, hudRoot, { ...callbacks, reverse: true, resumeState: null, onCheckpoint: null });
      this.gift = SLOTS.includes(callbacks.gift) ? callbacks.gift : 'a';
      this.giftName = child.abilities[{ a: 'parentA', b: 'parentB', fusion: 'fusion' }[this.gift]].name;
      this.mirrorSlot = ReverseGame.mirrorFor(child);
      this.observed = this.mirrorSlot ? null : { a: 0, b: 0, fusion: 0 };
      this.cleared = 0;
      this.between = 0;
      this.transmitted = false;
      this.clone = null;
      this.prototype = null;
      this.giftKey = window.matchMedia?.('(pointer: coarse)').matches
        ? { a: 'A', b: 'B', fusion: 'F' }[this.gift] : { a: '1', b: '2', fusion: 'R' }[this.gift];
    }

    get objective() {
      if (this.between) return this.clone ? 'Le Clone s’est divisé' : 'Le reflet est vaincu';
      if (this.cleared === 0) return this.mirrorSlot ? 'Évite la copie du geste ' + LABELS[this.mirrorSlot] : 'Le reflet observe tes gestes';
      if (this.cleared === 1) return 'Soigne le Clone dans le cercle';
      if (this.transmitted) return 'Bats Null avec le prototype';
      return this.inCircle() ? 'Lance le geste ' + this.giftKey : 'Entre dans le cercle';
    }

    inCircle() {
      return U.distance(this.player.x, this.player.y, this.width / 2, this.height / 2) <= RADIUS;
    }

    // Three independent trials use the regular arena's input, damage and XP.
    // No campaign cards, checkpoint, mission reward or story prompt can open here.
    enqueueUpgrade() {}

    enterRealm(step) {
      this.realmIndex = 2 - step;
      this.wave = 1;
      this.waveActive = false;
      this.waveTransition = 2.2;
      this.elapsed = 0;
      this.clone = this.prototype = this.boss = null;
      this.hud.bossHud?.classList.add('hidden');
      for (const list of [this.enemies, this.enemyProjectiles, this.projectiles, this.pickups,
        this.spawnQueue, this.delayedActions, this.effects, this.particles, this.damageTexts]) list.length = 0;
      this.timeSlowTimer = this.fusionAura = this.frostPetals = this.combo = this.comboTimer = 0;
      this.signature = null;
      this.recentShotAngles = [];
      this.ancestorTrail = [];
      const p = this.player;
      p.x = this.width / 2;
      p.y = this.height / 2 + [112, 78, 162][step];
      p.cooldowns = { a: 0, b: 0, fusion: 0 };
      p.dashTimer = p.dashCooldown = p.invuln = 0;
      if (step) this.healPlayer(p.maxHp * .25, false);
      LF.audio.startMusic(this.realmIndex);
      LF.audio.voice?.(['mirror','clone','prototype'][step]);
      const titles = ['LE REFLET', 'LA DIVISION', 'LE PREMIER GESTE'];
      const hints = ['Vaincs ton double', 'Protège le Clone pendant 18 s',
        'Entre dans le cercle et lance ' + this.giftKey];
      this.announce(titles[step], hints[step], 2.1);
    }

    startWave() {
      this.waveActive = true;
      if (this.cleared === 0) {
        const boss = this.spawnBoss();
        const hp = 770 + Math.min(this.child.generation, 10) * 24;
        Object.assign(boss, { bossType: 'mirror', name: 'REFLET', model: this.child,
          hp, maxHp: hp, radius: 32, damage: 16, attackTimer: 2, y: this.height * .28 });
        LF.audio.play('boss');
      } else if (this.cleared === 1) {
        this.clone = { x: this.width / 2, y: this.height / 2, hp: 100 };
        this.packs = 0;
        this.hud.bossHud?.classList.remove('hidden');
      } else {
        this.prototype = { x: this.width / 2, y: this.height / 2, timer: .18 };
      }
    }

    castAbility(slot, auto = false) {
      if (!this.acceptsGesture(slot)) return;
      super.castAbility(slot, auto);
    }

    castFusion(auto = false) {
      if (this.paused || this.ended || !this.waveActive) return;
      if (this.player.cooldowns.fusion > 0) return super.castFusion(auto);
      if (this.acceptsGesture('fusion')) super.castFusion(auto);
    }

    acceptsGesture(slot) {
      if (this.paused || this.ended || !this.waveActive || this.player.cooldowns[slot] > 0) return false;
      if (this.observed && this.cleared === 0) {
        this.observed[slot]++;
        this.mirrorSlot = favourite(this.observed);
      }
      if (!this.prototype || this.transmitted || slot !== this.gift) return true;
      // Check the launch point before movement abilities carry the hero away.
      if (!this.inCircle()) {
        this.announce('REJOINS LE CERCLE', 'Le geste reste disponible', 1);
        return false;
      }
      this.transmitted = true;
      const boss = this.spawnBoss();
      boss.hp = boss.maxHp = 1200;
      this.addEffect('fusion', this.prototype.x, this.prototype.y, 12, RADIUS, MINT, .7);
      this.announce('GESTE TRANSMIS', 'Bats Null avec le prototype', 1.1);
      LF.audio.play('boss');
      return true;
    }

    update(dt) {
      if (this.paused || this.ended) return;
      if (this.between > 0) {
        this.between = Math.max(0, this.between - dt);
        this.updateEffects(dt);
        this.updateParticles(dt);
        if (!this.between) this.enterRealm(this.cleared);
        return;
      }
      if (this.waveActive) {
        this.elapsed += dt;
        if (this.clone) this.defend(dt);
        if (this.transmitted) this.assist(dt);
      }
      super.update(dt);
    }

    checkWaveClear() {
      if (!this.waveActive || this.ended) return;
      if (this.boss || (this.clone && this.elapsed < STAND_TIME)) return;
      if (this.cleared === 2 && !this.transmitted) return;
      this.waveActive = false;
      this.cleared++;
      this.stats.score += 1000;
      this.enemyProjectiles.length = this.delayedActions.length = this.enemies.length = 0;
      if (this.cleared === 3) return this.end(true);
      this.between = 1.25;
      this.announce(this.clone ? 'DEUX VIES' : 'REFLET BRISÉ',
        this.clone ? 'Le Clone s’est divisé' : 'La Couronne libère un souvenir', this.between);
      LF.audio.play('level');
    }

    elements(slot) {
      const { parentA, parentB } = this.child.abilities;
      if (slot === 'fusion') return [parentA.element, parentB.element];
      return [slot === 'a' ? parentA.element : parentB.element];
    }

    updateBoss(boss, dt, factor) {
      if (boss.bossType !== 'mirror') return super.updateBoss(boss, dt, factor);
      const p = this.player;
      const angle = Math.atan2(p.y - boss.y, p.x - boss.x);
      boss.angle = angle;
      // Lock the gesture and its direction during the visible wind-up.
      if (boss.attackTimer > .9) {
        const x = this.width - p.x + Math.cos(this.time * 2) * 150;
        const y = this.height - p.y;
        boss.x = U.clamp(boss.x + (x - boss.x) * factor * dt, 65, this.width - 65);
        boss.y = U.clamp(boss.y + (y - boss.y) * factor * dt, 120, this.height - 65);
        return;
      }
      boss.warning ??= { angle, slot: this.mirrorSlot };
      if (boss.attackTimer > 0) return;
      const warning = boss.warning;
      const elements = warning.slot ? this.elements(warning.slot) : [this.child.element];
      for (const [index, element] of elements.entries()) {
        const color = LF.ELEMENTS[element].color;
        const circular = ['ice', 'earth', 'nature', 'sound', 'time'].includes(element);
        const seeking = ['spirit', 'electric'].includes(element);
        const count = circular ? 12 : seeking ? 3 : 7;
        for (let i = 0; i < count; i++) {
          const offset = circular ? i * TAU / count : (i - (count - 1) / 2) * .19;
          this.spawnEnemyProjectile(boss, warning.angle + offset + index * .095,
            circular ? 210 : seeking ? 180 : 290, 12, color);
          this.enemyProjectiles.at(-1).homing = seeking;
        }
        if (['shadow', 'beast'].includes(element)) {
          const { x, y } = boss;
          boss.x = U.clamp(x + Math.cos(warning.angle) * 180, 65, this.width - 65);
          boss.y = U.clamp(y + Math.sin(warning.angle) * 180, 100, this.height - 65);
          this.addEffect('line', x, y, boss.x, boss.y, color, .4);
        }
      }
      boss.warning = null;
      boss.attackTimer = 2.35;
      LF.audio.play('pulse');
    }

    defend(dt) {
      if (this.inCircle() && this.clone.hp < 100) {
        this.clone.hp = Math.min(100, this.clone.hp + dt * 3);
        if (Math.floor(this.elapsed) > Math.floor(this.elapsed - dt)) {
          this.addEffect('ring', this.clone.x, this.clone.y, RADIUS, 46, MINT, .45);
        }
      }
      if (this.packs >= 6 || this.elapsed < this.packs * 2.65) return;
      const count = 3 + Math.floor(this.packs / 2);
      for (let i = 0; i < count; i++) {
        const angle = this.packs * 1.2 + i * TAU / count;
        const enemy = this.spawnEnemy(i === 0 && this.packs > 1 ? 'brute' : 'crawler');
        const heavy = enemy.type === 'brute';
        const radius = this.height * .41;
        enemy.x = this.clone.x + radius * Math.cos(angle);
        enemy.y = this.clone.y + radius * Math.sin(angle);
        enemy.hp = enemy.maxHp = heavy ? 92 : 36;
        enemy.speed = heavy ? 64 : 88;
        this.addEffect('ring', enemy.x, enemy.y, 46, 16, ROSE, .48);
      }
      this.packs++;
    }

    updateEnemyAI(enemy, dt, factor) {
      const target = this.clone;
      if (!target) return super.updateEnemyAI(enemy, dt, factor);
      enemy.angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
      enemy.x += Math.cos(enemy.angle) * enemy.speed * dt * factor;
      enemy.y += Math.sin(enemy.angle) * enemy.speed * dt * factor;
      if (U.distance(target.x, target.y, enemy.x, enemy.y) > 24 + enemy.radius) return;
      enemy.dead = true;
      enemy.contactTimer = 1;
      target.hp = Math.max(0, target.hp - (enemy.type === 'brute' ? 22 : 13));
      this.addEffect('shockwave', target.x, target.y, 15, 74, ROSE, .35);
      LF.audio.play('hurt');
      if (!target.hp) this.end(false);
    }

    assist(dt) {
      const ally = this.prototype;
      if (!this.boss) return;
      ally.timer -= dt;
      if (ally.timer > 0) return;
      const elements = this.elements(this.gift);
      const fusion = this.gift === 'fusion';
      ally.timer = fusion ? 3.2 : 1.25;
      const angle = Math.atan2(this.boss.y - ally.y, this.boss.x - ally.x);
      for (const [i, element] of elements.entries()) {
        const color = LF.ELEMENTS[element].color;
        this.addEffect('ring', ally.x, ally.y, 10, 52 + i * 18, color, .5);
        this.spawnPlayerProjectile({ x: ally.x, y: ally.y, speed: 500, angle: angle + i * .35,
          element, color, radius: 10, damage: this.player.damage * (fusion ? 2 : 1.45), homing: .16, life: 3 });
      }
      if (fusion) {
        this.enemyProjectiles = this.enemyProjectiles.filter(shot => U.distance(ally.x, ally.y, shot.x, shot.y) > RADIUS);
        this.addEffect('shockwave', ally.x, ally.y, 35, RADIUS, MINT, .5);
      }
      LF.audio.play('pulse');
    }

    updateHud() {
      super.updateHud();
      const h = this.hud;
      const remaining = Math.max(0, Math.ceil(STAND_TIME - this.elapsed));
      const labels = ['1/3 · REFLET', '2/3 · CLONE ' + remaining + ' s', this.transmitted ? '3/3 · NULL' : '3/3 · GESTE ' + this.giftKey];
      if (h.wave) h.wave.textContent = labels[2 - this.realmIndex];
      if (h.objective) h.objective.textContent = this.objective;
      if (this.clone && !this.between) {
        if (h.bossName) h.bossName.textContent = 'CLONE · ' + Math.ceil(this.clone.hp) + ' PV';
        if (h.bossBar) h.bossBar.style.width = this.clone.hp + '%';
      } else if (this.boss?.bossType === 'mirror' && h.bossName) {
        const slot = this.boss.warning?.slot || this.mirrorSlot;
        h.bossName.textContent = slot ? 'REFLET · ' + LABELS[slot] : 'REFLET';
      }
    }

    drawEnemies(ctx) {
      ctx.save();
      const ally = this.clone || this.prototype;
      if (ally) {
        const inside = this.inCircle();
        const { x, y } = ally;
        if (!this.transmitted && !this.between) {
          ctx.fillStyle = inside ? 'rgba(86,255,194,.13)' : 'rgba(142,213,255,.07)';
          ctx.strokeStyle = inside ? MINT : '#b2daff';
          ctx.lineWidth = 3;
          if (!inside) ctx.setLineDash([12, 8]);
          ctx.beginPath(); ctx.arc(x, y, RADIUS, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.setLineDash([]);
        }
        if (this.clone) {
          const split = this.between ? 55 * (this.reducedMotion ? 1 : 1 - this.between / 1.25) : 0;
          for (const offset of split ? [-split, split] : [0]) {
            if (!LF.art?.enemy(ctx, 'splitter', x + offset, y, split ? 22 : 32)) {
              ctx.beginPath(); ctx.arc(x + offset, y, 22, 0, TAU); ctx.fillStyle = MINT; ctx.fill();
            }
          }
          ctx.strokeStyle = ally.hp <= 30 ? ROSE : MINT;
          ctx.beginPath(); ctx.arc(x, y, 45, -Math.PI / 2, TAU * ally.hp / 100 - Math.PI / 2); ctx.stroke();
        } else {
          this.drawPrototype(ctx, ally);
          if (!this.transmitted) {
            ctx.fillStyle = '#07152b'; ctx.fillRect(x - 92, y - 89, 184, 39);
            ctx.textAlign = 'center'; ctx.fillStyle = MINT; ctx.font = 'bold 24px sans-serif';
            ctx.fillText(inside ? 'LANCE ' + this.giftKey : 'APPROCHE', x, y - 61);
          }
        }
      }
      const mirror = this.boss;
      if (mirror?.bossType === 'mirror') {
        ctx.translate(mirror.x, mirror.y);
        ctx.strokeStyle = ROSE; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -57); ctx.lineTo(57, 0); ctx.lineTo(0, 57);
        ctx.lineTo(-57, 0); ctx.closePath(); ctx.stroke();
        if (mirror.warning) {
          ctx.rotate(mirror.warning.angle);
          ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(220, 0); ctx.stroke();
        }
      }
      ctx.restore();
      super.drawEnemies(ctx);
    }

    drawPrototype(ctx, ally) {
      const { x, y } = ally;
      const active = this.transmitted;
      const elements = this.elements(this.gift);
      const drift = this.reducedMotion ? 0 : Math.sin(this.time * 3) * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#050818aa';
      ctx.beginPath(); ctx.ellipse(0, 38, 27, 8, 0, 0, TAU); ctx.fill();
      ctx.translate(0, drift);
      // The unmarked mask gains one coloured half per donated element.
      for (let side = 0; side < 2; side++) {
        const tint = active ? LF.ELEMENTS[elements[side] || elements[0]].color : MINT;
        ctx.save();
        ctx.scale(side ? 1 : -1, 1);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#080c23';
        ctx.fillStyle = U.darken(tint, .36);
        const wing = active ? 12 + drift : 0;
        ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(32 + wing, -23 - wing);
        ctx.lineTo(31 + wing, 2); ctx.lineTo(16, 23); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e9f4ff';
        ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(23, -18); ctx.lineTo(21, 12);
        ctx.lineTo(0, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#101431';
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(20, -14); ctx.lineTo(17, 7);
        ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
        ctx.fillStyle = tint;
        ctx.fillRect(4, -4, 10, active ? 8 : 3);
        ctx.beginPath(); ctx.moveTo(1, -28); ctx.lineTo(13, -21); ctx.lineTo(1, -16); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    end(victory) {
      if (this.ended) return;
      this.ended = true;
      this.setPaused(true, 'end');
      LF.audio.stopMusic();
      LF.audio.play(victory ? 'victory' : 'defeat');
      const epilogue = victory
        ? `À la Nurserie, le prototype répète « ${this.giftName} ». À son deuxième essai, ${this.child.name} n’a plus besoin de lui montrer le geste.`
        : this.clone?.hp === 0 ? 'Le Clone a cédé avant la division. Reste dans son cercle pour le soigner et intercepte les assaillants.'
          : this.player.hp <= 0 ? 'La copie s’efface. La Légende reste dans les archives du Berceau.'
            : 'La Légende a quitté les Archives inversées. Sa branche reste intacte.';
      const result = { victory, cleared: this.cleared, gift: this.gift, score: Math.round(this.stats.score),
        kills: this.stats.kills, time: this.runTime, epilogue };
      this.endTimer = window.setTimeout(() => {
        this.endTimer = 0;
        this.callbacks.onEnd?.(result);
      }, victory ? 1000 : 550);
    }
  }

  LF.ReverseGame = ReverseGame;
})();
