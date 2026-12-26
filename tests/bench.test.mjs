import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRuntime,plain,makeChild} from './runtime.mjs';

const runtime=()=>createRuntime({arena:true});
function finish(game) {
  while(!game.ended&&game.ticks<=3600)game.advance();
  assert.ok(game.ended);
  return plain(game.result());
}

test('Banc · aucun effet sur le profil, le héros, les sons et les générateurs globaux',()=>{
  const r=runtime(),{LF,localStorage}=r;
  LF.storage.load();
  const hero=makeChild(r),snapshot=plain(hero);
  LF.storage.data.progression.legacy={power:5,vitality:5,resonance:5};
  LF.storage.save();
  const raw=localStorage.getItem(LF.storage.key);
  const memory=plain(LF.storage.data);
  const forbidden=()=>{throw Error('Effet externe interdit');};
  LF.audio=new Proxy({}, {get:forbidden});
  localStorage.setItem=forbidden;
  r.context.addEventListener=forbidden;
  r.context.document.addEventListener=forbidden;
  r.context.setTimeout=forbidden;
  vm.runInContext('Math.random=()=>{throw Error("RNG global")}',r.context);
  const g=new LF.bench.Trial(hero,{wave:12});
  assert.equal(g.legacyRanks.vitality,0);
  assert.ok(finish(g).damage>0);
  assert.deepEqual(plain(hero),snapshot);
  assert.deepEqual(plain(LF.storage.data),memory);
  assert.equal(localStorage.getItem(LF.storage.key),raw);
});

test('Banc · égalité de la vague, des entrées et des PV G1 sur toutes les Fractures',()=>{
  const {LF}=runtime();
  const a=LF.bench.build(0,1),b=LF.bench.build(5,2);
  b.generation=10;
  for(let wave=1;wave<=12;wave++){
    const g=new LF.bench.Trial(a,{wave}),h=new LF.bench.Trial(b,{wave});
    assert.deepEqual(plain(g.spawnQueue),plain(h.spawnQueue));
    h.random();h.drawRandom();h.spawnEnemy('crawler',{mini:true});
    const pick=({x,y,hp,phase,attackTimer})=>({x,y,hp,phase,attackTimer});
    for(const {type} of g.spawnQueue){
      const spawn=game=>type==='boss'?game.spawnBoss():game.spawnEnemy(type);
      assert.deepEqual(pick(spawn(g)),pick(spawn(h)));
    }
    assert.equal(g.decorSeed,h.decorSeed);
  }
  assert.notDeepEqual(plain(new LF.bench.Trial(a,{wave:7}).spawnQueue),
    plain(new LF.bench.Trial(a,{wave:7,seed:'DIFFERENT'}).spawnQueue));
});

test('Banc · les 12 doubles déclenchent la forme puis le second geste, facultatif',()=>{
  const {LF:{bench}}=runtime();
  for(let i=0;i<12;i++){
    const hero=bench.build(i,i);
    const trial=new bench.Trial(hero,{wave:8});
    const single=new bench.Trial(hero,{wave:8,second:false});
    for(let n=0;n<280;n++){trial.advance();single.advance();}
    assert.equal(trial.meter.forms,1);
    assert.equal(trial.meter.second,1);
    assert.equal(single.meter.second,0);
    assert.equal(single.meter.forms,1);
  }
});

test('Banc · les dégâts et soins ignorent le surplus, les cibles uniques et les renvois sont mesurés',()=>{
  const {LF:{bench}}=runtime();
  const g=new bench.Trial(bench.build(0,1),{wave:8});
  const e=g.spawnEnemy('brute');
  const hp=e.hp;
  g.damageEnemy(e,1);
  g.damageEnemy(e,1e6);
  assert.equal(g.meter.damage,hp);
  assert.equal(g.targets.size,1);
  assert.equal(g.meter.impacts,2);
  g.player.hp-=10;g.healPlayer(100);g.healPlayer(10);
  assert.equal(g.meter.healed,10);
  Object.assign(e,{x:g.player.x,y:g.player.y});
  g.spawnEnemyProjectile(e,0,1,1,'#fff');
  g.fusionAura=2;
  g.frostPetals=1;
  g.advance();
  assert.equal(g.meter.blocked,1);
  g.spawnEnemyProjectile(e,0,1,1,'#fff');
  g.advance();
  assert.equal(g.meter.blocked,1);
  assert.ok(g.meter.hurt>0);
  g.spawnEnemyProjectile(e,0,1,1,'#fff');
  g.enemyProjectiles.at(-1).dispelled=true;
  g.advance();
  assert.equal(g.meter.blocked,2);
  assert.equal(g.weather.relics.length,2);
});

test('Banc · deux simulations du même duo LAB1 rendent des résultats identiques',()=>{
  const {LF:{bench}}=runtime();
  const config={seed:'STYX_3',wave:11,style:'hold',second:true};
  const heroes=[bench.build(5,0),bench.build(8,3)];
  const duel=bench.decode(bench.encode(config,heroes));
  assert.deepEqual(plain(duel.config),config);
  for(let i=0;i<2;i++){
    const original=new bench.Trial(heroes[i],config);
    const replay=new bench.Trial(duel.heroes[i],duel.config);
    for(let n=0;n<180;n++){replay.drawRandom();replay.advance();}
    assert.deepEqual(finish(original),finish(replay));
    const result=finish(original);original.advance();
    assert.deepEqual(result,finish(original));
  }
});

test('Banc · tir simple, expiration, défaite et fin de vague',()=>{
  const {LF:{bench}}=runtime();
  const hero=bench.build(0,1);
  const shot=new bench.Trial(hero,{wave:2,style:'basic'});
  const result=finish(shot);
  assert.equal(result.forms,0);assert.ok(result.hits>0);
  assert.equal(result.outcome,'Vague vaincue');
  const lost=new bench.Trial(hero,{wave:12});
  lost.damagePlayer(1e9);
  assert.equal(lost.outcome,'Défaite');
  assert.equal(lost.meter.hurt,lost.player.maxHp);
  const timeout=new bench.Trial(hero,{wave:12});
  timeout.ticks=3599;timeout.advance();
  assert.equal(timeout.outcome,'Temps écoulé');
  assert.equal(timeout.result().time,60);
});

test('Banc · codes incomplets, fiches invalides et paramètres non reproductibles rejetés',()=>{
  const {LF}=runtime(),{bench}=LF;
  for(const rules of [{seed:'abc'},{seed:'A '.repeat(80)},{wave:13},{wave:.5},{style:'x'},{second:1}])
    assert.throws(()=>bench.parameters(rules));
  for(const code of ['SOA1-ABCDE','LAB1-?','LAB1-'+'a'.repeat(330001),'LAB1-'+LF.utils.encodeData({rules:{},pair:['SOA1-no','SOA1-no']})])
    assert.throws(()=>bench.decode(code));
  const hero=bench.build(2,5);
  hero.stats.speed=1e12;
  assert.throws(()=>bench.decode(bench.encode({},[hero,hero])));
});
