import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, intoRuntime, plain } from './runtime.mjs';

test('le passage au schéma 7 conserve le profil 1.5 et interdit une réécriture concurrente',()=>{
  const rt=createRuntime({arena:true}),{LF,localStorage}=rt;
  LF.storage.load();
  const legend=LF.storage.completeRun(makeChild(rt,'ARCHIVE'),makeResult(rt,{victory:true}));
  const run=new LF.LostGame(makeCanvas(),legend,emptyHud(),{
    onCheckpoint:point=>assert.ok(LF.storage.setExpedition(point))
  });
  run.start();run.startWave();run.stop();
  const parentA=LF.fusion.childAsOrigin(legend),parentB=LF.ORIGINS[1];
  const child=LF.fusion.generateChild(parentA,parentB,{},'CONTINUITE');
  assert.ok(LF.storage.setDraft(intoRuntime(rt,{mode:'campaign',step:'game',child,parentA,parentB,education:child.education})));
  const game=new LF.ArenaGame(makeCanvas(),child,emptyHud(),{
    onCheckpoint:point=>assert.ok(LF.storage.setActiveRun(point))
  });
  game.start();game.startWave();game.stop();
  const old=plain(LF.storage.data);
  old.version='1.5.0';old.schemaVersion=5;
  delete old.activeRun.weaknessLeft;
  delete old.activeExpedition.weaknessLeft;
  delete old.activeDraft.child.gear;
  localStorage.setItem(LF.storage.key,JSON.stringify(old));
  const other=createRuntime({arena:true,localStorage}).LF.storage;
  other.load();
  const profile=plain(LF.storage.load());
  assert.equal(profile.schemaVersion,7);
  assert.equal(LF.storage.lastWarnings.length,0);
  assert.equal(LF.storage.readOnly,false);
  for (const key of ['dynasty','essence','activeRun','activeDraft','activeExpedition','statistics','progression','settings'])
    assert.deepEqual(profile[key],old[key],key);
  assert.ok(LF.storage.save());
  const raw=localStorage.getItem(LF.storage.key);
  assert.equal(other.save(),false);
  assert.equal(other.lastError.code,'STALE_SAVE');
  assert.equal(localStorage.getItem(LF.storage.key),raw);
});

test('la pose blessée laisse toujours la priorité au signal et au départ de la salve',()=>{
  const rt=createRuntime({arena:true}),{LF}=rt;
  const game=new LF.ArenaGame(makeCanvas(),makeChild(rt),emptyHud(),{});
  const boss=game.spawnBoss();
  assert.equal(game.bossPose(boss),-1);
  game.damageEnemy(boss,boss.maxHp*.1,'fire','projectile',true);
  assert.equal(game.bossPose(boss),'wound');
  game.time+=.3;
  boss.hp=boss.maxHp/2;
  assert.equal(game.bossPose(boss),'fierce');
  boss.exposed=.8;
  assert.equal(game.bossPose(boss),'wound');
  boss.attackTimer=.2;
  assert.equal(game.bossPose(boss),0);
  boss.attackTimer=2;boss.attackPose=.69;
  assert.equal(game.bossPose(boss),1);
  game.reducedMotion=true;
  boss.exposed=0;boss.attackPose=0;boss.recoilUntil=100;
  assert.equal(game.bossPose(boss),'fierce');
});

test('les six veilleurs respectent les réglages et restent sans effet sur la simulation',()=>{
  const rt=createRuntime({arena:true}),{LF}=rt;
  const calls=[];
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{
    get:(obj,key)=>obj[key]??(()=>{})
  });
  LF.storage.load();
  const game=new LF.ArenaGame(makeCanvas(),makeChild(rt),emptyHud(),{});
  LF.art={watcher:(_,i,frame)=>calls.push([i,frame])};
  for(let i=0;i<6;i++){
    game.realmIndex=i%3;game.callbacks.expansion=i>2;
    game.wave=1;game.waveActive=false;
    LF.weather.update(game,.05);
    const before=plain(game.exportCheckpoint());
    LF.weather.draw(game,ctx);
    assert.deepEqual(plain(game.exportCheckpoint()),before);
  }
  assert.deepEqual(calls.map(c=>c[0]),[0,1,2,3,4,5]);
  game.reducedMotion=true;
  LF.weather.draw(game,ctx);
  assert.deepEqual(calls.at(-1),[5,false]);
  game.reducedMotion=false;
  game.quality='low';
  LF.weather.draw(game,ctx);
  game.quality='high';
  LF.storage.data.settings.highContrast=true;
  LF.weather.draw(game,ctx);
  assert.equal(calls.length,7);
});
