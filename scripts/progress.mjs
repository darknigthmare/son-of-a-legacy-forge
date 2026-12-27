// Inventaire du moteur, sans DOM ni persistance. Les preuves de jeu restent dans QA_REPORT.md.
import { readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
await import('../src/data.js');
await import('../src/utils.js');
await import('../src/fusion.js');
await import('../src/signatures.js');
await import('../src/story.js');
await import('../src/weather.js');
await import('../src/arena.js');
await import('../src/pure.js');
await import('../src/legend.js');
await import('../src/expansion.js');
await import('../src/inheritance.js');
await import('../src/academy.js');
await import('../src/quay.js');
await import('../src/voyages.js');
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
const slots = { forge: 1, origins: 12, heirs: 12, sprites: 9, bosses: 9, realms: 3, upgrades: 16, endings: 2, motion: 16, stride: 12, strike: 12, chroniques: 4, ascended: 12,
  lost: 3, 'lost-bosses': 25, epilogues: 3, plant: 12, pass: 12, windup: 12, release: 12,
  dash: 12, awaken: 12, rise: 12, legend: 12, guard: 12, dive: 12, sentinels: 16, watchers: 6, swarm: 9, flight: 6, crossroads: 3, ark: 4, harbour: 2, routes: 2, reunion: 4, relics: 4 };
const tracks = ['cradle','depths','siege','embers'];
const bytes = tracks.reduce((n,key)=>n+statSync(new URL('../assets/'+key+'.mp3',import.meta.url)).size,0);
const art = Object.keys(slots).reduce((sum, name) =>
  sum + statSync(new URL('../assets/' + name + '.webp', import.meta.url)).size, 0);
const guardians=LF.academy.roster.length;
const measures = {
  'Origines': ORIGINS.length,
  'Formes légendaires': Object.keys(LF.legend.forms).length,
  'Ultimes des doubles': Object.keys(LF.pure.skills).length,
  'Paires de départ': families.size,
  'Paires mixtes': mixed.size,
  'Synergies écrites': Object.keys(SYNERGIES).length,
  'Fusions à effet distinct': Object.keys(SIGNATURES).length,
  'Éducations': education,
  'Combinaisons ordonnées': ORIGINS.length ** 2 * education,
  'Mutations': fusion.mutations.length,
  'Royaumes': REALMS.length + LF.expansion.realms.length,
  'Vagues': [...REALMS,...LF.expansion.realms].reduce((n,r)=>n+r.waves,0),
  'Boss': new Set([...REALMS.map(r=>r.boss.type),...Object.keys(LF.expansion.bosses)]).size,
  'Boss secrets': LF.expansion.realms.filter(r=>r.secret).length,
  'Fins des Royaumes perdus': Object.keys(LF.expansion.endings).length,
  'Climats et reliques': LF.weather.themes.length,
  'Gardiens à l’Académie': LF.academy.roster.length,
  'Faiblesses héréditaires': ORIGINS.filter(o=>Object.hasOwn(LF.inheritance.traits,o.id)).length,
  'Équipements': LF.inheritance.options().length,
  'Scènes de familles': LF.story.crossroads.length,
  'Décisions de familles': LF.story.crossroads.reduce((sum,c)=>sum+c.choices.length,0),
  'Missions du Dernier quai': Object.keys(LF.quay.routes).length,
  'Sceaux du quai': LF.quay.count({unlockedFeatures:Object.keys(LF.quay.routes).flatMap(id=>['quay_'+id,'quay_'+id+'_gold'])}),
  'Missions de la clef et de la lanterne': Object.values(LF.voyages.routes).filter(r=>!r.reunion).length,
  'Destinations du Verger': Object.values(LF.voyages.routes).filter(r=>r.reunion).length,
  'Sceaux des voyages': Object.keys(LF.voyages.routes).length*2,
  'Relais de trois gardiens': guardians*(guardians-1)*(guardians-2),
  'Thèmes musicaux': tracks.length,
  'Octets MP3': bytes,
  'Planches WebP': Object.keys(slots).length,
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
