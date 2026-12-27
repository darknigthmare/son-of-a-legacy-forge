// Archives locales préparées. Pas de modification des statistiques de combat.
'use strict';
const {chromium,webkit,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const target=new URL(process.argv[2]||'http://127.0.0.1:48810/',pathToFileURL(path.resolve('index.html')));
assert((target.protocol==='http:'&&['127.0.0.1','localhost'].includes(target.hostname))||
  (target.protocol==='file:'&&!target.hostname));
const kit=process.argv.includes('--webkit');
async function exercise(browser,mobile){
  const prefix=(kit?'kit-':'')+(mobile?'m-':'')+(target.protocol==='file:'?'file-':'');
  const context=await browser.newContext(mobile?{...devices[kit?'iPhone 13':'Pixel 7'],deviceScaleFactor:1}:{viewport:{width:1440,height:940}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(75000);
  page.setDefaultNavigationTimeout(120000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const act=s=>mobile?page.locator(s).first().tap():page.locator(s).first().click();
  async function shot(n){
    await page.waitForTimeout(330);
    const bad=await page.evaluate(()=>[document.querySelector('main'),...document.querySelectorAll('.modal-card,.quay-post,.quay-report')].filter(e=>e.scrollWidth-e.clientWidth>1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({path:path.join(process.env.LEGACY_FORGE_FOLDER,prefix+n+'.jpg'),quality:92});
    assert.deepEqual(bad,[],n);
  }
  await page.goto(target.href,{waitUntil:'domcontentloaded'});
  await act('.skip-tour');
  const initial=await page.evaluate(()=>{
    const {storage:s,fusion:f,ORIGINS:o}=LF;
    for(const [i,id] of ['root','cross','beacon','harbor','orchard','convoy'].entries()){
      const parents=(i<2?['refuge','concord']:i<4?['dawn','concord']:['refuge','dawn']).map(key=>{
        const hero=f.generateChild(o[0],o[3],{mentor:'zero',discipline:'engineer',event:'rescue'},key);
        hero.legend=true;hero.vows=[key];return f.childAsOrigin(hero);
      });
      const child=f.generateChild(...parents,{},'GERME'+i);
      child.chronicles=['crossroads:'+id];
      if(!s.addOrUpdateHeir(child))throw s.lastError;
    }
    return JSON.parse(s.export());
  });
  await page.reload({waitUntil:'domcontentloaded'});await act('.menu-journal');
  assert.equal(await page.locator('.quay-falls').count(),0);
  await page.evaluate(()=>{
    for(const id of ['orchard','convoy']){
      const hero=LF.storage.data.dynasty.find(h=>LF.quay.routeOf(h)===id);
      if(!LF.quay.record(hero.id,id,true))throw Error(id);
    }
  });
  await page.reload({waitUntil:'domcontentloaded'});
  for(const id of ['root','cross','beacon','harbor','falls','moon']){
    await act('.menu-journal');
    await act('.quay-'+id);
    await shot('depart-'+id);
    await act('.quay-start');
    await page.waitForFunction(()=>legacyForgeApp.activeGame?.route);
    await act('.pause-button');
    await act('.quay-resume');
    console.log(prefix,id,'départ');
    await page.evaluate(fast=>{
      function pilot(g){
        let goal=g.goal;
        if(g.reflected)goal=g.mirror(goal);
        if(g.route==='cross'){
          const lined=Math.abs(goal.y-g.player.y)<g.height*.075;
          goal={x:goal.x+(lined?44:-55),y:goal.y};
        }
        const dx=goal.x-g.player.x,dy=goal.y-g.player.y,d=Math.max(40,Math.hypot(dx,dy));
        g.touchVector={x:dx/d,y:dy/d};
        g.keys.add('KeyJ');
        if(g.enemies.length>=3){g.castAbility('a',true);g.castAbility('b',true);g.castFusion(true);}
      }
      const g=legacyForgeApp.activeGame,update=g.update.bind(g);
      // Les navigateurs logiciels peuvent rendre très peu d’images. La simulation
      // accélérée conserve le pas du moteur sans attendre un rendu entre deux pas.
      g.update=dt=>{
        const n=fast?45:1;
        for(let i=0;i<n&&!g.paused&&!g.ended;i++){
          pilot(g);
          update(n===1?dt:1/60);
        }
      };
    },!process.argv.includes('--real'));
    if(process.argv.includes('--real')){
      await page.waitForFunction(()=>legacyForgeApp.activeGame?.time>.55);
      await shot('combat-'+id);
    }
    await page.waitForSelector('.quay-report',{timeout:150000}).catch(async e=>{
      console.error(await page.evaluate(()=>{const g=legacyForgeApp.activeGame;return [g?.time,g?.total,g?.paused,g?.pauseReason,g?.ended];}));
      throw e;
    });
    await shot('lettre-'+id);
    console.log(prefix,id,await page.locator('.quay-report strong').innerText());
    assert.match(await page.locator('.quay-status').innerText(),/Sceau d’or/);
    if(id==='root'){
      await act('.quay-retry');await act('.pause-button');await act('.quay-quit');
      await act('.modal-cancel');await act('.quay-quit');await act('.modal-confirm');
      await act('.close-journal');
    }else await act('.quay-menu');
    if(id==='moon')await page.reload({waitUntil:'domcontentloaded'});
  }
  const now=await page.evaluate(()=>JSON.parse(LF.storage.export()));
  for(const k of ['dynasty','essence','statistics','activeRun','activeDraft','activeExpedition','settings'])assert.deepEqual(now[k],initial[k]);
  assert.equal(now.progression.unlockedFeatures.filter(k=>k.startsWith('voyage_')).length,12);
  await act('.menu-codex');
  const text=await page.locator('.codex-goals').innerText();
  assert.match(text,/8 \/ 8\s*Clef et lanterne/);
  assert.match(text,/2 \/ 2\s*Destinations du Verger/);
  assert.deepEqual(errors,[]);
  console.log(prefix,'Six missions et Codex validés');
  await context.close();
}
(async()=>{
  const browser=kit?await webkit.launch({headless:true,executablePath:process.env.WEBKIT_PATH||undefined}):
    await chromium.launch({channel:'chrome',headless:true});
  try{
    console.log(browser.version(),target.href);
    if(!process.argv.includes('--mobile'))await exercise(browser,false);
    if(!process.argv.includes('--desktop'))await exercise(browser,true);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
