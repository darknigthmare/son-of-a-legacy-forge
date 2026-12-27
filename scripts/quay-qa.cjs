// Profils jetables et archives préparées sur serveur local. Aucun compte externe.
// Le pilote du quai conserve les PV et les dégâts normaux. Le relais est accéléré.
'use strict';
const {chromium,webkit,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const target=new URL(process.argv[2]||'http://127.0.0.1:48772/',pathToFileURL(path.resolve('index.html')));
assert((target.protocol==='http:'&&['127.0.0.1','localhost'].includes(target.hostname))||
  (target.protocol==='file:'&&!target.hostname));
const kit=process.argv.includes('--webkit');
const selected=process.argv.find(s=>s.startsWith('--only='))?.slice(7);
const check=name=>!selected||selected.split(',').includes(name);
async function test(browser,mobile){
  const prefix=(kit?'kit-':'')+(mobile?'m-':'');
  const context=await browser.newContext(mobile?{...devices['iPhone 13'],deviceScaleFactor:1}:{viewport:{width:1440,height:940}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(40000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const act=s=>mobile?page.locator(s).first().tap():page.locator(s).first().click();
  const select=(s,v)=>page.locator(s).first().selectOption(v);
  const saved=()=>page.evaluate(()=>localStorage.getItem(LF.storage.key));
  async function shot(n){
    await page.waitForTimeout(470);
    const overflow=await page.evaluate(()=>[document.querySelector('main'),...document.querySelectorAll('.modal-card')].map(e=>e.scrollWidth-e.clientWidth));
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({path:path.join(process.env.LEGACY_FORGE_FOLDER,prefix+n+'.jpg'),quality:92});
    assert.ok(overflow.every(x=>x<=1),n+' déborde de '+overflow);
  }
  await page.goto(target.href,{waitUntil:'domcontentloaded'});
  await act('.skip-tour');
  assert.equal(await page.evaluate(()=>LF.VERSION),require('../package.json').version);
  const initial=await saved();

  if(check('device')){
    await act('.menu-settings');
    await act('.device-open');
    await act('.device-fx');
    await act('.device-voice');
    assert.match(await page.locator('.device-status').textContent(),/affichés/);
    await shot('appareil');
    await act('.device-start');
    await page.waitForFunction(()=>legacyForgeApp.activeGame?.measure?.layouts.size>0);
    if(mobile){
      if(!kit){
        const cdp=await context.newCDPSession(page);
        const point=async(s,id,delta=0)=>{
          const b=await page.locator(s).boundingBox();
          return {x:b.x+b.width/2+delta,y:b.y+b.height/2,id};
        };
        const pts=[await point('.touch-stick',1,21),await point('[data-action=basic]',2)];
        const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        await touch('touchStart',pts.slice(0,1));
        await touch('touchStart',pts);
        await page.waitForFunction(()=>legacyForgeApp.activeGame.measure.multitouch);
        await touch('touchEnd',[]);
      }else await act('[data-action=basic]');
      assert.ok(await page.evaluate(()=>legacyForgeApp.activeGame.stats.shots>=1),'Un appui bref doit tirer');
      for(const key of ['a','b','fusion','dash'])await act('[data-action='+key+']');
      await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>legacyForgeApp.activeGame.measure.turns>=1);
      await shot('rotation');
      if(!kit){
        const cdp=await context.newCDPSession(page);
        await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
        const other=await context.newPage();
        await other.bringToFront();
        await page.waitForFunction(()=>legacyForgeApp.activeGame?.paused,null,{polling:100});
        await page.bringToFront();
        await other.close();
        console.log('Retour au premier plan',await page.evaluate(()=>[document.visibilityState,legacyForgeApp.activeGame?.paused,legacyForgeApp.activeGame?.measure?.hidden]));
        await act('.device-resume');
      }
    }else{
      await page.keyboard.press('j');
      assert.ok(await page.evaluate(()=>legacyForgeApp.activeGame.stats.shots>=1));
      for(const k of ['1','2','r','Space'])await page.keyboard.press(k);
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
      await act('.device-resume');
    }
    if(process.argv.includes('--full-device')){
      await page.waitForSelector('.device-report',{timeout:140000});
    }else{
      await act('.pause-button');
      await act('.device-finish');
      await page.waitForSelector('.device-report');
    }
    if(mobile)await page.setViewportSize({width:390,height:664});
    await shot('mesures');
    const text=await page.locator('.device-readings').innerText();
    console.log(prefix,'Appareil',text);
    if(mobile){
      assert.equal(text.match(/7\/7 cibles visibles/g)?.length,2);
      assert.doesNotMatch(text,/vérifier|superposés|sous 44/);
      if(!kit){
        assert.match(text,/simultanés · oui/);
        assert.match(text,/commandes relâchées en pause · oui/);
      }
    }
    assert.match(text,/A × 1 · B × 1 · F × 1/);
    await act('.device-menu');
    assert.equal(await saved(),initial);
  }
  if(check('lab')){
    await act('.menu-lab');await act('.lab-bench');
    await select('.bench-wave','8');await act('.bench-fast');
    await act('.bench-highlights .bench-impact');
    await page.waitForSelector('.bench-play:enabled');
    assert.match(await page.locator('.bench-verdict').innerText(),/Relevé vérifié/);
    await page.locator('.bench-seek').press('End');
    const end=Number(await page.locator('.bench-seek').inputValue());
    await act('.bench-prev');
    assert.equal(Number(await page.locator('.bench-seek').inputValue()),end-1);
    await act('.bench-next');
    await shot('impact');
    await page.locator('.bench-seek').press('Home');
    assert.equal(end-Number(await page.locator('.bench-seek').inputValue()),180);
    await select('.bench-rate','0.125');
    await act('.bench-play');
    await page.waitForTimeout(420);
    await act('.bench-play');
    await act('.bench-guides');
    await act('.bench-close');
    await act('.bench-edit');
    await select('.bench-count','3');
    await act('.bench-series');
    await act('.bench-split .bench-impact');
    await page.waitForSelector('.bench-play:enabled');
    assert.match(await page.locator('.bench-verdict').innerText(),/Relevé vérifié/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.bench-report:visible');
    assert.equal(await saved(),initial);
    console.log(prefix,'Ralenti · impact',end,'· série et duel vérifiés');
    await page.reload({waitUntil:'domcontentloaded'});
  }

  await page.evaluate(()=>{
    const {storage:s,fusion:f,ORIGINS:o}=LF;
    for(const [i,id] of ['orchard','convoy'].entries()){
      const parents=['refuge','dawn'].map(key=>{
        const hero=f.generateChild(o[0],o[3],{mentor:'zero',discipline:'engineer',event:'rescue'},key);
        hero.legend=true;hero.vows=[key];return f.childAsOrigin(hero);
      });
      const child=f.generateChild(...parents,{},'GERME'+i);
      child.chronicles=['crossroads:'+id];
      if(!s.addOrUpdateHeir(child))throw s.lastError;
    }
    s.data.statistics.bossesDefeated=LF.REALMS.map(r=>r.boss.name);
    if(!s.save())throw s.lastError;
  });
  const archived=await saved();
  await page.reload({waitUntil:'domcontentloaded'});
  if(check('relay')){
    await act('.menu-academy');await act('[data-guardian=warden]');
    await select('.academy-lesson','relay');
    await select('.relay-second','maw');await select('.relay-third','progenitor');
    await select('.relay-gear','boots');await act('.academy-start');
    for(let i=0;i<3;i++){
      await page.waitForFunction(()=>legacyForgeApp.activeGame?.relay);
      const carry=await page.evaluate(()=>{
        const g=legacyForgeApp.activeGame;
        const carry=[g.child.gear,g.player.hp,g.relay.rows.at(-1)?.hp??g.player.maxHp];
        g.damagePlayer(9,g.boss);
        g.damageEnemy(g.boss,10000);
        return carry;
      });
      assert.equal(carry[0],'boots');assert.equal(carry[1],carry[2]);
      await page.waitForSelector('.relay-report');
      if(i<2)await act('.relay-next');
    }
    assert.match(await page.locator('.relay-report h2').innerText(),/remporté/);
    await shot('relais');await act('.relay-reverse');
    await page.waitForFunction(()=>legacyForgeApp.activeGame?.guardian?.id==='progenitor');
    await page.evaluate(()=>{const g=legacyForgeApp.activeGame;g.player.phaseChance=0;g.damagePlayer(10000,g.boss);});
    await page.waitForSelector('.relay-comparison');
    await shot('comparatif');
    await act('.academy-menu');
    const after=JSON.parse(await saved()), before=JSON.parse(archived);
    assert.ok(after.progression.relays);
    for(const state of [after,before]){
      delete state.progression.relays;
      delete state.revision;
      delete state.updatedAt;
    }
    assert.deepEqual(after,before);
    console.log(prefix,'Relais assisté 3/3 puis défaite · PV et profil vérifiés');
  }
  if(check('quay')){
    for(const id of ['orchard','convoy']){
      await act('.menu-journal');await act('.quay-'+id);
      await shot('depart-'+id);await act('.quay-start');
      await page.waitForFunction(()=>legacyForgeApp.activeGame?.ship);
      await act('.pause-button');
      await act('.quay-resume');
      await page.evaluate(fast=>{
        const g=legacyForgeApp.activeGame;
        // Pilote automatique du stick et des pouvoirs, sans modification de l’état de combat.
        const update=g.update.bind(g);
        const step=dt=>{
          const goal=g.flower||(g.convoy?{x:g.ship.x+58,y:g.ship.y+64}:g.ship);
          const dx=goal.x-g.player.x,dy=goal.y-g.player.y,d=Math.max(40,Math.hypot(dx,dy));
          g.touchVector={x:dx/d,y:dy/d};
          g.keys.add('KeyJ');
          if(g.enemies.length>=3){g.castAbility('a',true);g.castAbility('b',true);g.castFusion(true);}
          update(dt);
        };
        // Pour les moteurs logiciels lents, plusieurs pas par image rendue après la capture.
        g.update=dt=>{
          if(!fast||g.time<4)return step(dt);
          for(let i=0;i<8&&!g.paused&&!g.ended;i++)step(1/60);
        };
      },process.argv.includes('--fast-quay'));
      if(mobile)await page.setViewportSize({width:844,height:390});
      await page.waitForFunction(()=>legacyForgeApp.activeGame?.time>2.65);
      await shot('combat-'+id);
      await page.waitForSelector('.quay-report',{timeout:110000});
      if(mobile)await page.setViewportSize({width:390,height:664});
      await shot('lettre-'+id);
      console.log(prefix,id,await page.locator('.quay-report').innerText());
      assert.match(await page.locator('.quay-status').innerText(),/Sceau d’or/);
      if(id==='convoy'){
        await act('.quay-retry');
        await act('.pause-button');await act('.quay-quit');await act('.modal-cancel');
        await act('.quay-quit');await act('.modal-confirm');
        await act('.close-journal');
      }else await act('.quay-menu');
      await page.reload({waitUntil:'domcontentloaded'});
    }
    const now=JSON.parse(await saved()),old=JSON.parse(archived);
    assert.equal(now.progression.unlockedFeatures.filter(k=>k.startsWith('quay_')).length,4);
    for(const k of ['dynasty','essence','statistics','activeRun','activeDraft','activeExpedition','settings'])assert.deepEqual(now[k],old[k]);
    await act('.menu-codex');
    assert.match(await page.locator('.codex-goals').innerText(),/4 \/ 4\s*Dernier quai/);
  }
  assert.deepEqual(errors,[]);
  await context.close();
}
(async()=>{
  const browser=kit?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_PATH||undefined}):
    await chromium.launch({channel:'chrome',headless:true});
  try{
    console.log(browser.version(),target.href);
    if(!process.argv.includes('--mobile'))await test(browser,false);
    if(!process.argv.includes('--desktop'))await test(browser,true);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
