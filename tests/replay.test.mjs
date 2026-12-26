import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRuntime,plain} from './runtime.mjs';

const runtime=()=>createRuntime({arena:true});
function duel(bench,hero,config) {
  const trial=new bench.Trial(hero,config);
  while(!trial.ended)trial.advance();
  return trial.result();
}
function prepare(clip) {
  for(let n=0;!clip.ready&&n<=3600;n++)clip.advance();
  assert.ok(clip.ready);
  return clip;
}

test('Ralenti · les protections et les soins ne remplacent pas le dernier coup réellement reçu',()=>{
  const {LF:{bench}}=runtime();
  const g=new bench.Trial(bench.build(0,0),{wave:8}),e=g.spawnEnemy('brute');
  g.player.shieldReady=true;
  g.damagePlayer(25,e);
  assert.equal(g.lastHit,null);
  g.player.invuln=0;
  g.damagePlayer(25,e);
  const saved=plain(g.lastHit);
  assert.equal(saved.kind,'Contact');
  assert.equal(saved.enemyId,e.id);
  assert.equal(saved.before-saved.after,g.meter.hurt);
  g.healPlayer(100);
  g.damagePlayer(500,e);
  assert.deepEqual(plain(g.lastHit),saved);
  g.player.invuln=0;
  g.player.dashTimer=.4;
  g.damagePlayer(900,e);
  assert.deepEqual(plain(g.lastHit),saved);
  g.player.dashTimer=0;
  g.player.phaseChance=0;
  g.damagePlayer(900,e);
  assert.equal(g.lastHit.after,0);
  assert.equal(g.lastHit.before,g.player.maxHp);
});

test('Ralenti · trois secondes à 60 Hz avant l’onde de la Gueule, sans toucher au bilan ni à la campagne',()=>{
  const r=runtime(),{LF,localStorage}=r;
  LF.storage.load();
  const {bench}=LF,hero=bench.build(0,1),config={seed:'PRISME',wave:8};
  const result=duel(bench,hero,config);
  const snapshot=plain({hero,result,save:LF.storage.data});
  const fail=()=>{throw Error('Effet externe interdit');};
  localStorage.setItem=fail;
  LF.audio=new Proxy({}, {get:fail});
  r.context.setTimeout=fail;
  r.context.addEventListener=fail;
  r.context.document.addEventListener=fail;
  vm.runInContext('Math.random=()=>{throw Error("RNG global")}',r.context);
  const clip=new bench.Replay(hero,config,result);
  assert.throws(()=>clip.at(clip.start));
  prepare(clip);
  assert.equal(clip.hit.kind,'Onde de choc');
  assert.equal(clip.hit.enemy,LF.REALMS[1].boss.name);
  assert.equal(clip.end,405);
  assert.equal(clip.start,225);
  assert.equal(clip.frames.length,181);
  assert.equal(clip.at(clip.end).player.hp,result.lastHit.after);
  assert.ok(clip.game.ticks>clip.end);
  const times=Array.from(clip.frames,f=>f.tick);
  assert.deepEqual(times,Array.from({length:181},(_,i)=>225+i));
  assert.throws(()=>clip.at(clip.start-.1));
  assert.throws(()=>clip.at(clip.end+1));
  const then=plain(clip.at(clip.start).player);
  clip.advance();
  assert.deepEqual(plain(clip.at(clip.start).player),then);
  assert.deepEqual(plain({hero,result,save:LF.storage.data}),snapshot);
});

test('Ralenti · un impact précoce commence à zéro et suit exactement le projectile de Null',()=>{
  const {LF:{bench}}=runtime(),hero=bench.build(0,1),config={wave:4,style:'hold'};
  const result=duel(bench,hero,config);
  const clip=prepare(new bench.Replay(hero,config,result));
  assert.equal(clip.start,0);
  assert.equal(clip.at(0).player.hp,clip.at(0).player.maxHp);
  assert.equal(clip.frames.length,clip.end+1);
  assert.equal(clip.hit.kind,'Projectile');
  assert.ok(clip.at(clip.end-1).enemyProjectiles.some(p=>p.benchId===clip.hit.shotId));
  assert.ok(!clip.at(clip.end).enemyProjectiles.some(p=>p.benchId===clip.hit.shotId));
  assert.ok(clip.at(clip.end-1).enemies.some(e=>e.id===clip.hit.enemyId));
});

test('Ralenti · coup fatal et restauration exacte après import du duo LAB1',()=>{
  const {LF:{bench}}=runtime(),hero=bench.build(4,5),config={wave:12,style:'hold'};
  const result=duel(bench,hero,config);
  assert.equal(result.outcome,'Défaite');
  const received=bench.decode(bench.encode(config,[hero,hero]));
  const clip=prepare(new bench.Replay(received.heroes[0],received.config,result));
  assert.equal(clip.hit.after,0);
  assert.equal(clip.at(clip.end).ended,true);
  assert.equal(clip.at(clip.end).player.hp,0);
  assert.equal(clip.end,clip.game.ticks);
  assert.deepEqual(plain(clip.game.result()),plain(result));
});

test('Ralenti · série LAB2 reproductible par graine et relevé CSV complet',()=>{
  const {LF:{bench}}=runtime(),pair=[bench.build(0,1),bench.build(4,5)];
  const packet=bench.decode(bench.encode({wave:4},pair,{count:3,doubles:false}));
  const series=new bench.Series(packet.heroes,packet.config,packet.series);
  while(!series.ranking)series.advance();
  const csv=series.csv();
  assert.match(csv,/Dernier coup \(pas de 1\/60 s\)/);
  assert.match(csv,/GARDIEN NULL/);
  const row=series.rows[0][1];
  assert.ok(row.lastHit);
  const clip=prepare(new bench.Replay(pair[0],{...packet.config,seed:series.seeds[1]},row));
  assert.deepEqual(plain(clip.game.result()),plain(row));
  assert.equal(series.csv(),csv);
});

test('Ralenti · ne jamais fabriquer un impact ni afficher une relecture incohérente',()=>{
  const {LF:{bench}}=runtime(),hero=bench.build(0,1);
  const clean=duel(bench,hero,{wave:1});
  assert.equal(clean.lastHit,null);
  assert.throws(()=>new bench.Replay(hero,{wave:1},clean),/Aucun impact/);
  for(const tick of [-1,0,1.5,3601])assert.throws(()=>new bench.Replay(hero,{}, {lastHit:{tick}}));
  const result=duel(bench,hero,{wave:4});
  const invalid=new bench.Replay(hero,{wave:4},{...result,hurt:0});
  assert.throws(()=>prepare(invalid),/reproduit/);
  assert.equal(invalid.ready,false);
  assert.throws(()=>invalid.at(invalid.end));
});
