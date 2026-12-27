// Profils jetables, distribution locale ou fichier autonome.
'use strict';
const {chromium,webkit,devices}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const target=new URL(process.argv[2]||'http://127.0.0.1:48811/',pathToFileURL(path.resolve('index.html')));
assert((target.protocol==='http:'&&['127.0.0.1','localhost'].includes(target.hostname))||
  (target.protocol==='file:'&&!target.hostname));
const kit=process.argv.includes('--webkit');
async function exercise(browser,mobile){
  const context=await browser.newContext(mobile?{...devices['iPhone 13'],deviceScaleFactor:1}:{viewport:{width:1440,height:940}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(60000);
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const first=s=>page.locator(s).first();
  const act=s=>mobile?first(s).tap():first(s).click();
  const select=(s,v)=>first(s).selectOption(v);
  const saved=()=>page.evaluate(()=>localStorage.getItem(LF.storage.key));
  const take=async()=>{await act('.bench-take:enabled');await page.waitForSelector('.bench-dash:visible');};
  async function check(name){
    await page.waitForTimeout(330);
    const panel=await first('.bench-review').evaluate(e=>({w:e.scrollWidth-e.clientWidth,h:e.scrollHeight-e.clientHeight}));
    assert.ok(panel.w<=1,name+' déborde de '+panel.w);
    if(process.env.LEGACY_FORGE_FOLDER)await page.screenshot({path:path.join(process.env.LEGACY_FORGE_FOLDER,(kit?'kit-':'')+(mobile?'m-':'')+name+'.jpg'),quality:92});
    console.log(name,panel);
  }
  await page.goto(target.href,{waitUntil:'domcontentloaded'});
  await act('.skip-tour');
  const initial=await saved();
  await act('.menu-lab');
  await act('.lab-bench');
  await select('.bench-wave','4');
  await select('.bench-style','hold');
  await act('.bench-fast');
  await act('.bench-highlights .bench-impact');
  await page.waitForSelector('.bench-take:enabled');
  await first('.bench-seek').press('End');
  await first('.bench-seek').press('ArrowLeft');
  assert.equal(await first('.bench-seek').inputValue(),'122');
  await take();
  if(mobile)await act('.bench-dash');
  else await page.keyboard.press('Space');
  await page.waitForSelector('.bench-pad[hidden]',{state:'attached'});
  assert.match(await first('.bench-practice strong').innerText(),/9,6 PV de plus/);
  assert.match(await first('.bench-lesson').innerText(),/Aucune blessure/);
  await check('dodge-result');
  await act('.bench-again');
  await act('.bench-wait');
  await page.waitForSelector('.bench-pad[hidden]',{state:'attached'});
  assert.match(await first('.bench-practice strong').innerText(),/Même réserve/);
  assert.match(await first('.bench-lesson').innerText(),/Projectile/);
  await act('.bench-rewind');
  assert.equal(await first('.bench-seek').inputValue(),'122');
  await act('.bench-close');
  await act('.bench-edit');
  await select('.bench-wave','8');
  await select('.bench-style','orbit');
  await select('.bench-count','3');
  await act('.bench-series');
  await page.waitForSelector('.bench-report:visible');
  // La colonne des dégâts est masquée en portrait et visible en paysage.
  const board=await first('.bench-board').textContent();
  await act('.bench-split .bench-impact');
  await page.waitForSelector('.bench-take:enabled');
  await first('.bench-seek').press('Home');
  await select('.bench-rate','0.5');
  await take();
  if(mobile){
    await check('dodge-portrait');
    await page.setViewportSize({width:844,height:390});
    await check('dodge-landscape');
    if(!kit){
      const cdp=await context.newCDPSession(page);
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      const stick=await first('.bench-pad .touch-stick').boundingBox();
      const dash=await first('.bench-dash').boundingBox();
      const a={x:stick.x+stick.width*.86,y:stick.y+stick.height/2,id:1};
      const b={x:dash.x+dash.width/2,y:dash.y+dash.height/2,id:2};
      await touch('touchStart',[a]);
      await touch('touchStart',[a,b]);
      assert.match(await first('.bench-pad .touch-stick div').getAttribute('style'),/translate/);
      await touch('touchEnd',[]);
    }else await act('.bench-dash');
  }else await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(()=>document.querySelector('.bench-wait')?.textContent==='Pause');
  await page.waitForTimeout(400);
  await act('.bench-wait');
  if(!mobile)await page.keyboard.up('ArrowLeft');
  const paused=await first('.bench-coordinates span').innerText();
  await check('dodge');
  assert.equal(await first('.bench-coordinates span').innerText(),paused);
  await act('.bench-wait');
  await page.waitForSelector('.bench-pad[hidden]',{state:'attached'});
  await page.keyboard.press('Escape');
  await page.waitForSelector('.bench-take:visible');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.bench-report:visible');
  assert.equal(await first('.bench-board').textContent(),board);
  assert.equal(await saved(),initial);
  assert.deepEqual(errors,[]);
  console.log(mobile?'Tactile':'Clavier','· Null +9,6 PV · recharge, relance, pause et classement vérifiés');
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
