(function () {
  'use strict';
  const LF = window.LF;
  const duration = 30;
  const controls = ['Stick', 'Tir', 'A', 'B', 'Fusion', 'Esquive', 'Pause'];
  const commandKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ', 'ArrowUp', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'Space', 'KeyJ', 'Digit1', 'Digit2', 'Numpad1', 'Numpad2', 'KeyR']);
  const number = n => n.toFixed(1).replace('.', ',');
  const yes = value => value ? 'oui' : 'non observé';

  function timing(samples) {
    if (!samples.length) return 'aucune mesure';
    const sorted = samples.slice().sort((a, b) => a - b);
    const quantile = p => number(sorted[Math.ceil(sorted.length * p) - 1]);
    return 'médiane ' + quantile(.5) + ' ms · P95 ' + quantile(.95) + ' ms · ' + sorted.length + ' mesures';
  }

  function targets(items, width, height) {
    const visible = items.filter(item => item.width > 0 && item.height > 0);
    // Tolérer les fractions issues de la conversion pixels physiques / pixels CSS.
    const small = visible.filter(item => Math.min(item.width, item.height) < 43.95);
    const blocked = visible.filter(item => !item.hit || item.left < 0 || item.top < 0 ||
      item.left + item.width > width + .5 || item.top + item.height > height + .5);
    const collisions = [];
    for (const [i, a] of visible.entries()) for (const b of visible.slice(i + 1)) {
      if (a.left < b.left + b.width && b.left < a.left + a.width &&
          a.top < b.top + b.height && b.top < a.top + a.height)
        collisions.push(a.name + '/' + b.name);
    }
    const names = entries => entries.map(item => item.name).join(', ');
    return [
      visible.length + '/7 cibles visibles',
      ...visible.map(item => item.name + ' ' + Number(item.width.toFixed(1)) + '×' + Number(item.height.toFixed(1))),
      small.length ? 'sous 44 px CSS · ' + names(small) : '',
      blocked.length ? 'bord ou centre à vérifier · ' + names(blocked) : '',
      collisions.length ? 'rectangles superposés · ' + collisions.join(', ') : ''
    ].filter(Boolean).join(' · ');
  }

  class Measures {
    constructor() {
      this.frames = [];
      this.commands = [];
      this.pending = [];
      this.layouts = new Map();
      this.touches = new Set();
      this.peak = this.turns = this.hidden = this.returns = this.cancellations = 0;
      this.multitouch = this.cleared = this.wasHidden = false;
    }
    frame(timestamp) {
      if (this.last != null && timestamp > this.last) this.frames.push(timestamp - this.last);
      this.last = timestamp;
    }
    drawn(now) {
      for (const time of this.pending) if (now >= time) this.commands.push(now - time);
      this.pending.length = 0;
    }
    clear() {
      this.last = null;
      this.touches.clear();
      this.pending.length = 0;
    }
    visibility(hidden, paused) {
      if (hidden) {
        this.hidden++;
        this.wasHidden = true;
        this.clear();
      } else if (this.wasHidden) {
        this.wasHidden = false;
        if (paused) this.returns++;
      }
    }
    layout(orientation, report) {
      if (this.orientation && this.orientation !== orientation) this.turns++;
      this.orientation = orientation;
      this.layouts.set(orientation, report);
    }
  }

  // La référence est indépendante de la dynastie, du tirage des particules et des rangs.
  class DeviceGame extends LF.ArenaGame {
    constructor(canvas, root, callbacks = {}) {
      const hero = LF.inheritance.choose(LF.bench.build(0, 3), 'seal');
      super(canvas, hero, root, {
        device: true, random: LF.utils.seeded('REPERE/combat'), drawRandom: LF.utils.seeded('REPERE/image'),
        quality: LF.storage.data.settings.quality, onPause: callbacks.onPause, onEnd: callbacks.onEnd
      });
      this.measure = new Measures();
      this.entry = LF.utils.seeded('REPERE/arrivees');
      this.timer = this.hud.wave;
      this.hud.wave = null;
      this.dashes = this.knockouts = 0;
      this.observe();
    }
    readLegacyRanks() { return { vitality: 0, power: 0, resonance: 0 }; }
    gainXp() {}
    checkWaveClear() {}
    enterRealm() {
      this.wave = 1;
      this.waveActive = true;
      this.spawnTimer = .2;
      this.spawnQueue = [...'ccssccbsccssccbsccssccbs'].map(code => ({
        type: { c: 'crawler', s: 'shooter', b: 'brute' }[code], delay: 1.24
      }));
      this.audio.startMusic(0);
    }
    spawnEnemy(...args) {
      const random = this.callbacks.random;
      this.callbacks.random = this.entry;
      try { return super.spawnEnemy(...args); }
      finally { this.callbacks.random = random; }
    }
    dash() {
      const ready = this.player.dashTimer <= 0;
      super.dash();
      if (ready && this.player.dashTimer > 0) this.dashes++;
    }
    update(dt) {
      if (this.paused || this.ended) return;
      super.update(Math.min(dt, duration - this.time));
      if (this.time >= duration) this.end(true);
    }
    end(complete = false) {
      if (this.ended) return;
      if (!complete && this.player.hp <= 0) {
        this.knockouts++;
        this.player.hp = this.player.maxHp;
        this.player.invuln = 1;
        return;
      }
      this.ended = true;
      this.setPaused(true, 'end');
      // Libérer les écouteurs après la dernière image et avant de monter le bilan.
      this.endTimer = window.setTimeout(() => {
        this.endTimer = 0;
        this.callbacks.onEnd?.(this);
      }, 0);
    }
    setPaused(value, reason) {
      super.setPaused(value, reason);
      this.measure.clear();
      if (value && reason !== 'end') this.measure.cleared = !this.touchBasic && this.touchShotId === null &&
        this.touchStickId === null && !this.touchVector.x && !this.touchVector.y && !this.keys.size && !this.mouse.down;
      if (!value) this.refreshAt = performance.now() + 180;
    }
    observe() {
      const m = this.measure;
      const active = () => this.running && !this.ended && !this.paused && !document.hidden;
      this.bind(window, 'keydown', event => {
        if (active() && !event.repeat && commandKeys.has(event.code)) m.pending.push(performance.now());
      }, true);
      this.bind(this.canvas, 'pointerdown', event => {
        if (active() && event.pointerType === 'mouse') m.pending.push(performance.now());
      }, true);
      if (this.hud.mobile) {
        this.bind(this.hud.mobile, 'pointerdown', event => {
          if (!active() || !event.target.closest('.touch-stick,[data-action]')) return;
          m.pending.push(performance.now());
          if (event.pointerType === 'touch') {
            m.touches.add(event.pointerId);
            m.peak = Math.max(m.peak, m.touches.size);
          }
        }, true);
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          this.bind(this.hud.mobile, type, event => {
            if (m.touches.delete(event.pointerId) && type === 'pointercancel') m.cancellations++;
          });
        }
      }
      this.bind(document, 'visibilitychange', () => m.visibility(document.hidden, this.paused));
      this.bind(window, 'resize', () => { this.refreshAt = performance.now() + 180; });
      this.refreshAt = performance.now() + 550;
    }
    inspect() {
      if (!this.hud.pauseButton) return;
      const nodes = [this.hud.mobile.querySelector('.touch-stick'), ...this.hud.mobile.querySelectorAll('[data-action]'), this.hud.pauseButton];
      const items = nodes.map((node, i) => {
        const { width, height, left, top } = node.getBoundingClientRect();
        const hit = node.contains(document.elementFromPoint(left + width / 2, top + height / 2));
        return { width, height, left, top, hit, name: controls[i] };
      });
      this.measure.layout(window.innerWidth > window.innerHeight ? 'Paysage' : 'Portrait',
        targets(items, window.innerWidth, window.innerHeight));
      this.refreshAt = Infinity;
    }
    loop(timestamp) {
      if (this.running && !this.ended && !this.paused && !document.hidden) this.measure.frame(timestamp);
      super.loop(timestamp);
    }
    updateHud() {
      super.updateHud();
      if (this.paused || this.ended || document.hidden) return;
      const now = performance.now();
      this.measure.drawn(now);
      if (this.refreshAt <= now) this.inspect();
      const m = this.measure;
      if (this.touchBasic && this.player.moving && Math.hypot(this.touchVector.x, this.touchVector.y) > .1 &&
          m.touches.has(this.touchShotId) && m.touches.has(this.touchStickId)) m.multitouch = true;
      const text = 'Test · ' + Math.ceil(duration - this.time) + ' s' + (m.multitouch ? ' · Duo ✓' : '');
      if (this.timer && this.timer.textContent !== text) this.timer.textContent = text;
    }
  }

  function element(tag, css, text) {
    const node = document.createElement(tag);
    node.className = css;
    if (text) node.textContent = text;
    return node;
  }
  function button(label, css, handler) {
    const node = element('button', css, label);
    node.onclick = handler;
    return node;
  }
  function add(app, card) {
    const trigger = button('Diagnostic mobile', 'secondary-button device-open', () => open(app));
    card.querySelector('.modal-actions').before(trigger);
  }
  function opening(app, title, css) {
    const root = app.mount(element('section', 'journal screen-enter device-page ' + css), 'device', 'BERCEAU · DIAGNOSTIC MOBILE');
    const header = element('div', 'section-heading');
    const heading = element('div', '');
    heading.append(element('p', 'eyebrow', 'DIAGNOSTIC MOBILE · REPÈRE 01'), element('h2', '', title));
    header.append(heading, button('Retour au menu', 'ghost-button device-menu', () => app.showMenu()));
    root.append(header);
    return root;
  }
  function open(app) {
    const root = opening(app, 'Vérifier cet appareil', 'device-intro');
    const audio = { effect: 'non essayé', voice: 'non essayée', captions: 'non essayés' };
    const plan = element('div', 'device-plan');
    const demo = element('div', 'device-demo');
    const hero = LF.bench.build(0, 3);
    const portrait = element('canvas', '');
    portrait.width = portrait.height = 320;
    portrait.setAttribute('aria-hidden', 'true');
    LF.render.drawPortrait(portrait, hero);
    demo.append(portrait, element('h3', '', hero.name), element('p', '', 'Feu × Foudre · Sceau d’ambre'),
      element('p', '', '30 secondes de combat. Après un K.-O., la copie se relève. Aucun résultat de campagne.'),
      button('Lancer le test', 'primary-button device-start', () => launch(app, audio)));
    const guide = element('div', 'device-guide');
    guide.append(element('h3', '', 'Le même parcours sur deux écrans'));
    const steps = element('ol', '');
    for (const step of [
      'Déplace le stick et maintiens ● avec un autre doigt. « Duo ✓ » confirme que le jeu lit les deux gestes ensemble.',
      'Essaie A, B, F et ↯. Au clavier, utilise les flèches, J, 1, 2, R et Espace.',
      'Tourne l’écran, puis masque le jeu et reviens. La pause doit attendre ta confirmation.',
      'Ouvre Ⅱ ou appuie sur Échap pour consulter les mesures avant la fin.'
    ]) steps.append(element('li', '', step));
    guide.append(steps, element('p', '', 'Compare des séances de même durée et de même qualité graphique. Le bilan reste ici tant que tu ne le copies pas.'));
    const status = element('p', 'device-status', 'Les essais sonores respectent tes réglages. Vérifie le résultat à l’oreille.');
    status.setAttribute('role', 'status');
    const tests = element('div', 'device-buttons');
    tests.append(button('Tester un effet', 'secondary-button device-fx', () => {
      const fx = LF.audio;
      fx.play('ability');
      audio.effect = !fx.enabled || !fx.fxVolume ? 'coupé' : fx.context?.state === 'running' ?
        'demandé · moteur actif' : 'moteur non confirmé';
      status.textContent = 'Effet · ' + audio.effect + '.';
    }), button('Voix et sous-titres', 'secondary-button device-voice', () => {
      const fx = LF.audio;
      fx.voice('forge');
      audio.voice = !fx.enabled || !fx.voiceVolume ? 'coupée' : fx.speaking ?
        'demandée localement' : fx.frenchVoice() ? 'lecture non confirmée' : 'aucune voix française locale détectée';
      const strip = document.getElementById('voiceCaption');
      audio.captions = !fx.subtitles ? 'désactivés' : strip && !strip.hidden && strip.textContent ? 'affichés' : 'non observés';
      status.textContent = 'Voix · ' + audio.voice + '. Sous-titres · ' + audio.captions + '.';
    }));
    guide.append(tests, status);
    plan.append(demo, guide);
    root.append(plan);
  }

  function launch(app, audio) {
    const root = app.mount(app.template('gameTemplate'), 'game', 'DIAGNOSTIC · REPÈRE 01');
    root.classList.add('device-match');
    app.resultHandled = false;
    const game = new DeviceGame(root.querySelector('#gameCanvas'), root, {
      onPause: instance => pause(app, instance),
      onEnd: instance => {
        if (app.activeGame !== instance || app.resultHandled) return;
        app.resultHandled = true;
        summary(app, instance, audio);
      }
    });
    app.activeGame = game;
    game.start();
  }

  function pause(app, game) {
    if (game.ended || app.activeGame !== game) return;
    game.setPaused(true, 'manual');
    const resume = () => { app.closeModal(); game.setPaused(false); };
    const card = element('div', 'modal-card device-pause');
    const m = game.measure;
    const go = button('Reprendre', 'primary-button device-resume', resume);
    go.setAttribute('autofocus', '');
    const buttons = element('div', 'modal-actions device-buttons');
    buttons.append(go, button('Voir le bilan', 'secondary-button device-finish', () => game.end(false)),
      button('Retour au menu', 'ghost-button device-menu', () => app.showMenu()));
    card.append(element('h3', '', 'Diagnostic en pause'), element('p', '', number(game.time) +
      ' s · Déplacement et tir tactiles simultanés · ' + yes(m.multitouch) +
      '. Commandes relâchées · ' + yes(m.cleared) + '.'), buttons);
    app.showModal(card, { onEscape: resume });
  }

  function readings(game, audio) {
    const m = game.measure, uses = game.abilityUses;
    const rows = [
      ['Séance', number(game.time) + ' / 30 s · ' + (game.time >= duration ? 'terminée' : 'écourtée') +
        ' · qualité ' + (game.quality === 'low' ? 'économie' : game.quality === 'high' ? 'élevée' : 'moyenne')],
      ['Commandes', game.stats.shots + (game.stats.shots===1?' tir':' tirs')+' · A × ' + uses.a + ' · B × ' + uses.b + ' · F × ' + uses.fusion +
        ' · esquives × ' + game.dashes + ' · K.-O. × ' + game.knockouts],
      ['Tactile', 'Stick et tir simultanés · ' + yes(m.multitouch) + ' · maximum ' + m.peak + (m.peak===1?' contact · ':' contacts · ') +
        m.cancellations + ' annulations'],
      ['Orientation', m.turns + (m.turns===1?' changement observé':' changements observés')],
      ...m.layouts,
      ['Pause', m.hidden + (m.hidden===1?' masquage · ':' masquages · ') + m.returns + (m.returns===1?' retour':' retours')+' en pause · commandes relâchées en pause · ' + yes(m.cleared)],
      ['Images', timing(m.frames)],
      ['Commande → dessin', timing(m.commands)],
      ['Écoute', 'Effet · ' + audio.effect + '. Voix · ' + audio.voice + '. Sous-titres · ' + audio.captions + '.']
    ];
    return rows;
  }

  function summary(app, game, audio) {
    const rows = readings(game, audio);
    const root = opening(app, 'Bilan de l’appareil', 'device-report');
    const list = element('dl', 'device-readings');
    for (const [label, value] of rows) {
      const item = element('div', '');
      item.append(element('dt', '', label), element('dd', '', value));
      list.append(item);
    }
    const note = 'Images = intervalles entre rappels du navigateur. Commande → dessin = délai entre la réception d’un appui et la fin du dessin JavaScript suivant. ' +
      'P95 indique le délai sous lequel se situent 95 % des mesures. Le délai matériel de l’écran et le son entendu restent à vérifier sur place.';
    const help = 'Les dimensions sont en pixels CSS. Le repère de confort est de 44 px. Les commandes masquées sur ordinateur restent hors du relevé.';
    const buttons = element('div', 'device-buttons');
    const status = element('p', 'device-status');
    status.setAttribute('role', 'status');
    const text = ['Legacy Forge ' + LF.VERSION + ' · Repère 01', ...rows.map(([k, v]) => k + ' · ' + v), note, help].join('\n');
    buttons.append(button('Copier les mesures', 'primary-button device-copy', async () => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'Bilan copié.';
      } catch {
        let field = root.querySelector('.device-manual');
        if (!field) {
          field = element('textarea', 'device-manual');
          field.setAttribute('aria-label', 'Mesures à copier');
          field.readOnly = true;
          field.value = text;
          root.append(field);
        }
        field.focus();
        field.select();
        status.textContent = 'La copie automatique est indisponible. Copie la sélection.';
      }
    }), button('Nouvel essai', 'secondary-button device-repeat', () => open(app)));
    root.append(list, element('p', '', note), element('p', '', help), buttons, status);
  }

  LF.device = { add, pause, DeviceGame, Measures, timing, targets, readings };
})();
