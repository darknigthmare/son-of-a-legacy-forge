// Test local des nouvelles commandes dans un profil Chrome éphémère.
'use strict';
const {chromium,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||'http://127.0.0.1:48766/',pathToFileURL(path.resolve('index.html')));
assert((url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname))||
  (url.protocol==='file:'&&!url.hostname));

async function inspect(browser,mobile){
  const context=await browser.newContext(mobile?{...devices['iPhone 13'],deviceScaleFactor:1}:
    {viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(25000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const act=s=>mobile?page.locator(s).first().tap():page.locator(s).first().click();
  const saved=()=>page.evaluate(()=>localStorage.getItem(LF.storage.key));
  await page.goto(url.href);
  await act('.skip-tour');
  const profile=await saved();
  await act('.menu-lab');
  await act('.lab-bench');
  await page.locator('.bench-wave').selectOption('8');
  await act('.bench-start');
  await act('.bench-pause');
  await act('.bench-pause');
  const report=async()=>{
    await act('.bench-fast');
    await page.waitForSelector('.bench-results tbody tr:visible');
    return page.locator('.bench-results tbody tr').allTextContents();
  };
  const rows=await report();
  assert.ok(rows.length>=12);
  await act('.bench-edit');
  assert.deepEqual(await report(),rows);
  assert.equal(await saved(),profile);
  await act('.bench-back');
  await act('.origin-card');
  await act('.origin-card');
  await act('.fusion-next');
  for(const n of [1,2,3])await act('.education-group:nth-child('+n+') .education-card');
  await act('.education-forge');
  await page.waitForSelector('.pure-reveal');
  await act('button[data-pose=legend]');
  assert.equal(await page.locator('button[data-pose=legend]').getAttribute('aria-pressed'),'true');
  await act('.start-run');
  await page.waitForFunction(()=>legacyForgeApp.activeGame?.wave===1);
  assert.equal(await page.evaluate(()=>legacyForgeApp.activeGame.reducedMotion),!mobile);
  const targets=mobile?await page.evaluate(()=>Object.fromEntries(['a','b','fusion'].map(key=>{
    const rect=document.querySelector('[data-action="'+key+'"]').getBoundingClientRect();
    return [key,[rect.left+rect.width/2,rect.top+rect.height/2]];
  }))):null;
  const power=(name,key)=>mobile?page.touchscreen.tap(...targets[name]):page.keyboard.press(key);
  await power('b','2');
  await power('a','1');
  await power('fusion','r');
  const debug=()=>page.evaluate(()=>{
    const g=legacyForgeApp.activeGame;
    return [g.wave,g.waveActive,g.time,g.paused,g.pureCast?.age,g.player.cooldowns,g.abilityUses,g.metamorph];
  });
  console.log('Fusion',await debug());
  await page.waitForFunction(()=>LF.pure.canRecast(legacyForgeApp.activeGame),null,{timeout:8000}).catch(async e=>{
    console.error('État',await debug(),errors);throw e;
  });
  await power('fusion','r');
  const state=await page.evaluate(()=>{
    const g=legacyForgeApp.activeGame;
    return [g.metamorph.active,g.pureCast?.spent,g.abilityUses.fusion];
  });
  assert.deepEqual(state,[true,true,1]);
  if(mobile){
    const cdp=await context.newCDPSession(page);
    const point=async(s,id,dx=0)=>{
      const b=await page.locator(s).boundingBox();
      return {id,x:b.x+b.width/2+dx,y:b.y+b.height/2};
    };
    const stick=await point('.touch-stick',1,22);
    const fire=await point('[data-action=basic]',2);
    const touches=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touches('touchStart',[stick]);
    await touches('touchStart',[stick,fire]);
    const input=()=>page.evaluate(()=>{
      const g=legacyForgeApp.activeGame;
      return [g.touchVector.x>.1,g.touchBasic];
    });
    assert.deepEqual(await input(),[true,true]);
    await touches('touchCancel',[]);
    assert.deepEqual(await input(),[false,false]);
    for(const [width,height] of [[844,390],[1152,648],[390,664]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>{
        const g=legacyForgeApp.activeGame,css=g.canvas.getBoundingClientRect().width*devicePixelRatio;
        return g.width===1280&&g.height===720&&g.canvas.width===(css<=800?800:css<=1024?1024:1280);
      });
    }
  }
  await act('.pause-button');
  await act('.return-menu');
  await act('.modal-confirm');
  await page.waitForSelector('.menu-lab');
  assert.equal(await saved(),profile);
  assert.deepEqual(errors,[]);
  console.log(mobile?'Tactile et deux doigts':'Clavier et mouvements réduits',state,rows.length,'mesures, profil intact');
  await context.close();
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{console.log(browser.version(),url.href);if(!process.argv.includes('--mobile'))await inspect(browser,false);await inspect(browser,true);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
