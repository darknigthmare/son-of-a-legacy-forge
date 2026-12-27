import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE_SCRIPTS = [
  'src/data.js',
  'src/utils.js',
  'src/validation.js',
  'src/storage.js',
  'src/fusion.js'
];

class FakeLocalStorage {
  constructor(seed = {}) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [String(key), String(value)]));
    this.failWrites = false;
  }

  getItem(key) {
    const normalized = String(key);
    return this.values.has(normalized) ? this.values.get(normalized) : null;
  }

  setItem(key, value) {
    if (this.failWrites) throw new Error('QuotaExceededError simulée');
    this.values.set(String(key), String(value));
  }

  removeItem(key) {
    this.values.delete(String(key));
  }

  clear() {
    this.values.clear();
  }
}

function makeTimers() {
  let nextId = 1;
  const pending = new Map();
  return {
    setTimeout(callback, _delay, ...args) {
      const id = nextId++;
      pending.set(id, () => callback(...args));
      return id;
    },
    clearTimeout(id) {
      pending.delete(id);
    },
    runAll() {
      while (pending.size) {
        const batch = [...pending.entries()];
        pending.clear();
        for (const [, callback] of batch) callback();
      }
    }
  };
}

function makeEventTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      listeners.get(type)?.delete(handler);
    }
  };
}

function createRuntime({ arena = false, localStorage = new FakeLocalStorage() } = {}) {
  const timers = makeTimers();
  const warnings = [];
  const document = makeEventTarget({
    hidden: false,
    body: { appendChild() {} },
    createElement() {
      return { style: {}, remove() {}, click() {}, select() {} };
    },
    execCommand() { return true; }
  });
  const sandbox = makeEventTarget({
    console: {
      log() {},
      info() {},
      error() {},
      warn(...args) { warnings.push(args.map(String).join(' ')); }
    },
    localStorage,
    document,
    navigator: { clipboard: null },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    TextEncoder,
    TextDecoder,
    Blob,
    URL,
    encodeURIComponent,
    decodeURIComponent,
    escape,
    unescape,
    btoa: value => Buffer.from(String(value), 'binary').toString('base64'),
    atob: value => Buffer.from(String(value), 'base64').toString('binary')
  });
  const context = vm.createContext(sandbox);
  context.window = context;
  context.self = context;

  for (const relative of CORE_SCRIPTS) {
    vm.runInContext(readFileSync(resolve(ROOT, relative), 'utf8'), context, { filename: relative });
  }

  if (arena) {
    context.LF.audio = {
      play() {},
      startMusic() {},
      stopMusic() {},
      setPaused() {}
    };
    context.LF.render = {
      drawPortrait() {},
      drawTopDown() {}
    };
    for (const relative of ['src/signatures.js','src/story.js','src/weather.js','src/arena.js','src/pure.js','src/legend.js','src/reverse.js','src/expansion.js','src/inheritance.js','src/bench.js','src/academy.js','src/device.js','src/quay.js','src/voyages.js']) {
      vm.runInContext(readFileSync(resolve(ROOT, relative), 'utf8'), context, { filename: relative });
    }
  }

  return { context, LF: context.LF, localStorage, timers, warnings };
}

function intoRuntime(runtime, value) {
  runtime.context.__fixtureJson = JSON.stringify(value);
  try {
    return vm.runInContext('JSON.parse(__fixtureJson)', runtime.context);
  } finally {
    delete runtime.context.__fixtureJson;
  }
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeChild(runtime, seed = 'NODE_TEST') {
  const education = intoRuntime(runtime, { mentor: 'zero', discipline: 'engineer', event: 'rescue' });
  return runtime.LF.fusion.generateChild(runtime.LF.ORIGINS[0], runtime.LF.ORIGINS[3], education, seed);
}

function makeResult(runtime, overrides = {}) {
  return intoRuntime(runtime, {
    victory: false,
    score: 0,
    kills: 0,
    damage: 0,
    damageTaken: 0,
    maxCombo: 1,
    level: 1,
    time: 0,
    realm: 0,
    wave: 1,
    bosses: [],
    essence: 0,
    accuracy: 0,
    recordedAt: '2026-08-30T12:00:00.000Z',
    ...overrides
  });
}

function makeCanvas() {
  return makeEventTarget({
    width: 960,
    height: 540,
    style: {},
    getContext: () => ({}),
    focus() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 })
  });
}

const emptyHud = () => ({ querySelector: () => null });

export { createRuntime, makeCanvas, makeChild, emptyHud, makeResult, plain, intoRuntime, FakeLocalStorage, makeEventTarget };
