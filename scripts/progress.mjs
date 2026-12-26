// Inventaire du moteur, sans DOM ni persistance. Les preuves de jeu restent dans QA_REPORT.md.
import { readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
await import('../src/data.js');
await import('../src/utils.js');
await import('../src/fusion.js');
await import('../src/signatures.js');
await import('../src/story.js');
const { ORIGINS, REALMS, LEGACY_UPGRADES, SYNERGIES, SIGNATURES, fusion } = window.LF;
const mixed = new Set();
const families = new Set();
for (const a of ORIGINS) for (const b of ORIGINS) {
  const key = fusion.pairKey(a.element, b.element);
  families.add(key);
  if (a !== b) mixed.add(key);
}
for (const name of Object.keys(SYNERGIES)) assert(mixed.has(name), name);
for (const name of Object.keys(SIGNATURES)) assert(Object.hasOwn(SYNERGIES, name), name);

const education = fusion.getMentors(ORIGINS[0], ORIGINS[1]).length * LF.DISCIPLINES.length * LF.EVENTS.length;
const slots = { forge: 1, origins: 12, heirs: 12, sprites: 9, bosses: 9, realms: 3, upgrades: 16, endings: 2, motion: 16, stride: 12, strike: 12, chroniques: 4, ascended: 12 };
const art = Object.keys(slots).reduce((sum, name) =>
  sum + statSync(new URL('../assets/' + name + '.webp', import.meta.url)).size, 0);
const measures = {
  'Origines': ORIGINS.length,
  'Paires de départ': families.size,
  'Paires mixtes': mixed.size,
  'Synergies écrites': Object.keys(SYNERGIES).length,
  'Fusions à effet distinct': Object.keys(SIGNATURES).length,
  'Éducations': education,
  'Combinaisons ordonnées': ORIGINS.length ** 2 * education,
  'Mutations': fusion.mutations.length,
  'Vagues': REALMS.reduce((n, r) => n + r.waves, 0),
  'Boss': new Set(REALMS.map(r => r.boss.type)).size,
  'Ennemis ordinaires': Object.keys(LF.ENEMY_ARCHETYPES).length,
  'Améliorations de mission': LF.UPGRADES.length,
  'Rangs permanents': LEGACY_UPGRADES.reduce((n, u) => n + u.maxRank, 0),
  'Chroniques jouables': LF.story.chapters.length,
  'Souvenirs transmissibles': Object.keys(LF.story.memories).length,
  'Dessins inventoriés': Object.values(slots).reduce((sum, n) => sum + n, 0),
  'Octets WebP': art
};
console.log('Legacy Forge', LF.VERSION);
console.table(measures);
if (process.argv.includes('--check')) {
  const report = readFileSync(new URL('../docs/PROGRESSION.md', import.meta.url), 'utf8');
  assert(report.includes('## Inventaire ' + LF.VERSION), 'Version du bilan');
  for (const [label, value] of Object.entries(measures)) {
    assert(report.includes('| ' + label + ' | ' + value + ' |'), 'Bilan à actualiser pour ' + label);
  }
}
