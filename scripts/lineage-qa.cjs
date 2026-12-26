// Chrome éphémère. Le profil de test reçoit une Légende avec ses traces
// pour isoler le défi du miroir. Aucun bonus de puissance ni de PV.
'use strict';
const {chromium,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=new URL(process.argv[2]||'http://127.0.0.1:48761/');
assert(['127.0.0.1','localhost'].includes(url.hostname)&&url.protocol==='http:');

async function create(browser,mobile){
  const context=await browser.newContext(mobile?{...devices['iPhone 13'],deviceScaleFactor:1}:{viewport:{width:1440,height:900}});
  const page=await context.newPage();
  const errors=[];
  page.on('requestfailed',request=>console.log('Requête échouée',request.url(),request.failure()?.errorText));
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const act=async s=>mobile?page.locator(s).first().tap():page.locator(s).first().click();
  const snap=async n=>{
    await page.waitForTimeout(360);
    const dimensions=await page.evaluate(()=>[innerWidth,innerHeight,document.querySelector('main').scrollWidth,document.querySelector('main').clientWidth]);
    console.log(n,dimensions);
    assert.ok(dimensions[2]<=dimensions[3]+1);
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({path:path.join(process.env.LEGACY_FORGE_FOLDER,n+'.jpg'),quality:90});
  };
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem(LF.storage.key)));
  await page.goto(url.href);
  await page.waitForSelector('.start',{timeout:15000}).catch(async error=>{
    console.error('Échec de démarrage',page.url(),await page.locator('body').innerText(),errors);
    throw error;
  });
  return {page,context,act,snap,save,errors};
}
async function desktop(browser){
const {context,page,act,snap,save,errors}=await create(browser,false);
await act('.skip-tour');await snap('menu13');await act('.menu-journal');await snap('book13');
await act('.journal-next');assert.equal(await page.locator('.reverse-locked').count(),1);await snap('locked13');await act('.close-journal');
await page.evaluate(()=>{
 const {fusion,storage,ORIGINS}=LF;
 const hero=fusion.generateChild(ORIGINS[0],ORIGINS[3],{mentor:'zero',discipline:'engineer',event:'rescue'},'INVERSE');
 hero.legend=true;hero.victories=1;hero.memories=['glass','hand','breath'];hero.chronicles=['names:leave','unique:keep'];
 if(!storage.addOrUpdateHeir(hero))throw storage.lastError;
 legacyForgeApp.showMenu()
});
await act('.menu-continue');await act('.origin-card:nth-child(2)');await act('.fusion-next');for(const i of [1,2,3])await act('.education-group:nth-child('+i+') .education-card');await act('.education-forge');
await act('.pose-controls [data-pose="ascended"]');
await snap('ascend13');
await act('.start-run');await page.waitForFunction(()=>legacyForgeApp.activeGame?.wave===1);await page.evaluate(()=>legacyForgeApp.activeGame.gainXp(100));await snap('gift13');await act('.cycle-memory');await act('.memory-card');
assert.equal(await page.evaluate(()=>legacyForgeApp.activeGame.memoryEquipped),'hand');await page.keyboard.press('Escape');await act('.return-menu');await act('.modal-confirm');const initial=await save();
await act('.menu-reverse');await page.locator('.choose-gift').selectOption('fusion');await snap('mirror13');
await act('.reverse-start');await page.waitForFunction(()=>legacyForgeApp.activeGame?.waveActive);await page.keyboard.press('Escape');await act('.resume');await snap('reflect13');
await page.mouse.move(1,1);await page.keyboard.down('j');
for(let i=0;i<80;i++){
 const state=await page.evaluate(()=>{
  const g=legacyForgeApp.activeGame;if(!g||g.ended)return 'end';
  for(let n=0;n<60&&!g.ended;n++){
    if(g.waveActive){
      if(g.cleared>0){const {x,y}=g.player;g.touchVector={x:Math.sign(g.width/2-x)*+(Math.abs(x-g.width/2)>5),y:Math.sign(g.height/2-y)*+(Math.abs(y-g.height/2)>5)}}
      g.castAbility('a',true);g.castAbility('b',true);g.castFusion(true);
    }
    g.update(1/60);g.runTime+=1/60;
  }
  return [g.cleared,g.player.hp,g.clone?.hp,g.transmitted,g.stats.kills,g.boss?.hp]
 });if(i%5===0)console.log(i,state);
 if(state==='end')break;
 if(state[0]===1&&state[2]&&i%8===0)await snap('protect13');
 if(state[0]===2&&state[3]&&i%2===0)await snap('null13');
}
await page.keyboard.up('j');await page.waitForSelector('.reverse-result');await snap('epilogue13');
const after=await save();for(const key of ['dynasty','essence','statistics','activeDraft','activeRun'])assert.deepEqual(after[key],initial[key]);
console.log(after.progression.reverse,errors);assert.equal(after.progression.reverse.wins,1);await page.reload();await act('.menu-reverse');await act('.reverse-start');await page.keyboard.press('Escape');await act('.abandon');await act('.modal-confirm');await page.waitForSelector('.reverse-result');assert.deepEqual((await save()).progression.reverse,after.progression.reverse);assert.deepEqual(errors,[]);
await context.close();
}
async function mobile(browser){
const {context,page,act,snap,save,errors}=await create(browser,true);
await act('.skip-tour');await snap('phone13');await act('.menu-journal');await snap('mbook13');await act('.journal-next');await snap('mlocked13');await act('.close-journal');await act('.menu-new');await act('.origin-card');await act('.origin-card:nth-child(2)');await act('.fusion-next');for(const i of [1,2,3])await act('.education-group:nth-child('+i+') .education-card');await act('.education-forge');await act('.start-run');await page.waitForFunction(()=>legacyForgeApp?.activeGame?.wave===1);
await page.evaluate(()=>LF.story.decide(legacyForgeApp.activeGame,0,()=>{}));await snap('mstory13');await act('[data-choice="leave"]');assert.deepEqual((await save()).activeRun.chronicles,['names:leave']);await page.reload();await act('.menu-continue');
await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{let game=legacyForgeApp.activeGame;game.child.generation=2;LF.story.decide(game,1,()=>{})});await snap('lstory13');await act('[data-choice="loss"]');await act('.pause-button');await act('.abandon');await act('.modal-confirm');await act('.result-actions .menu');
await act('.menu-journal');await snap('lbook13');console.log((await save()).dynasty[0].chronicles,errors);assert.deepEqual((await save()).dynasty[0].chronicles,['names:leave','forgotten:loss']);assert.deepEqual(errors,[]);
await context.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    console.log('Chrome',browser.version());
    if(!process.argv.includes('--mobile'))await desktop(browser);
    if(!process.argv.includes('--desktop'))await mobile(browser);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
