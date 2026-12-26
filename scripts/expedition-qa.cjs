// Test local assisté. Les profils éphémères ne quittent pas la boucle locale.
'use strict';
const {chromium, devices} = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const url = new URL(process.argv[2] || 'http://127.0.0.1:48764/', pathToFileURL(path.resolve('index.html')));
assert((url.protocol === 'http:' && ['127.0.0.1','localhost'].includes(url.hostname))
  || (url.protocol==='file:' && !url.hostname));

async function traverse(browser, mobile) {
  const context = await browser.newContext(mobile ? {...devices['iPhone 13'],deviceScaleFactor:1}
    : {viewport:{width:1440,height:940}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.setDefaultTimeout(25000);
  const act = selector => mobile ? page.locator(selector).first().tap() : page.locator(selector).first().click();
  const save = () => page.evaluate(()=>JSON.parse(localStorage.getItem(LF.storage.key)));
  const snap = async name => {
    await page.waitForTimeout(380);
    const overflow = await page.evaluate(()=>document.querySelector('main').scrollWidth-innerWidth);
    assert.ok(overflow<=1,name+' déborde de '+overflow);
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({
      path:path.join(process.env.LEGACY_FORGE_FOLDER,(mobile?'m':'')+name+'.jpg'),quality:92
    });
  };
  await page.goto(url.href);
  await act('.skip-tour');
  await act('.menu-expansion');
  await page.waitForSelector('.lost-locked');
  await page.evaluate(()=>{
    const {fusion,storage,ORIGINS}=LF;
    const hero=fusion.generateChild(ORIGINS[0],ORIGINS[3],{mentor:'zero',discipline:'engineer',event:'rescue'},'TEMOIN');
    hero.legend=true;hero.victories=1;
    if(!storage.addOrUpdateHeir(hero))throw storage.lastError;
    legacyForgeApp.showMenu();
  });
  const first=await save();
  await act('.menu-expansion');
  await snap('lost14');
  await act('.lost-start');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.wave===1);
  const initial=(await save()).activeExpedition;
  assert.ok(initial?.id);
  await snap('orchard14');
  await act('.pause-button');
  await act('.return-menu');
  await act('.modal-confirm');
  const resume=async()=>{
    await page.reload();
    await act('.menu-expansion');
    await act('.lost-resume');
    assert.equal((await save()).activeExpedition.id,initial.id);
  };
  await resume();
  if(mobile){
    await page.setViewportSize({width:844,height:390});
    await act('[data-action="fusion"]');
    await snap('lost-landscape14');
    await act('.pause-button');
    await act('.abandon');
    await act('.modal-confirm');
    await page.waitForSelector('.lost-result');
    const end=await save();
    assert.equal(end.activeExpedition,null);
    assert.equal(end.progression.expansion.losses,1);
    assert.deepEqual(end.dynasty,first.dynasty);
    assert.deepEqual(errors,[]);
    console.log('Expédition tactile, reprise et abandon OK');
    await context.close();
    return;
  }
  await page.mouse.move(1,1);
  const waves=new Set();
  const views=new Set();
  let ending=false;
  for(let i=0;i<190;i++){
    const state=await page.evaluate(()=>{
      const g=legacyForgeApp.activeGame;
      if(!g||g.ended)return {end:true};
      const oldWave=g.wave, stage=g.stage;
      g.player.damage=3000;
      g.player.hp=g.player.maxHp=20000;
      for(let j=0;j<160 && !g.ended&&!g.paused&&g.wave===oldWave&&g.stage===stage;j++){
        if(g.seal)Object.assign(g.player,g.seal);
        g.touchBasic=true;
        g.update(1/60);
        g.runTime+=1/60;
      }
      g.touchBasic=false;
      return {wave:g.realmIndex*4+g.wave,realm:g.realmIndex,stage:g.stage,paused:g.paused,
        prompt:g.upgradeActive, saved:g.saved, boss:g.boss?.bossType};
    });
    if(state.end)break;
    assert.ok(state.saved,'Écriture échouée '+JSON.stringify(state));
    if(state.wave>0&&!waves.has(state.wave)){
      waves.add(state.wave);
      console.log('Vague',state.wave);
    }
    if(state.prompt){await act('.upgrade-card');continue;}
    if(state.stage==='gate'){
      await snap('gate'+state.realm+'-14');
      await resume();
      await act('[data-route="secret"]');
      await snap('secret'+state.realm+'-14');
      await resume();
    }else if(state.stage==='ending'){
      await resume();
      await snap('decision14');
      await act('[data-ending="concord"]');
      ending=true;
      break;
    }else if(state.boss&&!views.has(state.boss)){
      views.add(state.boss);
      await snap(state.boss+'14');
    }
  }
  assert.ok(ending);
  assert.equal(waves.size,12);
  await page.waitForSelector('.lost-summary[data-ending="concord"]');
  await snap('concord14');
  const after=await save();
  assert.equal(after.activeExpedition,null);
  assert.equal(after.essence-first.essence,120);
  assert.equal(after.progression.expansion.best,12);
  assert.deepEqual(after.progression.expansion.secrets,['orchid','levy']);
  assert.deepEqual(after.progression.expansion.endings,['concord']);
  for(const key of ['dynasty','activeRun','activeDraft','statistics'])assert.deepEqual(after[key],first[key]);
  await act('.lost-lineage');
  await page.waitForSelector('.lineage-map');
  await snap('heritage15');
  await act('.branch-forge');
  await act('.origin-card:nth-child(3)');
  await act('.fusion-next');
  for(const n of [1,2,3])await act('.education-group:nth-child('+n+') .education-card');
  await act('.education-forge');
  const witness='.echo-entry[data-echo="concord"]';
  await page.waitForSelector(witness);
  const descendant=(await save()).activeDraft.child;
  assert.equal(descendant.generation,2);
  await page.reload();
  await act('.menu-continue');
  await page.waitForSelector(witness);
  assert.equal((await save()).activeDraft.child.id,descendant.id);
  console.log('Concorde transmise à la génération 2 après rechargement');
  console.log('Expédition assistée',after.progression.expansion,errors);
  assert.deepEqual(errors,[]);
  await context.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    console.log('Chrome',browser.version(),url.href);
    await traverse(browser,false);
    await traverse(browser,true);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
