// Profils jetables sur boucle locale. Les deux Légendes et la fin de vague
// sont préparées pour isoler les décisions et la reprise.
'use strict';
const {chromium,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||'http://127.0.0.1:48768/',pathToFileURL(path.resolve('index.html')));
assert((url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname))||
  (url.protocol==='file:'&&!url.hostname));

async function inspect(browser,mobile){
  const context=await browser.newContext(mobile?{...devices['Pixel 7'],deviceScaleFactor:1}:{viewport:{width:1440,height:940}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const act=s=>mobile?page.locator(s).first().tap():page.locator(s).first().click();
  const saved=()=>page.evaluate(()=>localStorage.getItem(LF.storage.key));
  const select=(s,v)=>page.locator(s).first().selectOption(v);
  async function shot(n){
    await page.waitForTimeout(460);
    const overflow=await page.evaluate(()=>document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth);
    assert.ok(overflow<=1,n+' déborde de '+overflow);
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({path:path.join(process.env.LEGACY_FORGE_FOLDER,(mobile?'m-':'')+n+'.jpg'),quality:92});
  }
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await act('.skip-tour');
  await page.evaluate(()=>window.scrollTo(0,0));
  await shot('menu16');
  await act('.menu-codex');
  for(const origin of await page.locator('.codex-origins button').all()){
    await origin.click();
    assert.ok(await page.locator('.codex-detail .defect-title').innerText());
  }
  await act('.codex-academy');
  assert.equal(await page.locator('.academy-start:visible').count(),0);
  assert.equal(await page.locator('[data-guardian]').count(),8);
  await page.evaluate(()=>{
    const {storage:s,fusion:f,ORIGINS:o}=LF;
    const parents=[];
    for(const [i,ending] of ['refuge','dawn'].entries()){
      const hero=f.generateChild(o[i],o[3+i],{mentor:'zero',discipline:'engineer',event:'rescue'},'FAMILLE'+i);
      hero.legend=true;hero.victories=1;
      if(!s.addOrUpdateHeir(hero))throw s.lastError;
      parents.push(hero);
    }
    const p=s.data.progression;
    p.vows=parents.map((hero,i)=>({legendId:hero.id,endings:[i?'dawn':'refuge']}));
    Object.assign(p.expansion,{best:12,wins:2,endings:['refuge','dawn'],secrets:['orchid','levy']});
    s.data.statistics.bossesDefeated=LF.REALMS.map(r=>r.boss.name);
    if(!s.save())throw s.lastError;
    const [parentA,parentB]=s.data.dynasty.map(f.childAsOrigin);
    const child=f.generateChild(parentA,parentB,{mentor:'zero',discipline:'engineer',event:'rescue'},'QUAI');
    if(!s.setDraft({mode:'campaign',step:'reveal',child,parentA,parentB,education:child.education,seed:child.seed}))throw s.lastError;
  });
  await page.reload();
  await act('.menu-continue');
  await act('[data-gear=fang]');
  assert.equal(JSON.parse(await saved()).activeDraft.child.gear,'fang');
  await shot('croc16');
  await act('.start-run');
  await page.waitForFunction(()=>window.legacyForgeApp?.activeGame?.wave===1);
  await page.evaluate(()=>{
    const game=legacyForgeApp.activeGame;
    game.wave=3;
    game.startWave();
    game.spawnQueue.length=game.enemies.length=0;
    game.checkWaveClear();
  });
  await act('[data-choice=engrave]');
  await page.waitForSelector('.crossroads[data-scene="0"]');
  await shot('quai16');
  await act('[data-choice=orchard]');
  const check=JSON.parse(await saved()).activeRun;
  assert.ok(check.chronicles.includes('crossroads:orchard'));
  await page.reload();
  await act('.menu-continue');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.boss);
  const resumed=await page.evaluate(()=>{const g=legacyForgeApp.activeGame;
    return [g.child.gear,g.chronicles,g.wave,g.player.damage];
  });
  assert.deepEqual(resumed,['fang',check.chronicles,4,check.player.damage]);
  await act('.pause-button');
  await act('.return-menu');
  await act('.modal-confirm');
  console.log('Héritage après Null et Croc solaire conservés',resumed);
  const before=await saved();
  await act('.menu-academy');
  await act('[data-guardian="orbit"]');
  await select('.academy-lesson','advanced');
  await act('.academy-slow');
  await shot('academie16');
  await act('.academy-start');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.boss?.warning);
  await shot('cadran16');
  await act('.pause-button');
  await act('.academy-resume');
  await act('.pause-button');
  await act('.academy-retry');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.slow&&legacyForgeApp.activeGame.guardian.id==='orbit');
  await act('.pause-button');
  await act('.academy-back');
  await act('[data-guardian="warden"]');
  await select('.academy-lesson','salvos');
  await act('.academy-slow');
  await act('.academy-start');
  await page.waitForSelector('.academy-report',{timeout:65000});
  await shot('bilan16');
  console.log('Fin de séance',await page.locator('.academy-report h2').innerText());
  await act('.academy-menu');
  assert.equal(await saved(),before);
  await act('.menu-lab');
  await act('.lab-bench');
  await select('.bench-wave','1');
  await select('.bench-count',mobile?'3':'10');
  await select('.bench-gear','boots');
  await act('.bench-doubles');
  await act('.bench-series');
  await act('.bench-cancel');
  await act('.bench-series');
  await page.waitForSelector('.bench-report:visible',{timeout:90000});
  await page.locator('.bench-status').evaluate(el=>el.scrollIntoView({block:'start'}));
  await shot('serie16');
  const board=await page.locator('.bench-board tbody tr').allTextContents();
  assert.equal(board.length,14);
  assert.equal(await page.locator('.bench-split .bench-replay').count(),mobile?3:10);
  if(!mobile){
    const download=page.waitForEvent('download');
    await act('.bench-export');
    const file=await (await download).path();
    const rows=fs.readFileSync(file,'utf8').trim().split(/\r?\n/);
    console.log('CSV',rows.length);
    assert.equal(rows.length,141);
  }
  await act('.bench-replay');
  await act('.bench-fast');
  await act('.bench-return');
  assert.deepEqual(await page.locator('.bench-board tbody tr').allTextContents(),board);
  await act('.bench-change');
  await act('.bench-share summary');
  await act('.bench-copy-series');
  assert.match(await page.locator('.bench-share textarea').inputValue(),/^LAB2-/);
  await select('.bench-gear','seal');
  await act('.bench-load');
  assert.equal(await page.locator('.bench-gear').first().inputValue(),'boots');
  await act('.bench-series');
  await page.waitForSelector('.bench-report:visible',{timeout:90000});
  assert.deepEqual(await page.locator('.bench-board tbody tr').allTextContents(),board);
  assert.equal(await saved(),before);
  console.log(mobile?'Tactile':'Desktop','LAB2, relecture, classement identique, profil intact',board[0]);
  assert.deepEqual(errors,[]);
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
