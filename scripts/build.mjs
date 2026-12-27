import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const syncStandalone = process.argv.includes('--sync-standalone');
const standaloneName = 'PLAY_SON_OF_A_LEGACY_FORGE.html';
const scriptSources = [
  'src/data.js',
  'src/utils.js',
  'src/validation.js',
  'src/storage.js',
  'src/audio.js',
  'src/art.js',
  'src/render.js',
  'src/fusion.js',
  'src/signatures.js',
  'src/story.js',
  'src/weather.js',
  'src/arena.js',
  'src/pure.js',
  'src/legend.js',
  'src/reverse.js',
  'src/journal.js',
  'src/expansion.js',
  'src/inheritance.js',
  'src/bench.js',
  'src/academy.js',
  'src/device.js', 'src/quay.js', 'src/voyages.js',
  'src/main.js'
];
const images = ['forge', 'origins', 'sprites', 'heirs', 'realms', 'upgrades', 'endings', 'bosses', 'motion', 'stride', 'strike', 'chroniques', 'ascended','lost','lost-bosses','plant','pass','windup','release','epilogues','dash','awaken','rise','legend','dive','guard','sentinels','watchers','flight','crossroads','swarm','ark','harbour','reunion','relics','routes'].map(name => 'assets/' + name + '.webp');
const tracks = ['cradle','embers','depths','siege'].map(name=>'assets/'+name+'.mp3');
const copiedFiles = [
  ...tracks,
  ...images,
  'index.html',
  'styles.css',
  'expansion.css',
  'bench.css',
  'inheritance.css',
  'academy.css', 'device.css', 'quay.css',
  'manifest.webmanifest',
  'icon.svg',
  'sw.js'
];

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'src'), { recursive: true });

for (const relative of [...copiedFiles, ...scriptSources]) {
  await mkdir(dirname(join(dist, relative)), { recursive: true });
  await cp(join(root, relative), join(dist, relative));
}

const index = await readFile(join(root, 'index.html'), 'utf8');
const css = await readFile(join(root, 'styles.css'), 'utf8');
const expansionCss = await readFile(join(root,'expansion.css'),'utf8');
const icon = await readFile(join(root, 'icon.svg'), 'utf8');
const benchCss = await readFile(join(root,'bench.css'),'utf8');
const academyCss = await readFile(join(root,'academy.css'),'utf8');
const inheritanceCss = await readFile(join(root,'inheritance.css'),'utf8');
const deviceCss = await readFile(join(root,'device.css'),'utf8');
const quayCss = await readFile(join(root,'quay.css'),'utf8');
let standalone = index
  .replace('<link rel="stylesheet" href="device.css" />', () => '<style>\n' + deviceCss + '\n</style>')
  .replace('<link rel="stylesheet" href="quay.css" />', () => '<style>\n' + quayCss + '\n</style>')
  .replace('<link rel="stylesheet" href="academy.css" />', () => '<style>\n' + academyCss + '\n</style>')
  .replace('<link rel="stylesheet" href="inheritance.css" />', () => '<style>\n' + inheritanceCss + '\n</style>')
  .replace('<link rel="stylesheet" href="bench.css" />', () => '<style>\n' + benchCss + '\n</style>')
  .replace('<link rel="stylesheet" href="expansion.css" />', () => '<style>\n' + expansionCss + '\n</style>')
  .replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]+>\s*/i, '\n')
  .replace(/\s*<link rel="manifest"[^>]+>\s*/i, '\n')
  .replace(/<link rel="icon"[^>]+>/i, '<link rel="icon" href="data:image/svg+xml,' + encodeURIComponent(icon) + '" type="image/svg+xml" />')
  .replace('<link rel="stylesheet" href="styles.css" />', '<style>\n' + css + '\n</style>');

for (const relative of scriptSources) {
  const source = (await readFile(join(root, relative), 'utf8')).replaceAll('</script', '<\\/script');
  standalone = standalone.replace(
    '<script defer src="' + relative + '"></script>',
    () => '<script>\n' + source + '\n</script>'
  );
}

for (const path of tracks) {
  const data = await readFile(join(root,path));
  if(!standalone.includes(path))throw new Error('Musique absente de la version autonome '+path);
  standalone=standalone.replaceAll(path,'data:audio/mpeg;base64,'+data.toString('base64'));
}
for (const path of images) {
  const data = await readFile(join(root, path));
  if (!standalone.includes(path)) throw new Error('Image non intégrée : ' + path);
  standalone = standalone.replaceAll(path, 'data:image/webp;base64,' + data.toString('base64'));
}

if (standalone.includes('assets/') || /\ssrc="src\//.test(standalone) || /href="(?:styles|bench|expansion|academy|quay|device|inheritance)\.css"/.test(standalone)) {
  throw new Error('La génération autonome contient encore des dépendances externes.');
}

await writeFile(join(dist, standaloneName), standalone, 'utf8');
if (syncStandalone) await writeFile(join(root, standaloneName), standalone, 'utf8');

const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const manifest = {};
for (const relative of [...copiedFiles, ...scriptSources, standaloneName]) {
  const content = await readFile(join(dist, relative));
  manifest[relative] = createHash('sha256').update(content).digest('hex');
}
await writeFile(
  join(dist, 'build-manifest.json'),
  JSON.stringify({ version: packageJson.version, files: manifest }, null, 2) + '\n'
);

console.log('Legacy Forge ' + packageJson.version + ' construit dans dist : ' + Object.keys(manifest).length + ' fichiers vérifiés.');
if (syncStandalone) console.log(standaloneName + ' synchronisé explicitement dans la racine.');
