(function () {
  'use strict';
  const LF = window.LF, U = LF.utils;
  const { realms, bosses } = LF.expansion;
  const lessons = {
    duel: 'Duel libre',
    salvos: 'Esquive · cinq salves',
    advanced: 'Esquive avancée · cinq salves'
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
      const text = cue + ' · ' + (this.drill ? this.salvos + '/5' : U.formatTime(this.time));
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
    if (!guardian || !unlocked().has(guardian.id) || !Object.hasOwn(lessons, config.lesson))
      throw Error('Gardien ou exercice indisponible.');
    const Game = guardian.lost ? Lost : Classic;
    return new Game(canvas, hero, hud, guardian, config.lesson, config.slow === true, callbacks);
  }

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
    screen.querySelector('.section-heading').append(button('Retour au menu', 'ghost-button academy-menu', () => app.showMenu()));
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
    const gear = controls.querySelector('.academy-gear');
    select.onchange = () => {
      const hero = heroes[select.selectedIndex];
      const portrait = image(100), text = element('span', '');
      LF.render.drawPortrait(portrait, hero);
      text.textContent = LF.inheritance.summary(hero);
      gear.replaceChildren(portrait, text);
    };
    select.onchange();
    for (const [key, name] of Object.entries(lessons)) lesson.add(new Option(name, key));
    lesson.value = config.lesson || 'duel';
    slow.checked = config.slow === true;

    let selected = roster.find(g => config.id === g.id) || roster.find(g => available.has(g.id)) || roster[0];
    const render = () => {
      const g = selected;
      const known = available.has(g.id), hidden = !known && g.secret;
      const scene = (g.lost ? realms : LF.REALMS)[g.index];
      const advanced = lesson.value === 'advanced';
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
      const mode = lesson.value === 'duel' ? 'Bats le gardien. Ses propres invocations restent actives.' :
        'Survis à cinq salves et à leurs derniers tirs. Le gardien est invulnérable.';
      brief.innerHTML += '<p><strong>' + attack + (advanced && g.lost ? ' · Phase II' : '') +
        '</strong></p><p>' + (advanced ? hard : normal) + '</p><p>' + mode + '</p>';
      if (g.lost) brief.innerHTML += '<p class="academy-tip">Évite la zone rouge pour ouvrir une brèche de 1,25 s.</p>';
    };
    for (const g of roster) {
      const known = available.has(g.id);
      const label = !known && g.secret ? 'Passage secret' : g.name;
      const choice = button('', 'academy-choice', () => {
        selected = g;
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
    lesson.onchange = render;
    render();
    controls.querySelector('.academy-start').onclick = () => {
      const hero = heroes.find(h => h.id === select.value);
      if (hero && available.has(selected.id))
        launch(app, hero, { id: selected.id, lesson: lesson.value, slow: slow.checked, heroId: hero.id });
    };
    screen.append(element('p', 'academy-caption',
      'Entraînement sans Essence ni archivage. Les points de reprise restent intacts. Chaque essai commence au niveau 1, avec les rangs du Berceau.'));
  }

  function launch(app, hero, config) {
    if (app.storageChanged || !unlocked().has(config.id)) return app.showMenu();
    const node = app.mount(app.template('gameTemplate'), 'game', 'ACADÉMIE · ' + lessons[config.lesson].toUpperCase());
    node.classList.add('academy-match');
    app.resultHandled = false;
    const game = create(node.querySelector('#gameCanvas'), hero, node, config, {
      onPause: instance => pause(app, instance),
      onEnd: result => {
        if (app.activeGame !== game || app.resultHandled) return;
        app.resultHandled = true;
        summary(app, game, result);
      }
    });
    game.config = config;
    app.activeGame = game;
    game.start();
  }

  function exits(app, game) {
    const actions = element('div', 'modal-actions academy-actions');
    actions.append(
      button('Recommencer', 'secondary-button academy-retry', () => launch(app, game.child, game.config)),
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
      '<p class="eyebrow">ACADÉMIE · ' + lessons[game.lesson] + (game.slow ? ' · 70 %' : '') +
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

  LF.academy = { roster, record, unlocked, rank, create, attach, open, pause };
})();
