// Deux Légendes et un frère de chaque voie, uniquement sur profils Chrome temporaires.
'use strict';
const {chromium,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||'http://127.0.0.1:48772/',pathToFileURL(path.resolve('index.html')));
assert((url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname))||
  (url.protocol==='file:'&&!url.hostname));
const folder=process.env.LEGACY_FORGE_FOLDER;
if(folder)fs.mkdirSync(folder,{recursive:true});

async function inspect(browser,mobile){
  const context=await browser.newContext(mobile?{...devices['Pixel 7'],deviceScaleFactor:1,viewport:{width:390,height:740}}:{viewport:{width:1440,height:940}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(16000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const first=s=>page.locator(s).first();
  const act=s=>mobile?first(s).tap():first(s).click();
  const saved=()=>page.evaluate(()=>localStorage.getItem(LF.storage.key));
  const options=()=>page.locator('.pin-bar select').evaluateAll(options=>options.map(e=>e.value));
  async function shot(n){
    await page.waitForTimeout(360);
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('main,.lineage-map,.pin-dialog,.pin-bar,.pin-data')].map(e=>[e.className,e.scrollWidth-e.clientWidth]).filter(([,n])=>n>1));
    assert.deepEqual(overflow,[],n+' · dépassement horizontal '+JSON.stringify(overflow));
    if(folder)await page.screenshot({path:path.join(folder,(mobile?'m-':'')+n+'.jpg'),quality:92});
  }
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await act('.skip-tour');
  const [a,b]=await page.evaluate(()=>{
    const {storage:s,fusion:f,inheritance:i,ORIGINS:o}=LF;
    const parents=['refuge','dawn'].map((ending,index)=>{
      const hero=f.generateChild(o[index],o[index+3],{},'GENE'+index);
      hero.legend=true;hero.victories=1;hero.vows=[ending];
      if(!s.addOrUpdateHeir(hero))throw s.lastError;
      return f.childAsOrigin(hero);
    });
    const children=['orchard','convoy'].map((choice,index)=>{
      const hero=f.generateChild(...parents,{mentor:index?'parentB':'parentA',discipline:index?'mystic':'engineer',event:'rescue'},'QUAI'+index);
      hero.chronicles=['crossroads:'+choice];
      if(index===0)hero.mutation=f.mutations.find(m=>m.effect==='giant');
      i.choose(hero,index?'boots':'fang');
      if(!s.addOrUpdateHeir(hero))throw s.lastError;
      return hero.id;
    });
    if(!s.setDraft({mode:'campaign',parentA:o[0],parentB:o[1],seed:'INTACT'}))throw s.lastError;
    return children;
  });
  const before=await saved();
  await act('.menu-dynasty');
  assert.equal(await first('.pin-compare').isDisabled(),true);
  await act('.branch-pin');
  assert.deepEqual(await options(),[b,'']);
  await act('.heir-node[data-id="'+a+'"]');
  await act('.branch-pin');
  assert.deepEqual(await options(),[b,a]);
  await act('.pin-swap');
  assert.deepEqual(await options(),[a,b]);
  assert.equal(await page.locator('.pin-badge').count(),2);
  assert.equal(await saved(),before);
  await page.reload();
  await act('.menu-dynasty');
  assert.deepEqual(await options(),[a,b]);
  await first('.lineage-map').evaluate(el=>el.scrollIntoView({block:'start'}));
  await shot('arbre17');
  if(mobile)await act('.pin-compare');
  else{
    await first('.pin-compare').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.pin-close:focus');
    await page.keyboard.press('Shift+Tab');
    assert.ok(await first('.pin-lab:focus').count());
    await page.keyboard.press('Tab');
    assert.ok(await first('.pin-close:focus').count());
  }
  assert.equal(await page.locator('.pin-table tbody tr').count(),8);
  const heritage=await first('.pin-table').textContent();
  for(const name of ['Croc solaire','Bottes du vent','Le Refuge','L’Aube dispersée','Gène colossal','Enraciner la coque','Trancher la racine'])assert.ok(heritage.includes(name),name);
  await shot('comparaison17');
  await act('.pin-differences');
  assert.ok(await page.locator('.pin-table tbody tr').count()<8);
  await act('.pin-differences');
  await act('.pin-pages button:nth-child(2)');
  assert.equal(await page.locator('.pin-table tbody tr').count(),13);
  assert.ok(await page.locator('.pin-delta').count());
  await shot('ecarts17');
  if(mobile){
    await page.setViewportSize({width:844,height:390});
    await shot('comparaison-paysage17');
    await page.setViewportSize({width:320,height:600});
    await shot('comparaison-compact17');
    await page.setViewportSize({width:390,height:740});
  }
  await act('.pin-pages button:nth-child(3)');
  assert.equal(await page.locator('.pin-table tbody tr').count(),10);
  await act('.pin-forge');
  await act('.modal-cancel');
  assert.equal(await saved(),before);
  await act('.pin-compare');
  await act('.pin-lab');
  assert.deepEqual(await page.locator('.bench-gear').evaluateAll(nodes=>nodes.map(el=>el.value)),['fang','boots']);
  await first('.bench-gear').selectOption('seal');
  await first('.bench-wave').selectOption('1');
  await act('.bench-fast');
  await page.waitForSelector('.bench-results:visible');
  await act('.bench-back');
  assert.equal(await first('.pin-table').textContent(),heritage);
  if(mobile)await act('.pin-close');
  else{
    await page.keyboard.press('Escape');
    assert.ok(await first('.pin-compare:focus').count());
  }
  await act('.pin-clear');
  assert.deepEqual(await options(),['','']);
  await first('.pin-a').selectOption(a);
  await first('.pin-b').selectOption(b);
  await act('.pin-compare');
  await act('.pin-hero:nth-child(2)');
  assert.equal(await first('.heir-node.selected').getAttribute('data-id'),b);
  assert.equal(await saved(),before);
  await act('.pin-compare');
  await act('.pin-pages button:nth-child(3)');
  await act('.pin-forge');
  await act('.modal-confirm');
  const {activeDraft:draft}=JSON.parse(await saved());
  assert.deepEqual([draft.parentA.id,draft.parentB.id],[a,b]);
  assert.deepEqual(errors,[]);
  console.log(mobile?'Tactile':'Desktop','Épingles, rechargement, 31 mesures, laboratoire et brouillon protégé',a,b);
  await context.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    console.log(browser.version(),url.href);
    if(!process.argv.includes('--mobile'))await inspect(browser,false);
    if(!process.argv.includes('--desktop'))await inspect(browser,true);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
