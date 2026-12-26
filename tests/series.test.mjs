import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRuntime,plain,makeChild} from './runtime.mjs';

const runtime=()=>createRuntime({arena:true});
const options={count:3,doubles:false};
const config={wave:8,seed:'CENDRE',style:'orbit',second:true};
function finish(series){
  for(let n=0;!series.ranking&&n<series.total*3600;n++)series.advance();
  assert.equal(series.completed,series.total);
  assert.ok(series.ranking);
  return series;
}

test('Séries · un duel isolé reproduit chaque graine, quel que soit l’ordre des sujets',()=>{
  const {LF:{bench}}=runtime();
  const pair=[bench.build(1,2),bench.build(3,3)];
  const first=finish(new bench.Series(pair,config,options));
  const reversed=finish(new bench.Series([...pair].reverse(),config,options));
  assert.equal(first.seeds[0],config.seed);
  assert.equal(new Set(first.seeds).size,3);
  assert.deepEqual(plain(first.rows),plain(reversed.rows).reverse());
  for(const [i,seed] of first.seeds.entries()){
    const trial=new bench.Trial(pair[0],{...config,seed},{width:640,height:360,getContext:()=>({setTransform(){}})});
    while(!trial.ended){trial.drawRandom();trial.advance();}
    assert.deepEqual(plain(trial.result()),plain(first.rows[0][i]));
  }
});

test('Séries · les douze doubles rejoignent le classement, égalités et moyennes comprises',()=>{
  const {LF:{bench}}=runtime();
  const hero=bench.build(0,0);
  const series=finish(new bench.Series([hero,hero],{wave:1,seed:'ABCDEFGHIJKL'},{count:3,doubles:true}));
  assert.equal(series.completed,42);
  assert.equal(series.ranking.length,14);
  assert.equal(series.ranking[0].rank,1);
  assert.equal(new Set(series.subjects.map(s=>s.label)).size,14);
  assert.equal(series.subjects[0].rank,series.subjects[1].rank);
  assert.equal(series.subjects[0].rank,series.subjects[2].rank);
  for(const [n,s] of series.ranking.entries()){
    assert.ok(n===0||series.ranking[n-1].wins>=s.wins);
    assert.equal(s.wins+s.losses+s.expired,3);
    const ordered=s.results.filter(r=>r.outcome==='Vague vaincue').map(r=>r.time).sort((a,b)=>a-b);
    if(ordered.length===3)assert.equal(s.median,ordered[1]);
    assert.equal(s.averages.hurt,Math.round(s.results.reduce((sum,r)=>sum+r.hurt,0)/3*10)/10);
    assert.ok(s.life>=0&&s.life<=100);
  }
  const hash=series.csv();
  series.advance();
  assert.equal(hash,series.csv());
});

test('Séries · le code LAB2 garde les équipements, exclut les historiques et ne modifie pas la campagne',()=>{
  const r=runtime(),{LF,localStorage}=r;
  const {bench,storage}=LF;
  storage.load();
  const a=makeChild(r),b=makeChild(r);
  a.gear='boots';b.gear='fang';
  a.runHistory=[{secret:'HISTORIQUE'}];
  const heroes=[a,b],before=plain(heroes);
  const code=bench.encode(config,heroes,options);
  assert.match(code,/^LAB2-/);
  const imported=bench.decode(code);
  assert.deepEqual(plain(imported.series),options);
  assert.deepEqual(plain(imported.config),config);
  assert.deepEqual(plain(imported.heroes.map(h=>h.gear)),['boots','fang']);
  assert.equal(imported.heroes[0].runHistory.length,0);
  const snapshot=plain(storage.data);
  const forbidden=()=>{throw Error('Effet externe interdit');};
  localStorage.setItem=forbidden;
  r.context.setTimeout=forbidden;
  LF.audio=new Proxy({}, {get:forbidden});
  vm.runInContext('Math.random=()=>{throw Error("RNG global")}',r.context);
  const original=finish(new bench.Series(heroes,config,options));
  const rerun=finish(new bench.Series(imported.heroes,imported.config,imported.series));
  assert.equal(rerun.csv(),original.csv());
  assert.deepEqual(plain(heroes),before);
  assert.deepEqual(plain(storage.data),snapshot);
});

test('Séries · configuration bornée, même début de série et refus des faux bilans',()=>{
  const {LF:{bench,utils}}=runtime();
  const pair=[bench.build(1,1),bench.build(0,3)];
  const run=count=>new bench.Series(pair,config,{...options,count});
  const large=run(10),small=run(5);
  assert.deepEqual(plain(small.seeds),plain(large.seeds.slice(0,5)));
  assert.equal(new Set(large.seeds).size,10);
  assert.ok(large.seeds.every(seed=>/^[A-Z0-9_-]{1,12}$/.test(seed)));
  assert.throws(()=>large.csv());
  assert.throws(()=>new bench.Series([pair[0]],config,options));
  const packet=utils.decodeData(bench.encode(config,pair,options).slice(5));
  for(const series of [undefined,{}, {count:11,doubles:true},{count:'3',doubles:false},{count:5,doubles:'false'}]){
    assert.throws(()=>bench.decode('LAB2-'+utils.encodeData({...packet,series})));
    assert.throws(()=>new bench.Series(pair,config,series));
  }
  const parsed=bench.decode('LAB2-'+utils.encodeData({...packet,ranking:[42]}));
  assert.equal(parsed.ranking,undefined);
  const code1=bench.encode(config,pair);
  assert.equal(bench.decode(code1).series,undefined);
  assert.throws(()=>bench.decode(code1.replace('LAB1','LAB2')));
});

test('Séries · pas de victoire fictive ni de médiane en cas d’échec, export protégé',()=>{
  const {LF:{bench}}=runtime();
  const hero=bench.build(1,4);
  hero.name='=1+1';
  const series=new bench.Series([hero,hero],{seed:'-ABC'},options);
  for(let i=0;i<series.total;i++){
    series.advance();
    if(i%2===0)series.current.damagePlayer(1e8);
    else series.current.ticks=3599;
    series.advance();
  }
  assert.ok(series.ranking.every(s=>s.wins===0&&s.median===null&&s.best===null&&s.worst===null));
  assert.equal(series.subjects[0].losses,3);
  assert.equal(series.subjects[1].expired,3);
  assert.equal(series.subjects[1].rank,1);
  const exportText=series.csv();
  assert.equal(exportText.trimEnd().split('\r\n').length,7);
  assert.match(exportText,/"'=1\+1"/);
  assert.match(exportText,/"'-ABC"/);
});

test('Séries · la consommation de hasard du héros ne change pas le saut du Progéniteur',()=>{
  const {LF:{bench}}=runtime();
  const first=new bench.Trial(bench.build(0,1),{wave:12});
  const other=new bench.Trial(bench.build(4,5),{wave:12});
  for(let i=0;i<31;i++)other.random();
  const jump=g=>{
    const boss=g.spawnBoss();
    boss.teleportTimer=0;
    g.updateBoss(boss,1/60,1);
    return [boss.x,boss.y];
  };
  assert.deepEqual(jump(first),jump(other));
});
