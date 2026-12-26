(function () {
  const LF = window.LF = window.LF || {};
  const V = LF.validation;
  if (!V) throw new Error('LF.validation doit être chargé avant src/storage.js.');

  const KEY = 'son-of-a-legacy-forge-save-v1';
  const MAX_SAFE_REVISION = Number.MAX_SAFE_INTEGER - 1;
  const now = () => new Date().toISOString();
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const makeRunId = () => LF.utils?.randomId?.('run') || `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  function defaultRaw() {
    const timestamp = now();
    return {
      version: LF.VERSION || '1.0.0',
      schemaVersion: V.LIMITS.schemaVersion,
      createdAt: timestamp,
      updatedAt: timestamp,
      revision: 0,
      essence: 0,
      dynasty: [],
      activeDraft: null,
      activeRun: null,
      activeExpedition: null,
      settings: {
        sound: true, musicVolume: 50, voiceVolume: 80, fxVolume: 75, subtitles: true,
        reducedMotion: false, highContrast: false, quality: 'auto'
      },
      statistics: {
        runs: 0, victories: 0, defeats: 0, totalKills: 0, bestScore: 0,
        highestGeneration: 0, mutationsFound: [], bossesDefeated: []
      },
      progression: {
        legacy: {}, totalEssenceSpent: 0, tutorialSeen: false, onboardingComplete: false,
        tutorialStep: 0, unlockedOrigins: [], unlockedFeatures: []
      },
      quarantine: []
    };
  }

  function makeDefault() {
    return V.sanitizeSave(defaultRaw(), { source: 'default' }).data;
  }

  function normalizeError(error, fallback = 'Erreur de sauvegarde inconnue.') {
    if (error instanceof Error) return error;
    return new Error(typeof error === 'string' ? error : fallback);
  }

  function sanitizeResult(result, runId = null) {
    const candidate = { ...result };
    if (typeof candidate.accuracy === 'number' && Number.isFinite(candidate.accuracy)) {
      candidate.accuracy = Math.max(0, Math.min(100, candidate.accuracy));
    }
    candidate.recordedAt = candidate.recordedAt || now();
    candidate.runId = candidate.runId || runId || makeRunId();
    return V.sanitizeRunResult(candidate);
  }

  function historyKey(result) {
    return result.runId || [result.recordedAt, result.victory, result.score, result.kills, result.time].join('|');
  }

  function mergeHistories(...histories) {
    const seen = new Set();
    const merged = [];
    for (const history of histories) {
      for (const result of history || []) {
        const key = historyKey(result);
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(result);
      }
    }
    return merged.slice(-V.LIMITS.maxRunHistory);
  }

  function mergeHeirs(existing, incoming, runResult = null) {
    const previous = existing || null;
    if (previous && ['a', 'b'].some(slot => previous.parents[slot].id !== incoming.parents[slot].id)) {
      throw new V.ValidationError('cette identité appartient déjà à une autre filiation', 'heir.parents');
    }
    let history = mergeHistories(previous?.runHistory, incoming.runHistory);
    let resultAdded = false;
    if (runResult && !history.some(entry => historyKey(entry) === historyKey(runResult))) {
      history = mergeHistories(history, [runResult]);
      resultAdded = true;
    }
    const merged = {
      ...(previous || {}),
      ...incoming,
      ...V.sanitizeTraces(previous, incoming, resultAdded ? runResult : null),
      parents: {
        a: { ...incoming.parents.a, ...V.sanitizeTraces(previous?.parents.a, incoming.parents.a) },
        b: { ...incoming.parents.b, ...V.sanitizeTraces(previous?.parents.b, incoming.parents.b) }
      },
      createdAt: previous?.createdAt || incoming.createdAt || now(),
      updatedAt: now(),
      runHistory: history,
      bestScore: Math.max(previous?.bestScore || 0, incoming.bestScore || 0, runResult?.score || 0),
      victories: Math.max(previous?.victories || 0, incoming.victories || 0) + (resultAdded && runResult?.victory ? 1 : 0),
      defeats: Math.max(previous?.defeats || 0, incoming.defeats || 0) + (resultAdded && runResult && !runResult.victory ? 1 : 0),
      legend: Boolean(previous?.legend || incoming.legend || (resultAdded && runResult?.victory))
    };
    // Une réimportation ne peut effacer les témoignages déjà reçus par code.
    const vows = [...new Set([...(previous?.vows || []), ...(incoming.vows || [])])];
    if (vows.length) merged.vows = vows;
    for (const slot of ['a','b']) {
      const source = previous?.parents[slot];
      if (source?.echoes) merged.parents[slot].echoes = source.echoes;
    }
    const heir = V.sanitizeHeir(merged);
    // Le code de naissance ne contient pas encore le palmarès de la mission.
    heir.code = LF.fusion.encodeChild(heir);
    return { heir, resultAdded };
  }

  function recordHeirProgress(data, heir) {
    data.statistics.highestGeneration = Math.max(data.statistics.highestGeneration || 0, heir.generation || 1);
    if (heir.mutation?.id && !data.statistics.mutationsFound.includes(heir.mutation.id)) {
      data.statistics.mutationsFound.push(heir.mutation.id);
    }
  }

  function recordGlobalRun(data, result) {
    const stats = data.statistics;
    stats.runs = Math.min(1e9, stats.runs + 1);
    stats.victories = Math.min(1e9, stats.victories + (result.victory ? 1 : 0));
    stats.defeats = Math.min(1e9, stats.defeats + (result.victory ? 0 : 1));
    stats.totalKills = Math.min(1e12, stats.totalKills + result.kills);
    stats.bestScore = Math.max(stats.bestScore || 0, result.score);
    for (const boss of result.bosses) {
      if (!stats.bossesDefeated.includes(boss) && stats.bossesDefeated.length < 100) stats.bossesDefeated.push(boss);
    }
    data.essence = Math.min(1e12, data.essence + result.essence);
  }

  function appendHeir(data, heir) {
    const index = data.dynasty.findIndex(entry => entry.id === heir.id);
    if (index >= 0) data.dynasty[index] = heir;
    else {
      if (data.dynasty.length >= V.LIMITS.maxDynasty) {
        throw Object.assign(new Error(Storage.fullMessage), { code: 'DYNASTY_FULL' });
      }
      data.dynasty.push(heir);
    }
    recordHeirProgress(data, heir);
  }

  const Storage = LF.storage = {
    key: KEY,
    fullMessage: `Dynastie pleine (${V.LIMITS.maxDynasty}). Exporte une copie depuis l’arbre puis retire un héritier avant d’en ajouter un autre.`,
    canArchive(id) {
      return this.data.dynasty.length < V.LIMITS.maxDynasty || this.data.dynasty.some(entry => entry.id === id);
    },
    data: makeDefault(),
    lastError: null,
    lastLoadError: null,
    lastWarnings: [],
    _lastPersisted: null,
    _raw: undefined,
    get readOnly() { return Boolean(this.lastLoadError); },

    _setError(error, warning = 'Impossible d’enregistrer la sauvegarde.') {
      this.lastError = normalizeError(error);
      console.warn(warning, this.lastError);
      return false;
    },

    _commit(candidate, options = {}) {
      const rollback = clone(this._lastPersisted || this.data || makeDefault());
      try {
        const replace = options.source === 'reset' || options.source === 'import';
        if (this._raw === undefined) throw this.lastLoadError || new Error('Charge la sauvegarde avant de la modifier.');
        if (this.readOnly && (!replace || this.lastLoadError.code === 'STALE_SAVE')) throw this.lastLoadError;
        const validation = V.sanitizeSave(candidate, { source: options.source || 'save', requireDynasty: true });
        // Seuls le chargement et l'import peuvent réparer des entrées en quarantaine.
        if (validation.issues.length) throw new Error(validation.issues[0].reason);
        const next = validation.data;
        const priorRevision = Math.max(
          Number.isSafeInteger(rollback?.revision) ? rollback.revision : 0,
          Number.isSafeInteger(next.revision) ? next.revision : 0
        );
        next.version = LF.VERSION || next.version;
        next.updatedAt = now();
        next.revision = Math.min(MAX_SAFE_REVISION, priorRevision + 1);
        const serialized = JSON.stringify(next);
        V.assertTextSize(serialized, V.LIMITS.maxSaveBytes, 'save');
        // Une autre fenêtre peut avoir importé ou remplacé la même révision.
        if (localStorage.getItem(KEY) !== this._raw) {
          this.lastLoadError = new Error('Une autre fenêtre a modifié la sauvegarde. Recharge la page avant de continuer.');
          this.lastLoadError.code = 'STALE_SAVE';
          throw this.lastLoadError;
        }
        localStorage.setItem(KEY, serialized);
        this._raw = serialized;
        this.data = next;
        this._lastPersisted = clone(next);
        this.lastLoadError = null;
        this.lastError = null;
        this.lastWarnings = validation.issues;
        return true;
      } catch (error) {
        this.data = rollback;
        return this._setError(error);
      }
    },

    _transaction(mutator, source = 'transaction') {
      const candidate = clone(this.data);
      let result;
      try { result = mutator(candidate); }
      catch (error) { return { ok: this._setError(error, 'Mutation de sauvegarde refusée.'), result: null }; }
      if (!this._commit(candidate, { source })) return { ok: false, result: null };
      return { ok: true, result };
    },

    load() {
      this.lastError = null;
      this.lastLoadError = null;
      this.lastWarnings = [];
      this._raw = undefined;
      let raw;
      try { raw = this._raw = localStorage.getItem(KEY); }
      catch (error) {
        this.data = makeDefault();
        this._lastPersisted = clone(this.data);
        this.lastLoadError = normalizeError(error);
        this._setError(error, 'Stockage local indisponible.');
        return this.data;
      }

      if (raw === null) {
        this.data = makeDefault();
        this._lastPersisted = clone(this.data);
        this._commit(this.data, { source: 'initial' });
        return this.data;
      }

      try {
        V.assertTextSize(raw, V.LIMITS.maxImportBytes, 'save');
        const parsed = JSON.parse(raw);
        const validation = V.sanitizeSave(parsed, { source: 'load', requireDynasty: true });
        const clean = validation.data;
        clean.version = LF.VERSION || clean.version;
        this.data = clean;
        this._lastPersisted = clone(clean);
        this.lastWarnings = validation.issues;
        // Les éléments valides restent consultables. Un simple réglage écrit
        // depuis le menu ne doit jamais écraser une branche à récupérer.
        const critical = validation.issues.find(({ path }) =>
          /^(?:dynasty|activeDraft|activeRun|activeExpedition|progression|save\.essence)(?:$|\.|\[)/.test(path));
        if (critical) {
          this.lastLoadError = Object.assign(new Error('Sauvegarde partiellement lisible. Exporte le fichier original avant de confirmer sa réparation.'), {
            code: 'PARTIAL_SAVE', path: critical.path
          });
          this._setError(this.lastLoadError, 'Archive originale conservée en lecture seule.');
          return this.data;
        }
        if (!validation.issues.length && raw !== JSON.stringify(clean)) {
          this._commit(clean, { source: 'migration' });
        }
      } catch (error) {
        this.lastLoadError = normalizeError(error);
        this.data = makeDefault();
        this._lastPersisted = clone(this.data);
        this._setError(this.lastLoadError, 'Sauvegarde illisible ou incompatible conservée en lecture seule.');
      }
      return this.data;
    },

    save() {
      return this._commit(this.data, { source: 'save' });
    },

    reset() {
      return this._commit(makeDefault(), { source: 'reset' });
    },

    setDraft(draft, { replaceRun = false } = {}) {
      if (draft == null) return replaceRun ? this.clearRunAndDraft() : this.clearDraft();
      let sanitized;
      try { sanitized = V.sanitizeDraft(draft); sanitized.updatedAt = now(); }
      catch (error) { return this._setError(error, 'Draft invalide refusé.'); }
      return this._transaction(data => {
        if (replaceRun) {
          LF.academy?.record(data,data.activeRun);
          data.activeRun = null;
        }
        if (data.activeRun && data.activeRun.childId !== sanitized.child?.id) {
          throw new V.ValidationError('une autre mission est en cours', 'activeDraft.child');
        }
        data.activeDraft = sanitized;
      }, 'setDraft').ok;
    },

    clearDraft() {
      return this._transaction(data => { data.activeDraft = null; }, 'clearDraft').ok;
    },

    setActiveRun(activeRun) {
      if (activeRun == null) return this.clearActiveRun();
      let sanitized;
      try {
        const candidate = { ...activeRun };
        const previous = this.data.activeRun;
        if (this.data.activeDraft && this.data.activeDraft.child?.id !== candidate.childId) {
          throw new V.ValidationError('le brouillon ne correspond pas à la mission', 'activeRun.childId');
        }
        if (previous && previous.childId === candidate.childId) {
          candidate.id = candidate.id || previous.id;
          candidate.startedAt = candidate.startedAt || previous.startedAt;
        }
        candidate.id = candidate.id || makeRunId();
        candidate.updatedAt = now();
        sanitized = V.sanitizeActiveRun(candidate);
      }
      catch (error) { return this._setError(error, 'Checkpoint de mission invalide refusé.'); }
      return this._transaction(data => {
        LF.academy?.record(data,sanitized);
        data.activeRun = sanitized;
      }, 'setActiveRun').ok;
    },

    clearActiveRun() {
      return this._transaction(data => {
        LF.academy?.record(data,data.activeRun);
        data.activeRun = null;
      }, 'clearActiveRun').ok;
    },

    clearRunAndDraft() {
      return this._transaction(data => {
        LF.academy?.record(data,data.activeRun);
        data.activeRun = null;
        data.activeDraft = null;
      }, 'clearRunAndDraft').ok;
    },

    addOrUpdateHeir(child, runResult = null) {
      let incoming;
      let result = null;
      try {
        incoming = V.sanitizeHeir(child);
        if (runResult) result = sanitizeResult(runResult);
      } catch (error) {
        this._setError(error, 'Héritier ou résultat invalide refusé.');
        return null;
      }
      const transaction = this._transaction(data => {
        const existing = data.dynasty.find(entry => entry.id === incoming.id) || null;
        const merged = mergeHeirs(existing, incoming, result);
        appendHeir(data, merged.heir);
        return merged.heir;
      }, 'addOrUpdateHeir');
      return transaction.ok ? transaction.result : null;
    },

    removeHeir(id) {
      if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(id)) return this._setError(new V.ValidationError('identifiant invalide', 'id'));
      return this._transaction(data => {
        data.dynasty = data.dynasty.filter(entry => entry.id !== id);
        data.progression.vows = data.progression.vows.filter(entry => entry.legendId !== id);
      }, 'removeHeir').ok;
    },

    registerRun(runResult) {
      let result;
      try { result = sanitizeResult(runResult); }
      catch (error) { return this._setError(error, 'Résultat de mission invalide refusé.'); }
      return this._transaction(data => { recordGlobalRun(data, result); }, 'registerRun').ok;
    },

    completeRun(child, runResult) {
      let incoming;
      let result;
      try {
        incoming = V.sanitizeHeir(child);
        if (this.data.activeRun && this.data.activeRun.childId !== incoming.id) {
          throw new V.ValidationError('le checkpoint actif appartient à un autre héritier', 'activeRun.childId');
        }
        result = sanitizeResult(runResult, this.data.activeRun?.id || null);
      } catch (error) {
        this._setError(error, 'Mission terminée avec des données invalides.');
        return null;
      }
      const transaction = this._transaction(data => {
        const existing = data.dynasty.find(entry => entry.id === incoming.id) || null;
        const merged = mergeHeirs(existing, incoming, result);
        appendHeir(data, merged.heir);
        if (merged.resultAdded) recordGlobalRun(data, result);
        data.activeDraft = null;
        data.activeRun = null;
        return merged.heir;
      }, 'completeRun');
      return transaction.ok ? transaction.result : null;
    },

    setExpedition(state) {
      return this._transaction(data => {
        const previous = data.activeExpedition;
        if (previous && (previous.id !== state?.id || previous.childId !== state?.childId)) {
          throw new V.ValidationError('une autre expédition est en cours', 'activeExpedition.id');
        }
        const legend = previous?.child || data.dynasty.find(hero => hero.id === state?.childId && hero.legend);
        if (!legend) throw new V.ValidationError('légende introuvable', 'activeExpedition.childId');
        const point = V.sanitizeExpedition({
          ...state, child: legend, startedAt: previous?.startedAt || now(), updatedAt: now()
        });
        if (!previous && (point.realmIndex || point.wave)) {
          throw new V.ValidationError('entrée du premier royaume requise', 'activeExpedition.wave');
        }
        const record = data.progression.expansion;
        const cleared = point.realmIndex * 4 + Math.max(0, point.wave - (point.stage === 'wave' ? 1 : 0));
        record.best = Math.max(record.best, cleared);
        for (const id of point.relics) if (!record.secrets.includes(id)) record.secrets.push(id);
        LF.academy?.record(data,point,true);
        data.activeExpedition = point;
      }, 'setExpedition').ok;
    },

    // Bilan et récompense sont écrits ensemble. Une seconde validation du même
    // écran ne peut créditer l’Essence ni fermer la tentative suivante.
    finishExpedition(id, ending = null) {
      return this._transaction(data => {
        const point = data.activeExpedition;
        if (!point || id !== point.id) throw new V.ValidationError('expédition introuvable', 'activeExpedition.id');
        if (ending !== null && (!V.isEnding(ending) || point.stage !== 'ending' ||
            (ending === 'concord' && point.relics.length !== 2))) {
          throw new V.ValidationError('dénouement indisponible', 'activeExpedition.ending');
        }
        const record = data.progression.expansion;
        if (ending === null) {
          record.losses = Math.min(1e9, record.losses + 1);
        } else {
          record.wins = Math.min(1e9, record.wins + 1);
          // La copie de combat peut survivre au retrait de la branche.
          // Récompenser sa victoire sans recréer un parent disparu.
          const owner = data.dynasty.find(hero => hero.id === point.childId && hero.legend);
          if (owner && ['a','b'].every(slot => owner.parents[slot].id === point.child.parents[slot].id)) {
            const vows = data.progression.vows;
            let row = vows.find(item => item.legendId === owner.id);
            if (!row) {
              row = { legendId: owner.id, endings: [] };
              vows.push(row);
            }
            row.endings = [ending, ...row.endings.filter(key => key !== ending)];
          }
          if (!record.endings.includes(ending)) {
            record.endings.push(ending);
            data.essence = Math.min(1e12, data.essence + 120);
          }
        }
        LF.academy?.record(data,point,true);
        data.activeExpedition = null;
      }, 'finishExpedition').ok;
    },

    recordReverse(legendId, cleared, gift = '') {
      if (!this.data.dynasty.some(heir => heir.id === legendId && heir.legend)) {
        return this._setError(new V.ValidationError('légende introuvable', 'reverse.legendId'));
      }
      if (!Number.isInteger(cleared) || cleared < 0 || cleared > 3) {
        return this._setError(new V.ValidationError('nombre de rencontres invalide', 'reverse.cleared'));
      }
      if (cleared === 3 && !V.isGift(gift)) {
        return this._setError(new V.ValidationError('geste transmis inconnu', 'reverse.gift'));
      }
      return this._transaction(data => {
        const record = data.progression.reverse;
        if (cleared > record.best || cleared === 3) {
          record.best = cleared;
          record.legendId = legendId;
        }
        if (cleared === 3) {
          record.wins = Math.min(1e9, record.wins + 1);
          record.gift = gift;
        }
      }, 'recordReverse').ok;
    },

    spendEssence(amount) {
      if (!Number.isInteger(amount) || amount <= 0 || amount > 1e9) {
        return this._setError(new V.ValidationError('montant entier positif attendu', 'amount'));
      }
      if (this.data.essence < amount) { this.lastError = null; return false; }
      return this._transaction(data => { data.essence -= amount; }, 'spendEssence').ok;
    },

    purchaseLegacy(id, cost, maxRank = 1) {
      if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(id)) {
        this._setError(new V.ValidationError('identifiant invalide', 'legacy.id'));
        return false;
      }
      if (!Number.isInteger(cost) || cost < 0 || cost > 1e9 || !Number.isInteger(maxRank) || maxRank < 1 || maxRank > 100) {
        this._setError(new V.ValidationError('coût ou rang maximal invalide', 'legacy'));
        return false;
      }
      const currentRank = this.data.progression.legacy[id] || 0;
      if (currentRank >= maxRank || this.data.essence < cost) { this.lastError = null; return false; }
      const transaction = this._transaction(data => {
        const rank = (data.progression.legacy[id] || 0) + 1;
        data.progression.legacy[id] = rank;
        data.progression.totalEssenceSpent = Math.min(1e12, data.progression.totalEssenceSpent + cost);
        data.essence -= cost;
        return rank;
      }, 'purchaseLegacy');
      return transaction.ok ? transaction.result : false;
    },

    export() {
      try {
        if (this.readOnly) {
          if (typeof this._raw !== 'string') throw this.lastLoadError;
          return this._raw;
        }
        const clean = V.sanitizeSave(this.data, { source: 'export' }).data;
        this.lastError = null;
        return JSON.stringify(clean);
      } catch (error) {
        this._setError(error, 'Export de sauvegarde impossible.');
        throw this.lastError;
      }
    },

    previewImport(text) {
      V.assertTextSize(text, V.LIMITS.maxImportBytes, 'import');
      return V.sanitizeSave(JSON.parse(text), { source: 'import', requireDynasty: true });
    },

    import(text) {
      const previousWarnings = [...this.lastWarnings];
      try {
        const validation = this.previewImport(text);
        if (!this._commit(validation.data, { source: 'import' })) throw this.lastError;
        this.lastWarnings = validation.issues;
        return this.data;
      } catch (error) {
        this.lastWarnings = previousWarnings;
        this.lastError = normalizeError(error, 'Format de sauvegarde invalide.');
        throw this.lastError;
      }
    }
  };
})();
