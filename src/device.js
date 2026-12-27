(function () {
  'use strict';
  const LF = window.LF;
  const interval = 30, endurance = 600;
  const controls = ['Stick', 'Tir', 'A', 'B', 'Fusion', 'Esquive', 'Pause'];
  const commandKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ', 'ArrowUp', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'Space', 'KeyJ', 'Digit1', 'Digit2', 'Numpad1', 'Numpad2', 'KeyR']);
  const number = n => n.toFixed(1).replace('.', ',');
  const yes = value => value ? 'oui' : 'non observé';

  function quantiles(samples) {
    if (!samples.length) return null;
    const sorted = samples.slice().sort((a, b) => a - b);
    const quantile = p => +sorted[Math.ceil(sorted.length * p) - 1].toFixed(1);
    return [sorted.length, quantile(.5), quantile(.95)];
  }
  function timing(samples) {
    const result = quantiles(samples);
    return result ? 'médiane ' + number(result[1]) + ' ms · P95 ' + number(result[2]) + ' ms · ' + result[0] + ' mesures' : 'aucune mesure';
  }

  function inspectTargets(items, width, height) {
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
    const text = [
      visible.length + '/7 cibles visibles',
      ...visible.map(item => item.name + ' ' + Number(item.width.toFixed(1)) + '×' + Number(item.height.toFixed(1))),
      small.length ? 'sous 44 px CSS · ' + names(small) : '',
      blocked.length ? 'bord ou centre à vérifier · ' + names(blocked) : '',
      collisions.length ? 'rectangles superposés · ' + collisions.join(', ') : ''
    ].filter(Boolean).join(' · ');
    const clear = visible.length === controls.length && !small.length && !blocked.length && !collisions.length;
    return { text, clear };
  }
  const targets = (...args) => inspectTargets(...args).text;

  // La réimportation modifie la date de mise à jour et la révision. Comparer uniquement le jeu.
  function profile() {
    if (LF.storage.readOnly) return null;
    const { createdAt, dynasty, activeDraft, activeRun, activeExpedition, essence, progression, statistics } = LF.storage.data;
    return LF.utils.hashString(JSON.stringify([createdAt, dynasty, activeDraft, activeRun, activeExpedition, essence, progression, statistics]));
  }
  const platforms = ['Non précisé', 'Android', 'iPhone', 'Android émulé', 'iPhone émulé', 'Autre'];
  const answers = ['Non vérifié', 'Oui', 'Non'];
  const checks = ['Support utilisé', 'Effet entendu', 'Voix entendue', 'Pause au verrouillage', 'Commandes lisibles'];
  const qualities = { low: 'Économie', medium: 'Moyenne', high: 'Élevée' };
  function report(game, manual) {
    const m = game.measure;
    const complete = game.time >= game.duration;
    return {
      version: LF.VERSION, reference: game.reference, quality: game.quality,
      reduced: game.reducedMotion, contrast: game.highContrast, duration: game.duration,
      elapsed: complete ? game.duration : Math.floor(game.time * 10) / 10,
      frames: quantiles(m.frames), commands: quantiles(m.commands),
      first: game.firstMinute ? quantiles(m.frames.slice(0, game.firstMinute)) : null,
      last: complete && game.lastMinute ? quantiles(m.frames.slice(game.lastMinute)) : null,
      duo: m.multitouch, portrait: m.clearTargets.Portrait ?? null, landscape: m.clearTargets.Paysage ?? null,
      turns: m.turns, hidden: m.hidden, returns: m.returns, cleared: m.cleared,
      shots: game.stats.shots, dashes: game.dashes, knockouts: game.knockouts,
      manual: [...manual]
    };
  }
  const encodeReport = data => 'REP1-' + LF.utils.encodeData(data);
  function decodeReport(text) {
    const invalid = () => { throw Error('Relevé invalide ou incomplet. Colle le code REP1 entier.'); };
    if (typeof text !== 'string' || text.length > 2048 || !/^REP1-[A-Za-z0-9+/]+$/.test(text.trim())) invalid();
    let data;
    try { data = LF.utils.decodeData(text.trim().slice(5)); }
    catch { invalid(); }
    const count = n => Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff;
    const time = n => Number.isFinite(n) && n >= 0 && n <= 86400000;
    const stats = a => a === null || (Array.isArray(a) && a.length === 3 && count(a[0]) && a[0] > 0 &&
      time(a[1]) && time(a[2]) && a[1] <= a[2]);
    if (!data || Object.keys(data).length !== 22 || typeof data.version !== 'string' ||
      !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(data.version) ||
      !(data.reference === null || count(data.reference)) || typeof data.quality !== 'string' || !Object.hasOwn(qualities, data.quality) ||
      ![data.reduced, data.contrast, data.duo, data.cleared].every(v => typeof v === 'boolean') ||
      ![data.portrait, data.landscape].every(v => v === null || typeof v === 'boolean') ||
      ![interval, endurance].includes(data.duration) || !time(data.elapsed) || data.elapsed > data.duration ||
      ![data.frames, data.commands, data.first, data.last].every(stats) ||
      (data.elapsed < 60 && data.first) || (data.elapsed < endurance && data.last) ||
      ![data.turns, data.hidden, data.returns, data.shots, data.dashes, data.knockouts].every(count) || data.returns > data.hidden ||
      !Array.isArray(data.manual) || data.manual.length !== checks.length ||
      !data.manual.every((v, i) => count(v) && v < (i ? answers : platforms).length)) invalid();
    return data;
  }
  function differences(a, b) {
    const issues = [];
    if (a.reference === null || b.reference === null) issues.push('sauvegarde illisible');
    else if (a.reference !== b.reference) issues.push('sauvegardes différentes');
    if (a.version !== b.version) issues.push('versions différentes');
    if (a.duration !== b.duration) issues.push('durées différentes');
    if (a.elapsed < a.duration || b.elapsed < b.duration) issues.push('séance écourtée');
    if (a.quality !== b.quality || a.reduced !== b.reduced || a.contrast !== b.contrast) issues.push('réglages visuels différents');
    if (!a.frames || !b.frames) issues.push('mesures d’images absentes');
    return issues;
  }

  class Measures {
    constructor() {
      this.frames = [];
      this.commands = [];
      this.pending = [];
      this.layouts = new Map();
      this.clearTargets = {};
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
    layout(orientation, report, clear) {
      if (this.orientation && this.orientation !== orientation) this.turns++;
      this.orientation = orientation;
      this.layouts.set(orientation, report);
      this.clearTargets[orientation] = clear;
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
      this.duration = callbacks.duration === endurance ? endurance : interval;
      this.reference = profile();
      this.highContrast = !!LF.storage.data.settings.highContrast;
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
      this.sequence = 1;
      this.populate();
      this.audio.startMusic(0);
    }
    populate() {
      this.spawnTimer = .2;
      this.spawnQueue = [...'ccssccbsccssccbsccssccbs'].map(code => ({
        type: { c: 'crawler', s: 'shooter', b: 'brute' }[code], delay: 1.24
      }));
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
      super.update(Math.min(dt, this.duration - this.time));
      if (this.time >= this.duration) return this.end(true);
      if (this.time >= this.sequence * interval) {
        // Une séance de dix minutes doit rester bornée, même si le joueur ne tire jamais.
        this.sequence++;
        this.enemies.length = this.enemyProjectiles.length = this.pickups.length = 0;
        this.populate();
        if (this.sequence === 3) this.firstMinute = this.measure.frames.length;
        if (this.sequence === 19) this.lastMinute = this.measure.frames.length;
      }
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
      const { text, clear } = inspectTargets(items, window.innerWidth, window.innerHeight);
      this.measure.layout(window.innerWidth > window.innerHeight ? 'Paysage' : 'Portrait', text, clear);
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
      const remaining = Math.ceil(this.duration - this.time);
      const text = 'Test · ' + (this.duration === endurance ? LF.utils.formatTime(remaining) : remaining + ' s') +
        (m.multitouch ? ' · Duo ✓' : '');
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

  function compareView(left, right) {
    const result = element('section', 'device-comparison');
    const issues = differences(left, right);
    result.append(element('p', 'eyebrow', 'REPÈRE 01 · DEUX SÉANCES'),
      element('h3', '', issues.length ? 'Conditions à harmoniser' : 'Sauvegarde et réglages concordants'),
      element('p', '', issues.length ? 'À revoir · ' + issues.join(' · ') + '.' :
        'Les gestes et le nombre d’adversaires encore en vie peuvent varier. Les durées basses indiquent un délai court.'));
    const table = element('table', 'device-table');
    table.setAttribute('aria-label', 'Relevés du diagnostic mobile');
    const header = table.createTHead().insertRow();
    for (const title of ['Mesure', 'A · ' + platforms[left.manual[0]], 'B · ' + platforms[right.manual[0]]]) {
      const th = element('th', '', title);
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    function row(name, format) {
      const tr = body.insertRow();
      const th = element('th', '', name);
      th.scope = 'row';
      tr.append(th);
      for (const d of [left, right]) tr.insertCell().textContent = format(d);
    }
    const ms = (values, index = 2) => values ? number(values[index]) + ' ms' : '—';
    const clear = ok => ok === null ? 'Non relevé' : ok ? '7 sur 7' : 'À revoir';
    row('Images · médiane', d => ms(d.frames, 1));
    row('Images · P95', d => ms(d.frames));
    if (left.duration === endurance || right.duration === endurance) {
      row('1ʳᵉ minute · P95', d => ms(d.first));
      row('10ᵉ minute · P95', d => ms(d.last));
    }
    row('Intervalles', d => d.frames?.[0] || 0);
    row('Appui · P95', d => ms(d.commands));
    row('Appuis mesurés', d => d.commands?.[0] || 0);
    row('Deux doigts', d => yes(d.duo));
    row('Portrait', d => clear(d.portrait));
    row('Paysage', d => clear(d.landscape));
    row('Rotations', d => d.turns);
    row('Retours en pause / masquages', d => d.returns + ' / ' + d.hidden);
    row('Entrées relâchées', d => yes(d.cleared));
    for (let i = 1; i < checks.length; i++) row(checks[i] + ' *', d => answers[d.manual[i]]);
    row('Tirs / esquives', d => d.shots + ' / ' + d.dashes);
    row('K.-O.', d => d.knockouts);
    row('Durée', d => number(d.elapsed) + ' / ' + d.duration + ' s');
    row('Version', d => d.version);
    row('Qualité', d => qualities[d.quality]);
    row('Contraste renforcé', d => d.contrast ? 'Oui' : 'Non');
    row('Mouvements réduits', d => d.reduced ? 'Oui' : 'Non');
    result.append(table, element('p', '', '* Réponses déclarées par le joueur. Le jeu ne détecte ni le modèle du téléphone, ni ce que tu entends.'),
      element('p', '', 'P95 · 95 % des délais observés ne dépassent pas cette valeur. Les traits indiquent une absence de mesure. ' +
      'Le délai d’appui va jusqu’au dessin JavaScript, sans le temps de présentation de l’écran. Un faible nombre d’appuis limite la comparaison.'));
    result.tabIndex = -1;
    return result;
  }

  function compareForm(current) {
    const panel = element('details', 'device-panel device-pair');
    panel.append(element('summary', '', current ? 'Comparer avec un autre relevé' : 'Comparer deux relevés'));
    const form = element('div', 'device-entry');
    form.append(element('p', '', current ? 'A correspond à cette séance. Colle le code du second appareil en B.' :
      'Colle deux codes REP1 pour les consulter ici. Aucun profil de jeu ne sera importé.'));
    const inputs = [];
    for (const slot of current ? ['B'] : ['A', 'B']) {
      const input = element('textarea', 'device-token device-' + slot);
      input.setAttribute('aria-label', 'Code du relevé ' + slot);
      input.placeholder = slot + ' · REP1-…';
      input.spellcheck = false;
      input.maxLength = 2049;
      inputs.push(input);
      form.append(input);
    }
    const output = element('div', 'device-output');
    const status = element('p', 'device-code-status');
    status.setAttribute('role', 'status');
    const reset = () => { output.replaceChildren(); status.textContent = ''; };
    for (const field of inputs) field.oninput = reset;
    form.append(button('Comparer', 'secondary-button device-compare', () => {
      reset();
      let a, b;
      try {
        a = current || decodeReport(inputs[0].value);
        b = decodeReport(inputs.at(-1).value);
      } catch (error) {
        status.textContent = (a ? 'B' : 'A') + ' · ' + error.message;
        (a ? inputs.at(-1) : inputs[0]).focus();
        return;
      }
      const result = compareView(a, b);
      output.append(result);
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'start' });
    }), status);
    panel.append(form, output);
    return panel;
  }

  function manualChecks(current, update) {
    const panel = element('fieldset', 'device-panel device-checks');
    panel.append(element('legend', '', 'Vérifications manuelles'),
      element('p', '', 'Renseigne seulement ce que tu as testé. Après déverrouillage, vérifie la pause et l’absence de tir résiduel.'));
    checks.forEach((name, i) => {
      const label = element('label', '', name);
      const select = element('select', 'device-check-' + i);
      for (const option of i ? answers : platforms) select.append(element('option', '', option));
      select.onchange = () => {
        current.manual[i] = select.selectedIndex;
        update();
      };
      label.append(select);
      panel.append(label);
    });
    return panel;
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
      element('p', '', 'Après un K.-O., la copie se relève. Aucun résultat de campagne.'),
      button('Test rapide · 30 s', 'primary-button device-start', () => launch(app, audio, interval)),
      button('Endurance · 10 min', 'secondary-button device-long', () => launch(app, audio, endurance)));
    const guide = element('div', 'device-guide');
    guide.append(element('h3', '', 'Le même parcours sur deux écrans'));
    const steps = element('ol', '');
    for (const step of [
      'Déplace le stick et maintiens ● avec un autre doigt. « Duo ✓ » confirme que le jeu lit les deux gestes ensemble.',
      'Essaie A, B, F et ↯. Au clavier, utilise les flèches, J, 1, 2, R et Espace.',
      'Tourne l’écran et vérifie la lisibilité. Verrouille brièvement le téléphone. À ton retour, le jeu doit attendre en pause.',
      'Ouvre Ⅱ ou appuie sur Échap pour consulter les mesures avant la fin.'
    ]) steps.append(element('li', '', step));
    guide.append(steps, element('p', '', 'Pars de la même sauvegarde et des mêmes réglages visuels sur les deux appareils. ' +
      'Choisis la même durée et conserve chaque code REP1 pour les comparer.'));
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
    root.append(plan, compareForm());
  }

  function launch(app, audio, duration) {
    const root = app.mount(app.template('gameTemplate'), 'game', 'DIAGNOSTIC · REPÈRE 01');
    root.classList.add('device-match');
    app.resultHandled = false;
    const game = new DeviceGame(root.querySelector('#gameCanvas'), root, {
      duration,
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
      ['Séance', number(game.time) + ' / ' + game.duration + ' s · ' + (game.time >= game.duration ? 'terminée' : 'écourtée') +
        ' · qualité ' + qualities[game.quality]],
      ['Commandes', game.stats.shots + (game.stats.shots===1?' tir':' tirs')+' · A × ' + uses.a + ' · B × ' + uses.b + ' · F × ' + uses.fusion +
        ' · esquives × ' + game.dashes + ' · K.-O. × ' + game.knockouts],
      ['Tactile', 'Stick et tir simultanés · ' + yes(m.multitouch) + ' · maximum ' + m.peak + (m.peak===1?' contact · ':' contacts · ') +
        m.cancellations + ' annulations'],
      ['Orientation', m.turns + (m.turns===1?' changement observé':' changements observés')],
      ...m.layouts,
      ['Pause', m.hidden + (m.hidden===1?' masquage · ':' masquages · ') + m.returns + (m.returns===1?' retour':' retours')+' en pause · commandes relâchées en pause · ' + yes(m.cleared)],
      ['Images', timing(m.frames)],
      ...(game.firstMinute ? [['Première minute', timing(m.frames.slice(0, game.firstMinute))]] : []),
      ...(game.time === endurance && game.lastMinute ? [['Dernière minute', timing(m.frames.slice(game.lastMinute))]] : []),
      ['Commande → dessin', timing(m.commands)],
      ['Écoute', 'Effet · ' + audio.effect + '. Voix · ' + audio.voice + '. Sous-titres · ' + audio.captions + '.']
    ];
    return rows;
  }

  function summary(app, game, audio) {
    const rows = readings(game, audio);
    const current = report(game, checks.map(() => 0));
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
    const pairing = compareForm(current);
    const manual = manualChecks(current, () => {
      status.textContent = 'Réponses modifiées. Copie à nouveau le relevé pour les inclure.';
      root.querySelector('.device-manual')?.remove();
      pairing.querySelector('.device-output').replaceChildren();
    });
    const copy = async (text, success) => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = success;
      } catch {
        let field = root.querySelector('.device-manual');
        if (!field) {
          field = element('textarea', 'device-manual');
          field.setAttribute('aria-label', 'Mesures à copier');
          field.readOnly = true;
          status.after(field);
        }
        field.value = text;
        field.focus();
        field.select();
        status.textContent = 'La copie automatique est indisponible. Copie la sélection.';
      }
    };
    buttons.append(button('Copier le code REP1', 'primary-button device-code', () => copy(encodeReport(current), 'Code REP1 copié.')),
      button('Copier les mesures', 'secondary-button device-copy', () => copy([
        'Legacy Forge ' + LF.VERSION + ' · Repère 01', ...rows.map(([k, v]) => k + ' · ' + v),
        ...checks.map((k, i) => k + ' · ' + (i ? answers : platforms)[current.manual[i]]), note, help
      ].join('\n'), 'Bilan copié.')), button('Nouvel essai', 'secondary-button device-repeat', () => open(app)));
    root.append(manual, element('p', '', 'Le code contient un contrôle de cohérence du profil, les mesures résumées et tes réponses. ' +
      'Le jeu ne transmet rien. Copie le code avant de quitter cet écran.'), buttons, status, pairing, list, element('p', '', note), element('p', '', help));
  }

  LF.device = { add, pause, DeviceGame, Measures, timing, targets, readings, report, encodeReport, decodeReport, differences };
})();
