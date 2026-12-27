(function () {
  'use strict';
  const LF = window.LF, U = LF.utils;
  const { realms, bosses } = LF.expansion;
  const lessons = {
    duel: 'Duel libre',
    salvos: 'Esquive · cinq salves',
    advanced: 'Esquive avancée · cinq salves',
    relay: 'Relais · trois gardiens'
  };
  const cues = {
    warden: ['Anneau ionique', 'Passe entre deux des quatorze éclats. Esquive vers le centre si le cercle se referme.',
      'Départ rapproché. Repère un intervalle entre les éclats dès la première pulsation.', 'Entre les éclats'],
    maw: ['Onde de choc', 'Le cercle en pointillés annonce la frappe. Sors du cercle avant sa fermeture.',
      'Les trois petits arrivent dès la première onde. Attire la meute sur le côté, puis coupe sa route.', 'Sors du cercle'],
    progenitor: ['Triple éventail', 'Trois rafales visent le même point. Déplace-toi sur le côté sans revenir sur tes pas.',
      'Téléportation avant le premier tir. Retrouve la couronne et traverse le nouvel axe de tir.', 'Décale-toi'],
    silk: ['Métier de verre', 'Trois fils se figent. Glisse entre eux. Un petit puis un anneau se relaient après la frappe.',
      'Les fils se resserrent. Quitte aussi le disque qui marque ta position.', 'Quitte les fils'],
    tide: ['Bélier des abysses', 'Sors du couloir. À la fin de la charge, deux éventails partent sur les flancs.',
      'La charge porte plus loin et les éventails accélèrent. Éloigne-toi du point d’arrivée.', 'Hors du couloir'],
    orbit: ['Cadran solaire', 'Passe entre deux des six rayons. Reste en mouvement pour échapper aux étincelles.',
      'Huit rayons et un anneau alternant entre deux distances. Cherche un secteur libre près du centre.', 'Entre les rayons'],
    orchid: ['Floraison', 'Quitte la fleur centrale par un espace entre les trois pétales. Les germes te visent ensuite.',
      'Cinq pétales encerclent la fleur. Pars aussitôt et change de cap après l’éclosion.', 'Quitte la fleur'],
    levy: ['Harpon de cuivre', 'Évite le fil tendu. Un harpon qui te blesse te rapproche des sept tirs suivants.',
      'Trois harpons couvrent l’avant du Péager. Fuis en diagonale puis longe sa salve.', 'Évite le harpon']
  };
  const roster = [
    ...LF.REALMS.map(({ boss, name }, index) => ({ id: boss.type, name: boss.name, realm: name, index })),
    ...realms.flatMap(({ boss, secret, name }, index) => [boss, secret].filter(Boolean).map(id => ({
      id, name: bosses[id].name, realm: name, index, lost: true, secret: id === secret
    })))
  ];

  // La découverte et sa reprise partagent la même transaction, même en cas de défaite.
  function encounter(point, lost) {
    if (!point) return;
    const realm = (lost ? realms : LF.REALMS)[point.realmIndex];
    if (!realm) return;
    if (lost && point.stage === 'secret') return realm.secret;
    if (point.wave === realm.waves) return lost ? realm.boss : realm.boss.type;
  }
  function record(data, point, lost = false) {
    const id = encounter(point, lost);
    const flags = data.progression.unlockedFeatures;
    if (id && flags.length < 100 && !flags.includes('academy_' + id)) flags.push('academy_' + id);
  }
  function unlocked(data = LF.storage.data) {
    const { expansion, unlockedFeatures } = data.progression;
    const ids = new Set([encounter(data.activeRun), encounter(data.activeExpedition, true)]);
    // Reprendre les archives antérieures sans attribuer un passage secret ignoré.
    for (const hero of data.dynasty) for (const run of hero.runHistory) {
      if (run.wave === LF.REALMS[run.realm]?.waves) ids.add(LF.REALMS[run.realm].boss.type);
    }
    return new Set(roster.filter(g => ids.has(g.id) || unlockedFeatures.includes('academy_' + g.id) ||
      (g.lost ? g.secret ? expansion.secrets.includes(g.id) : expansion.best >= 4 * (g.index + 1)
        : data.statistics.bossesDefeated.includes(g.name) || data.activeRun?.stats.bosses.includes(g.name))
    ).map(g => g.id));
  }

  // Les deux campagnes conservent leur IA, leurs alertes, leurs collisions et leur climat.
  const rehearsal = Base => class extends Base {
    constructor(canvas, hero, hud, guardian, lesson, slow, callbacks) {
      super(canvas, U.deepClone(hero), hud, {
        academy: true, random: U.seeded('academy/' + guardian.id), quality: LF.storage.data.settings.quality,
        onPause: callbacks.onPause, onEnd: callbacks.onEnd
      });
      this.guardian = guardian;
      this.lesson = lesson;
      this.drill = lesson !== 'duel';
      this.slow = slow;
      this.salvos = this.openings = this.dashes = this.hitsTaken = this.lostHP = 0;
      this.waveText = this.hud.wave;
      this.hud.wave = null;
    }
    enterRealm() {
      const g = this.guardian;
      this.realmIndex = g.index;
      this.wave = g.secret ? 3 : 4;
      this.waveActive = true;
      this.audio.startMusic(g.index + (g.lost ? 3 : 0));
      if (g.lost) {
        this.stage = g.secret ? 'secret' : 'wave';
        this.beginBoss(g.id);
        this.spawnQueue.length = 0;
      } else {
        this.spawnBoss();
        this.audio.play('boss');
        this.audio.voice?.(g.id);
      }
      const boss = this.target = this.boss;
      if (this.lesson === 'advanced') {
        if (g.lost) boss.hp = boss.maxHp * .49;
        else if (g.id === 'warden') Object.assign(this.player, { x: boss.x + 185, y: boss.y + 144 });
        else if (g.id === 'maw') boss.summonTimer = 1.6;
        else boss.teleportTimer = 1;
      }
      this.startHp = boss.hp;
      // Garder les indications en haut pour ne jamais couvrir une zone de danger.
      this.hud.announcement?.classList.add('hidden');
      this.announcementTimer = 0;
      this.updateHud();
    }
    gainXp() {}
    damageEnemy(enemy, ...args) {
      if (this.ended || (this.drill && enemy === this.target)) return;
      super.damageEnemy(enemy, ...args);
    }
    killEnemy(enemy, ...args) {
      super.killEnemy(enemy, ...args);
      if (enemy === this.target) this.end(true);
    }
    damagePlayer(...args) {
      const before = this.player.hp;
      super.damagePlayer(...args);
      if (before > this.player.hp) {
        this.hitsTaken++;
        this.lostHP += before - this.player.hp;
      }
    }
    dash() {
      const ready = this.player.dashTimer <= 0;
      super.dash();
      if (ready && this.player.dashTimer > 0) this.dashes++;
    }
    update(dt) {
      if (this.ended || this.paused) return;
      super.update(this.slow ? dt * .7 : dt);
    }
    updateBoss(boss, dt, factor) {
      const firing = boss.attackTimer <= 0;
      super.updateBoss(boss, dt, factor);
      if (!firing || this.ended) return;
      this.salvos++;
      if (boss.exposed > 0) this.openings++;
      if (this.drill && this.salvos === 5) {
        // Attendre la dernière rafale décalée et les 4,2 s de vie des projectiles.
        this.finishAt = this.time + 4.65;
        boss.attackTimer = boss.summonTimer = boss.teleportTimer = 6;
      }
    }
    checkWaveClear() {
      if (this.finishAt && this.time >= this.finishAt) this.end(true);
    }
    updateHud() {
      super.updateHud();
      const boss = this.boss;
      if (!boss || !this.waveText) return;
      const warning = boss.attackTimer <= (this.guardian.lost ? .95 : .9);
      const cue = warning ? cues[this.guardian.id][3] : this.finishAt ? 'Tiens bon' :
        boss.exposed > 0 ? 'Brèche' : this.drill ? 'Salves' : 'Duel';
      const text = this.relay && !warning ?
        'Relais ' + (this.relay.rows.length + 1) + '/3 · ' + (boss.exposed > 0 ? 'Brèche' : U.formatTime(this.time)) :
        cue + ' · ' + (this.drill ? this.salvos + '/5' : U.formatTime(this.time));
      if (text !== this.waveText.textContent) this.waveText.textContent = text;
      if (this.warning !== warning) {
        this.warning = warning;
        this.waveText.classList.toggle('academy-warning', warning);
      }
    }
    end(victory) {
      if (this.ended) return;
      this.ended = true;
      this.waveActive = false;
      this.setPaused(true, 'end');
      this.audio.stopMusic();
      this.audio.play(victory ? 'victory' : 'defeat');
      this.endTimer = window.setTimeout(() => {
        this.endTimer = 0;
        this.callbacks.onEnd?.({
          victory, time: this.time, salvos: this.salvos, openings: this.openings,
          hits: this.hitsTaken, lostHP: this.lostHP, dashes: this.dashes,
          damage: this.startHp - Math.max(0, this.target.hp)
        });
      }, 420);
    }
  };
  const Classic = rehearsal(LF.ArenaGame), Lost = rehearsal(LF.LostGame);

  function rank(result) {
    if (!result.victory) return 'À reprendre';
    if (result.hits === 0) return 'Or · sans blessure';
    return result.hits <= 2 ? 'Argent · 1 ou 2 coups' : 'Bronze · exercice réussi';
  }

  function create(canvas, hero, hud, config, callbacks = {}) {
    const guardian = roster.find(g => g.id === config.id);
    if (!guardian || !unlocked().has(guardian.id) || config.lesson === 'relay' || !Object.hasOwn(lessons, config.lesson))
      throw Error('Gardien ou exercice indisponible.');
    const Game = guardian.lost ? Lost : Classic;
    return new Game(canvas, hero, hud, guardian, config.lesson, config.slow === true, callbacks);
  }

  // Les dates, le nom et les palmarès de campagne ne modifient pas le combat.
  function conditions(hero, route, gear, slow) {
    const { legacy } = LF.storage.data.progression;
    const values = obj => Object.keys(obj).sort().map(key => obj[key]);
    const build = U.hashString(JSON.stringify([
      hero.generation, hero.element, hero.secondaryElement, hero.thirdElement,
      hero.abilities.parentA.element, hero.abilities.parentB.element,
      hero.mutation?.effect, hero.weakness.name, values(hero.stats), values(hero.combat)
    ])).toString(36);
    return {
      heroId: hero.id, build, gear, slow,
      vitality: legacy.vitality || 0, power: legacy.power || 0, route: [...route]
    };
  }
  function findBoard(key) {
    return LF.storage.data.progression.relays?.find(board =>
      board.heroId === key.heroId && board.build === key.build && board.gear === key.gear &&
      board.slow === key.slow && board.vitality === key.vitality && board.power === key.power &&
      board.route.every((id, i) => id === key.route[i]));
  }
  function score({ rows }) {
    const last = rows.at(-1), victory = last.hp > 0;
    return {
      victory, hp: last.hp, damage: last.damage, cleared: victory ? 3 : rows.length - 1,
      time: rows.reduce((total, row) => total + row.time, 0),
      hits: rows.reduce((total, row) => total + row.hits, 0)
    };
  }
  // Une chute précoce ne peut pas améliorer un chrono. À défaite égale, mesurer
  // les dégâts portés au dernier gardien plutôt que le temps avant le K.-O.
  function better(run, best) {
    const a = score(run), b = score(best);
    if (a.cleared !== b.cleared) return a.cleared > b.cleared;
    if (!a.victory && a.damage !== b.damage) return a.damage > b.damage;
    return a.time < b.time || (a.time === b.time && (a.hp > b.hp || (a.hp === b.hp && a.hits < b.hits)));
  }

  // Une séance garde une seule copie équipée et un seul bilan de référence.
  // Seuls les PV passent au duel suivant. Chaque arène recrée ses délais et sa météo.
  class Relay {
    constructor(hero, route, { slow = false, gear = hero.gear || 'seal' } = {}) {
      const known = unlocked();
      if (!Array.isArray(route) || route.length !== 3 || new Set(route).size !== 3 ||
          !route.every(id => known.has(id))) throw Error('Choisis trois gardiens distincts déjà rencontrés.');
      this.route = Object.freeze([...route]);
      this.hero = Object.freeze(LF.inheritance.choose(U.deepClone(hero), gear));
      this.slow = slow === true;
      this.key = conditions(this.hero, route, gear, this.slow);
      this.owner = LF.storage.data.createdAt;
      this.rows = [];
    }
    get next() { return this.done ? undefined : this.route[this.rows.length]; }
    get done() { return this.rows.length === 3 || this.rows.at(-1)?.victory === false; }
    match(canvas, hud, callbacks = {}) {
      if (this.done || this.busy) throw Error('Cette manche est déjà lancée ou le relais est terminé.');
      const id = this.next;
      const game = create(canvas, this.hero, hud, { id, lesson: 'duel', slow: this.slow }, {
        onPause: callbacks.onPause,
        onEnd: result => {
          if (!this.busy || this.next !== id) return;
          this.busy = false;
          this.rows.push({ ...result, id, startHP, hp: game.player.hp, maxHp: game.player.maxHp });
          callbacks.onEnd?.(result);
        }
      });
      const startHP = this.rows.at(-1)?.hp ?? game.player.hp;
      game.player.hp = startHP;
      game.lesson = 'relay';
      game.relay = this;
      this.busy = true;
      return game;
    }
    report() {
      const sum = key => this.rows.reduce((total, row) => total + row[key], 0);
      const cleared = this.rows.filter(row => row.victory).length;
      return {
        route: this.route, rows: this.rows.slice(), victory: cleared === 3, cleared,
        time: sum('time'), hits: sum('hits'), dashes: sum('dashes'), lostHP: sum('lostHP'),
        hp: this.rows.at(-1)?.hp, maxHp: this.rows[0]?.maxHp
      };
    }
    archive() {
      if (this.saved) return this.saved;
      if (!this.done || this.owner !== LF.storage.data.createdAt) return null;
      const { maxRelayHistory, maxRelayBoards } = LF.validation.LIMITS;
      const old = findBoard(this.key);
      const run = {
        at: new Date().toISOString(),
        rows: this.rows.map(({ hp, lostHP, hits, time, damage }) => ({ hp, lostHP, hits, time, damage }))
      };
      const record = !old || better(run, old.best);
      const splits = old ? [...old.splits] : [null, null, null];
      run.rows.forEach((row, i) => {
        const best = splits[i];
        if (row.hp > 0 && (!best || row.time < best.time || (row.time === best.time && row.lostHP < best.lostHP)))
          splits[i] = row;
      });
      const board = {
        ...this.key, name: this.hero.name, attempts: Math.min(1e9, (old?.attempts || 0) + 1),
        wins: Math.min(1e9, (old?.wins || 0) + Number(score(run).victory)),
        best: record ? run : old.best, history: [run, ...(old?.history || [])].slice(0, maxRelayHistory), splits
      };
      const rest = (LF.storage.data.progression.relays || []).filter(entry => entry !== old);
      const saved = LF.storage._transaction(data => {
        data.progression.relays = [board, ...rest].slice(0, maxRelayBoards);
      }, 'relay');
      if (!saved.ok) return null;
      this.saved = { board: LF.storage.data.progression.relays[0], record, replaced: rest.length >= maxRelayBoards };
      return this.saved;
    }
    replay(order = 'same') {
      const route = [...this.route];
      if (order === 'reverse') route.reverse();
      else if (order === 'rotate') route.push(route.shift());
      else if (order !== 'same') throw Error('Ordre de relais inconnu.');
      const next = new Relay(this.hero, route, { slow: this.slow });
      next.previous = this.done ? this.report() : this.previous;
      return next;
    }
  }

  const guardianById = id => roster.find(g => g.id === id);
  const seconds = t => t.toFixed(1).replace('.', ',') + ' s';
  const hpText = hp => U.formatNumber(Math.ceil(hp)) + ' PV';

  function element(tag, css, html = '') {
    const node = document.createElement(tag);
    node.className = css;
    node.innerHTML = html;
    return node;
  }
  function button(label, css, action) {
    const node = element('button', css);
    node.textContent = label;
    node.onclick = action;
    return node;
  }
  function image(size) {
    const canvas = element('canvas', '');
    canvas.width = canvas.height = size;
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  }
  function attach(app, menu) {
    menu.querySelector('.menu-expansion').before(button('Académie des gardiens · ' + unlocked().size + '/8',
      'ghost-button menu-academy', () => open(app)));
  }
  function directions(g) {
    return g.secret ? 'Reste dans le losange du royaume pendant 0,85 s puis accepte le passage après la vague 3.'
      : (g.lost ? 'Royaumes perdus' : 'Fractures') + ' · atteins la vague ' + (g.index * 4 + 4) + '.';
  }
  const recordTime = time => time.toFixed(2).replace('.', ',') + ' s';
  const gearName = id => LF.inheritance.options().find(item => item.id === id).name;
  const formatScore = run => {
    const s = score(run);
    return s.cleared + '/3 · ' + (s.victory ? recordTime(s.time) + ' · ' + hpText(s.hp) :
      U.formatNumber(s.damage) + ' dégâts au dernier gardien');
  };
  function progress(row, before) {
    if (!row) return 'Non atteint';
    if (!before) return 'Premier passage';
    if (!row.hp || !before.hp) {
      if (row.hp) return 'Première victoire sur les deux essais';
      if (before.hp) return 'Défaite après une victoire';
      const damage = Math.round(row.damage) - Math.round(before.damage);
      return damage ? Math.abs(damage) + ' dégâts de ' + (damage > 0 ? 'plus' : 'moins') : 'Mêmes dégâts';
    }
    const time = Math.round(row.time * 100) - Math.round(before.time * 100);
    const loss = Math.ceil(row.lostHP) - Math.ceil(before.lostHP);
    return (time ? recordTime(Math.abs(time) / 100) + ' de ' + (time > 0 ? 'plus' : 'moins') : 'Même chrono') +
      (loss ? ' · ' + hpText(Math.abs(loss)) + (loss < 0 ? ' économisés' : ' perdus en plus') : ' · mêmes pertes');
  }
  function records(app, selected) {
    const boards = LF.storage.data.progression.relays || [];
    const panel = element('section', 'modal-card relay-records',
      '<header><div><p class="eyebrow">ACADÉMIE · MÉMOIRE DES DUELS</p><h3>Palmarès des relais</h3></div></header>');
    const close = button('Fermer', 'ghost-button records-close', () => app.closeModal());
    panel.querySelector('header').append(close);
    if (!boards.length) {
      panel.append(element('p', '', 'Termine un relais pour inscrire tes temps et tes victoires. Une défaite compte aussi comme essai.'));
      return app.showModal(panel);
    }
    const label = element('label', '', 'Parcours · ' + boards.length);
    const select = element('select', 'records-route');
    boards.forEach((board, index) => {
      select.add(new Option(board.name + ' · ' + gearName(board.gear) + ' · ' + (board.slow ? '70 %' : '100 %') +
        ' · V' + board.vitality + ' P' + board.power + ' · ' +
        board.route.map(id => guardianById(id).name).join(' → '), index));
    });
    select.selectedIndex = Math.max(0, boards.indexOf(selected));
    label.append(select);
    const content = element('div', 'records-content');
    content.setAttribute('aria-live', 'polite');
    panel.append(label, content);
    function render() {
      const board = boards[select.selectedIndex];
      const best = score(board.best);
      const [last, before] = board.history;
      content.replaceChildren(element('p', 'records-meta', U.escapeHtml(board.name) + ' · ' +
        gearName(board.gear) + ' · ' + (board.slow ? '70 %' : '100 %') +
        ' · Vitalité ' + board.vitality + ' · Puissance ' + board.power));
      const banner = element('div', 'records-banner',
        '<div><small>' + (best.victory ? 'Meilleur relais' : 'Meilleure avancée') +
        '</small><strong>' + formatScore(board.best) + '</strong></div>' +
        '<div><small>Victoires / essais</small><strong>' + board.wins + ' / ' + board.attempts + '</strong></div>');
      content.append(banner);
      const rows = element('ol', 'records-duels');
      board.route.forEach((id, i) => {
        const row = last.rows[i], split = board.splits[i];
        const title = guardianById(id).name;
        const card = element('li', '', '<div><h4>' + (i + 1) + ' · ' + title + '</h4>' +
          '<p>Record · ' + (split ? recordTime(split.time) + ' · ' + hpText(split.lostHP) + ' perdus' : 'À conquérir') + '</p>' +
          '<p>Dernier · ' + (row ? (row.hp ? recordTime(row.time) : 'Défaite') +
          ' · ' + hpText(row.lostHP) + ' perdus' : 'Non atteint') + '</p>' +
          '<small>' + (row ? progress(row, before?.rows[i]) : 'Le relais s’est arrêté avant ce duel.') + '</small></div>');
        const portrait = image(190);
        LF.art.guardian(portrait, id, 'fierce');
        card.prepend(portrait);
        rows.append(card);
      });
      content.append(rows);
      const recent = element('ol', 'records-recent');
      for (const [i, run] of board.history.entries()) {
        const date = new Date(run.at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
        const s = score(run);
        recent.append(element('li', '', '<span>N° ' + (board.attempts - i) + ' · ' + date + '</span>' +
          '<strong>' + formatScore(run) + '</strong><span>' + s.hits + (s.hits > 1 ? ' coups' : ' coup') + '</span>'));
      }
      content.append(element('h4', '', 'Essais récents'), recent, element('p', 'records-note',
        'Les écarts par gardien comparent les deux derniers essais. Les trois records individuels peuvent venir de relais différents.'));
      const data = LF.storage.data;
      const hero = [data.activeDraft?.child, data.activeRun?.draft?.child, data.activeExpedition?.child,
        ...data.dynasty, LF.bench.build(0, 3)].find(h => h?.id === board.heroId &&
          findBoard(conditions(h, board.route, board.gear, board.slow)) === board);
      if (hero && board.route.every(id => unlocked().has(id))) {
        content.append(button('Rejouer ce parcours', 'primary-button records-replay', () => {
          if (app.storageChanged) return app.showMenu();
          launchRelay(app, new Relay(hero, board.route, board));
        }));
      } else {
        content.append(element('p', 'records-note', 'Les anciens résultats restent consultables. La copie, les rangs ou les gardiens ont changé.'));
      }
    }
    select.onchange = render;
    render();
    app.showModal(panel);
  }

  function saveReport(app, relay) {
    const summary = element('div', 'records-saved');
    summary.setAttribute('role', 'status');
    function save() {
      const result = app.storageChanged ? null : relay.archive();
      const stale = app.storageChanged || LF.storage.lastError?.code === 'STALE_SAVE';
      if (!result) {
        if (stale) app.storageChanged = true;
        summary.replaceChildren(element('p', '', stale ?
          'Profil modifié dans un autre onglet. Essai non enregistré. Reviens au menu pour synchroniser.' :
          'Essai non enregistré. Vérifie l’espace disponible avant de réessayer.'));
        if (!stale) summary.append(button('Réessayer l’enregistrement', 'secondary-button records-retry', save));
        return;
      }
      const { record, board, replaced } = result;
      const title = board.attempts === 1 ? 'Premier essai' : record ? 'Nouveau record' : 'Record du parcours';
      summary.replaceChildren(element('p', '', title + ' · ' + formatScore(board.best) +
        (replaced ? '<br>Le parcours le plus ancien a quitté le palmarès.' : '')),
        button('Voir le palmarès', 'secondary-button records-open', () => records(app, board)));
    }
    save();
    return summary;
  }
  function open(app, config = {}) {
    const data = LF.storage.data;
    const available = unlocked(data);
    const heroes = [];
    for (const hero of [data.activeDraft?.child || data.activeRun?.draft?.child, data.activeExpedition?.child, ...data.dynasty.slice().reverse()])
      if (hero && !heroes.some(h => h.id === hero.id)) heroes.push(hero);
    if (!heroes.length) heroes.push(LF.bench.build(0, 3));
    const screen = app.mount(element('section', 'journal academy-screen screen-enter',
      '<div class="section-heading"><div><p class="eyebrow">BERCEAU · ' + available.size +
      '/8 RENCONTRES</p><h2>Académie des gardiens</h2></div></div>' +
      '<div class="academy-roster" role="group" aria-label="Choisir un gardien"></div>'),
      'academy', 'ACADÉMIE · ENTRAÎNEMENT LIBRE');
    screen.querySelector('.section-heading').append(
      button('Palmarès des relais', 'secondary-button records-open', () => records(app)),
      button('Retour au menu', 'ghost-button academy-menu', () => app.showMenu()));
    const gallery = screen.querySelector('.academy-roster');
    const panel = element('section', 'academy-panel',
      '<div class="academy-stage"></div><div class="academy-brief" aria-live="polite"></div>' +
      '<div class="academy-controls lost-controls"><label>Copie de combat<select class="academy-heir"></select></label>' +
      '<div class="academy-gear" aria-live="polite"></div><label>Exercice<select class="academy-lesson"></select></label>' +
      '<label class="academy-tempo"><input type="checkbox" class="academy-slow"> Ralenti à 70 %</label>' +
      '<button class="primary-button academy-start">Entrer en piste</button></div>');
    screen.append(panel);
    const stage = panel.querySelector('.academy-stage'), brief = panel.querySelector('.academy-brief');
    const controls = panel.querySelector('.academy-controls'), select = controls.querySelector('.academy-heir');
    const lesson = controls.querySelector('.academy-lesson'), slow = controls.querySelector('.academy-slow');
    for (const hero of heroes) {
      const suffix = hero.id === data.activeDraft?.child?.id ? ' · Mission' :
        hero.id === data.activeExpedition?.child?.id ? ' · Expédition' :
        data.dynasty.length ? '' : ' · Prêt';
      select.add(new Option(hero.name + ' · G' + hero.generation + suffix, hero.id));
    }
    if (heroes.some(h => h.id === config.heroId)) select.value = config.heroId;
    const setup = element('div', 'relay-setup',
      '<label>Deuxième gardien<select class="relay-second"></select></label>' +
      '<label>Troisième gardien<select class="relay-third"></select></label>' +
      '<label>Équipement du relais<select class="relay-gear"></select></label>');
    setup.hidden = true;
    controls.querySelector('.academy-tempo').before(setup);
    const second = setup.querySelector('.relay-second'), third = setup.querySelector('.relay-third');
    const outfit = setup.querySelector('.relay-gear'), start = controls.querySelector('.academy-start');
    for (const gear of LF.inheritance.options()) outfit.add(new Option(gear.name + ' · ' + gear.desc, gear.id));
    const firstHero = heroes[select.selectedIndex];
    outfit.value = config.relay?.hero.gear || firstHero.gear || 'seal';
    const route = () => [selected.id, second.value, third.value];
    const fill = (field, excluded, preferred) => {
      field.replaceChildren();
      for (const g of roster) {
        if (available.has(g.id) && !excluded.includes(g.id)) field.add(new Option(g.name, g.id));
      }
      if ([...field.options].some(o => o.value === preferred)) field.value = preferred;
    };
    function syncRoute() {
      const currentThird = third.value || config.relay?.route[2];
      fill(second, [selected.id], second.value || config.relay?.route[1]);
      fill(third, [selected.id, second.value], currentThird);
    }
    const gear = controls.querySelector('.academy-gear');
    const showGear = () => {
      const hero = heroes[select.selectedIndex];
      const portrait = image(100), text = element('span', '');
      LF.render.drawPortrait(portrait, hero);
      text.textContent = LF.inheritance.summary(lesson.value === 'relay' ? { ...hero, gear: outfit.value } : hero);
      gear.replaceChildren(portrait, text);
      const best = brief.querySelector('.records-goal');
      if (best) {
        const board = findBoard(conditions(hero, route(), outfit.value, slow.checked));
        best.textContent = board ? 'Record · ' + formatScore(board.best) : 'Premier essai dans cette configuration.';
      }
    };
    select.onchange = () => {
      outfit.value = heroes[select.selectedIndex].gear || 'seal';
      showGear();
    };
    outfit.onchange = showGear;
    slow.onchange = showGear;
    for (const [key, name] of Object.entries(lessons)) lesson.add(new Option(name, key));
    lesson.value = config.lesson || 'duel';
    slow.checked = config.slow === true;

    let selected = roster.find(g => config.id === g.id) || roster.find(g => available.has(g.id)) || roster[0];
    const render = () => {
      const g = selected;
      const known = available.has(g.id), hidden = !known && g.secret;
      const scene = (g.lost ? realms : LF.REALMS)[g.index];
      const advanced = lesson.value === 'advanced';
      const relay = lesson.value === 'relay';
      const missing = available.size < 3;
      setup.hidden = !relay || missing;
      start.disabled = relay && missing;
      start.textContent = relay ? 'Lancer le relais' : 'Entrer en piste';
      showGear();
      const [attack, normal, hard] = cues[g.id];
      const floor = image(640);
      floor.height = 360;
      const paint = () => LF.art.floor(floor.getContext('2d'), scene, floor.width, floor.height);
      paint();
      LF.art.poseReady(g.lost ? 'lost' : 'realms', paint);
      stage.replaceChildren(floor);
      const sprite = image(380);
      if (!hidden) {
        if (advanced && known) LF.art.guardian(sprite, g.id, 'fierce');
        else LF.art.emblem(sprite, g.id);
        stage.append(sprite);
      }
      stage.classList.toggle('academy-sealed', !known);
      for (const item of gallery.children) item.setAttribute('aria-pressed', String(item.dataset.guardian === g.id));
      brief.innerHTML = '<p class="eyebrow">' + g.realm + (g.secret ? ' · SECRET' : '') +
        '</p><h3>' + (hidden ? 'Passage scellé' : g.name) + '</h3>';
      controls.hidden = !known;
      if (!known) {
        brief.innerHTML += '<p><strong>Rencontre requise</strong></p><p>' + directions(g) +
          '</p><p>Le duel s’ouvre dès la première rencontre enregistrée, même en cas de défaite.</p>';
        return;
      }
      if (relay && missing) {
        brief.innerHTML += '<p><strong>Trois rencontres requises</strong></p><p>Tu as débloqué ' + available.size +
          ' gardien' + (available.size === 1 ? '' : 's') + '. Sélectionne une silhouette scellée pour trouver le prochain.</p>';
        return;
      }
      const mode = relay ? 'Choisis le premier gardien dans la galerie. Tes PV restants et ton équipement passent au duel suivant. Les pouvoirs sont rechargés.' :
        lesson.value === 'duel' ? 'Bats le gardien. Ses propres invocations restent actives.' :
        'Survis à cinq salves et à leurs derniers tirs. Le gardien est invulnérable.';
      brief.innerHTML += '<p><strong>' + attack + (advanced && g.lost ? ' · Phase II' : '') +
        '</strong></p><p>' + (advanced ? hard : normal) + '</p><p>' + mode + '</p>';
      if (g.lost) brief.innerHTML += '<p class="academy-tip">Évite la zone rouge pour ouvrir une brèche de 1,25 s.</p>';
      if (relay) {
        const lineup = element('ol', 'relay-lineup');
        for (const id of route()) {
          const item = element('li', '', '<span>' + guardianById(id).name + '</span>');
          const portrait = image(108);
          LF.art.emblem(portrait, id);
          item.prepend(portrait);
          lineup.append(item);
        }
        brief.append(lineup, element('p', 'records-goal'));
        showGear();
      }
    };
    for (const g of roster) {
      const known = available.has(g.id);
      const label = !known && g.secret ? 'Passage secret' : g.name;
      const choice = button('', 'academy-choice', () => {
        selected = g;
        if (known) syncRoute();
        render();
        if (window.matchMedia('(max-width:760px)').matches) panel.scrollIntoView({ block: 'nearest' });
      });
      choice.dataset.guardian = g.id;
      choice.setAttribute('aria-label', label + ' · ' + g.realm + (known ? ' · Ouvert' : ' · Scellé'));
      const badge = image(112);
      if (known || !g.secret) LF.art.emblem(badge, g.id);
      choice.classList.toggle('academy-sealed', !known);
      choice.append(badge, element('span', '', '<small>' + (known ? 'OUVERT' : 'SCELLÉ') +
        '</small><strong>' + label + '</strong>'));
      gallery.append(choice);
    }
    syncRoute();
    lesson.onchange = render;
    second.onchange = () => {
      fill(third, [selected.id, second.value], third.value);
      render();
    };
    third.onchange = render;
    render();
    start.onclick = () => {
      const hero = heroes.find(h => h.id === select.value);
      if (!hero || !available.has(selected.id) || start.disabled) return;
      if (app.storageChanged) return app.showMenu();
      if (lesson.value === 'relay') {
        const relay = new Relay(hero, route(), { gear: outfit.value, slow: slow.checked });
        return launchRelay(app, relay);
      }
      launch(app, hero, { id: selected.id, lesson: lesson.value, slow: slow.checked, heroId: hero.id });
    };
    screen.append(element('p', 'academy-caption',
      'Le palmarès garde les six derniers essais et les records des 336 parcours les plus récents. Les entraînements ne donnent aucune Essence. Tes reprises restent intactes.'));
  }

  function launchRelay(app, relay) {
    launch(app, relay.hero, {
      lesson: 'relay', id: relay.route[0], heroId: relay.hero.id, slow: relay.slow, relay
    });
  }

  function relayReport(app, game) {
    const relay = game.relay, current = relay.report();
    const previous = relay.previous, next = guardianById(relay.next);
    const heading = next ? 'Duel ' + (current.cleared + 1) + ' · ' + next.name :
      current.victory ? 'Relais remporté' : 'Relais interrompu';
    const screen = app.mount(element('section', 'journal relay-report screen-enter',
      '<p class="eyebrow">ACADÉMIE · RELAIS ' + current.cleared + '/3 · ' + (relay.slow ? '70 %' : '100 %') +
      '</p><h2>' + heading + '</h2><p>' + U.escapeHtml(relay.hero.name) + ' · ' +
      U.escapeHtml(LF.inheritance.summary(relay.hero)) + '</p>'),
      'relay-report', 'ACADÉMIE · RELAIS DE GARDIENS');
    const flow = element('div', 'relay-flow');
    for (const [i, id] of relay.route.entries()) {
      const row = current.rows[i], g = guardianById(id);
      const status = row ? row.victory ? 'Vaincu' : 'Défaite' : id === relay.next ? 'À suivre' : 'En attente';
      const card = element('article', 'relay-stage', '<div><p class="eyebrow">0' + (i + 1) + ' · ' + status +
        '</p><h3>' + g.name + '</h3><p>' + (row ? hpText(row.startHP) + ' → ' + hpText(row.hp) +
        ' · ' + seconds(row.time) : cues[id][0]) + '</p></div>');
      const portrait = image(240);
      if (row) LF.art.guardian(portrait, id, row.victory ? 'wound' : 'fierce');
      else LF.art.emblem(portrait, id);
      if (id === relay.next) card.classList.add('relay-active');
      card.prepend(portrait);
      flow.append(card);
    }
    const actions = exits(app, game);
    screen.append(flow);
    if (next) {
      const go = button('Affronter ' + next.name, 'primary-button relay-next', () => launchRelay(app, relay));
      actions.prepend(go);
      screen.append(element('p', 'academy-tip', 'Prochain duel avec ' + hpText(current.hp) +
        ' et tous les pouvoirs disponibles. ' + cues[next.id][1]));
    } else {
      screen.append(element('p', 'academy-rank', rank(current) + ' · ' + current.hits +
        (current.hits > 1 ? ' coups reçus' : ' coup reçu') + ' · ' + seconds(current.time) + ' · ' + hpText(current.hp)));
      const change = order => {
        if (app.storageChanged) return app.showMenu();
        launchRelay(app, relay.replay(order));
      };
      const replay = actions.querySelector('.academy-retry');
      replay.after(
        button('Inverser le parcours', 'secondary-button relay-reverse', () => change('reverse')),
        button('Décaler le départ', 'secondary-button relay-rotate', () => change('rotate'))
      );
      if (!current.victory) screen.append(element('p', 'academy-tip', cues[game.guardian.id][1]));
      screen.append(saveReport(app, relay));
      if (previous) screen.append(comparison(previous, current));
      screen.append(element('p', 'academy-caption',
        'Rejoue ces trois duels pour comparer les deux derniers parcours avec le même équipement. Décaler place le premier gardien en dernier.'));
    }
    screen.append(actions);
    actions.querySelector('button').focus({ preventScroll: true });
  }

  function comparison(previous, current) {
    const panel = element('section', 'relay-comparison', '<h3>Comparaison à équipement constant</h3>');
    const table = element('table', '', '<caption>PV restants et temps de jeu par adversaire</caption>' +
      '<thead><tr><th scope="col">Gardien</th><th scope="col">Précédent</th><th scope="col">Actuel</th></tr></thead>');
    const body = document.createElement('tbody');
    for (const id of current.route) {
      const tr = element('tr', '', '<th scope="row">' + guardianById(id).name + '</th>');
      for (const run of [previous, current]) {
        const i = run.route.indexOf(id);
        const row = run.rows[i];
        tr.append(element('td', '', row ? 'N° ' + (i + 1) + ' · ' + hpText(row.hp) + '<br>' +
          seconds(row.time) + (row.victory ? '' : ' · Défaite') : 'Non atteint'));
      }
      body.append(tr);
    }
    for (const [name, value] of [
      ['Victoires', run => run.cleared + '/3'],
      ['Coups reçus', run => run.hits],
      ['PV perdus', run => hpText(run.lostHP)],
      ['Temps total', run => seconds(run.time)]
    ]) body.append(element('tr', '', '<th scope="row">' + name + '</th><td>' + value(previous) + '</td><td>' + value(current) + '</td>'));
    table.append(body);
    panel.append(table);
    const progress = current.cleared - previous.cleared;
    if (progress === 0 && current.victory) {
      const delta = current.time - previous.time;
      const diff = Math.ceil(current.hp) - Math.ceil(previous.hp);
      panel.append(element('p', 'academy-tip', 'À l’arrivée · ' +
        (Math.abs(delta) < .05 ? 'même temps au dixième' : seconds(Math.abs(delta)) + (delta < 0 ? ' de moins' : ' de plus')) +
        ' · ' + (diff ? hpText(Math.abs(diff)) + (diff < 0 ? ' de moins' : ' de plus') : 'mêmes PV affichés') + '.'));
    } else {
      panel.append(element('p', 'academy-tip', 'La durée comprend le dernier combat tenté. Compare d’abord le nombre de gardiens vaincus.'));
    }
    return panel;
  }

  function launch(app, hero, config) {
    if (app.storageChanged || !unlocked().has(config.id)) return app.showMenu();
    const node = app.mount(app.template('gameTemplate'), 'game', 'ACADÉMIE · ' + lessons[config.lesson].toUpperCase());
    node.classList.add('academy-match');
    app.resultHandled = false;
    const callbacks = {
      onPause: instance => pause(app, instance),
      onEnd: result => {
        if (app.activeGame !== game || app.resultHandled) return;
        app.resultHandled = true;
        if (game.relay) relayReport(app, game);
        else summary(app, game, result);
      }
    };
    const canvas = node.querySelector('#gameCanvas');
    const game = config.relay ? config.relay.match(canvas, node, callbacks) : create(canvas, hero, node, config, callbacks);
    game.config = config;
    app.activeGame = game;
    game.start();
  }

  function exits(app, game) {
    const actions = element('div', 'modal-actions academy-actions');
    actions.append(
      button(game.relay ? 'Rejouer les trois duels' : 'Recommencer', 'secondary-button academy-retry', () => {
        if (app.storageChanged) return app.showMenu();
        if (game.relay) return launchRelay(app, game.relay.replay());
        launch(app, game.child, game.config);
      }),
      button('Changer d’exercice', 'ghost-button academy-back', () => open(app, game.config)),
      button('Retour au menu', 'ghost-button academy-menu', () => app.showMenu())
    );
    return actions;
  }

  function pause(app, game) {
    if (game.ended || app.activeGame !== game) return;
    game.setPaused(true, 'manual');
    const resume = () => { app.closeModal(); game.setPaused(false); };
    const cue = cues[game.guardian.id];
    const input = game.coarsePointer ? 'Stick pour bouger, ● pour tirer. A et B pour les pouvoirs, F pour la fusion, ↯ pour esquiver.'
      : 'Flèches ou ZQSD pour bouger, J ou clic pour tirer. 1 et 2 pour les pouvoirs, R pour la fusion, Espace pour esquiver.';
    const dialog = element('div', 'modal-card academy-dialog',
      '<p class="eyebrow">ACADÉMIE · ' + (game.relay ? 'Relais ' + (game.relay.rows.length + 1) + '/3' : lessons[game.lesson]) + (game.slow ? ' · 70 %' : '') +
      '</p><h3>' + game.guardian.name + '</h3><p><strong>' + cue[0] + '</strong> · ' +
      cue[game.lesson === 'advanced' || (game.guardian.lost && game.target.hp < game.target.maxHp / 2) ? 2 : 1] +
      '</p><p>' + input + '</p><p>Tu peux arrêter cet exercice sans perdre ta progression de campagne.</p>');
    const go = button('Reprendre', 'primary-button academy-resume', resume);
    go.setAttribute('autofocus', '');
    dialog.append(go, exits(app, game));
    app.showModal(dialog, { onEscape: resume });
  }

  function summary(app, game, result) {
    const { guardian: g, drill, config } = game;
    const title = result.victory ? drill ? 'Cinq salves franchies' : 'Gardien vaincu' : 'Tentative interrompue';
    const stats = [
      ['Temps de jeu', result.time.toFixed(1).replace('.', ',') + ' s'],
      ['Salves', result.salvos], ['Esquives lancées', result.dashes], ['Coups reçus', result.hits],
      ['PV perdus', U.formatNumber(result.lostHP)],
      g.lost ? ['Brèches', result.openings] : drill ? ['Pouvoirs lancés', game.abilityUses.a + game.abilityUses.b + game.abilityUses.fusion] :
        ['Dégâts au gardien', U.formatNumber(result.damage)]
    ];
    const previous = config.previous;
    const tip = !result.victory ? cues[g.id][game.lesson === 'advanced' ? 2 : 1] :
      result.hits === 0 ? 'Aucun coup reçu. Essaie maintenant un autre exercice.' :
      g.lost && result.openings === 0 ? 'Sors entièrement du danger ou esquive au moment de la frappe pour percer son armure.' :
      result.dashes === 0 ? 'Utilise une esquive pour traverser les tirs sans perdre de PV.' : 'Tente la même épreuve en encaissant moins de coups.';
    const screen = app.mount(element('section', 'journal academy-report screen-enter',
      '<div class="academy-report-copy"><p class="eyebrow">ACADÉMIE · ' + lessons[game.lesson] +
      (game.slow ? ' · 70 %' : '') + '</p><h2>' + title + '</h2><p>' + U.escapeHtml(game.child.name) +
      ' · ' + g.name + '</p><p class="academy-rank">' + rank(result) + '</p><div class="academy-stats">' + stats.map(([label, value]) =>
      '<div><small>' + label + '</small><strong>' + value + '</strong></div>').join('') + '</div>' +
      '<p class="academy-tip">' + tip + '</p><p>Entraînement libre · aucune récompense.</p></div>'),
      'academy-report', 'BILAN DE L’ACADÉMIE');
    const portrait = image(420);
    LF.art.guardian(portrait, g.id, result.victory ? 'wound' : 'fierce');
    const copy = screen.querySelector('.academy-report-copy');
    if (previous) {
      copy.querySelector('.academy-stats').after(element('p', '', 'Essai précédent · ' +
        (previous.victory ? 'réussi' : 'interrompu') + ' · ' + previous.hits + (previous.hits > 1 ? ' coups reçus · ' : ' coup reçu · ') +
        U.formatNumber(previous.lostHP) + ' PV perdus · ' + previous.time.toFixed(1).replace('.', ',') + ' s'));
    }
    config.previous = result;
    screen.prepend(portrait);
    copy.append(exits(app, game));
  }

  LF.academy = { roster, record, unlocked, rank, create, Relay, attach, open, pause };
})();
