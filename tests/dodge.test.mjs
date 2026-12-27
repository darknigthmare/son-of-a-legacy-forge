import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,plain} from './runtime.mjs';

function replay(bench,hero,config){
  const g=new bench.Trial(hero,config);
  while(!g.ended)g.advance();
  const clip=new bench.Replay(hero,config,g.result());
  while(!clip.ready)clip.advance();
  return clip;
}
function start(bench,clip,tick){
  const g=new bench.Dodge(clip,tick);
  while(!g.manual)g.prepare();
  return g;
}
function finish(g){
  for(let i=0;i<180&&!g.done;i++)g.advance();
  assert.ok(g.done);
  return g.compare();
}

test('Exercice · état de départ vérifié, effets intacts et recharge du pilote conservée',()=>{
  const {LF:{bench}}=createRuntime({arena:true});
  const clip=replay(bench,bench.build(0,1),{wave:8});
  const a=start(bench,clip);
  assert.equal(a.ticks,225);
  assert.ok(a.enemies[0].statuses.burn.time>0);
  assert.deepEqual(plain(a.enemies[0].statuses),plain(clip.at(225).enemies[0].statuses));
  assert.deepEqual(plain(a.player),plain(clip.at(225).player));
  assert.equal(a.movementVector().len,0);
  const end=start(bench,clip,clip.end-1);
  assert.ok(end.player.dashCooldown>0);
  end.dash();
  assert.ok(end.player.dashTimer<=0);
  const report=finish(end);
  assert.equal(report.hit.kind,'Onde de choc');
  assert.equal(report.delta,0);
  assert.equal(report.pilotHurt,report.hurt);
  end.advance();
  assert.equal(end.ticks,clip.end);
});

test('Exercice · esquive du tir de Null au clavier et au stick, sans modifier la campagne ni le duel',()=>{
  const {LF,localStorage,context}=createRuntime({arena:true});
  LF.storage.load();
  const {bench}=LF,hero=bench.build(0,1),config={wave:4,style:'hold'};
  const clip=replay(bench,hero,config);
  const before=plain({save:LF.storage.data,hero,original:clip.game.result(),frames:clip.frames});
  const forbidden=()=>{throw Error('Effet externe interdit');};
  localStorage.setItem=forbidden;
  LF.audio=new Proxy({}, {get:forbidden});
  context.addEventListener=context.setTimeout=forbidden;
  assert.equal(clip.start,0);
  const untouched=finish(start(bench,clip));
  assert.deepEqual(plain(untouched.hit),plain(clip.hit));
  assert.equal(untouched.delta,0);
  const results=[];
  for(const key of [true,false]){
    const g=start(bench,clip,clip.end-15);
    if(key)g.keys.add('ArrowRight');
    else g.touchVector.x=1;
    g.dash();
    assert.equal(g.player.dashDir.x,1);
    const report=finish(g);
    assert.ok(report.delta>9);
    assert.equal(report.hit,null);
    assert.equal(report.hurt,0);
    assert.equal(report.hp,g.player.maxHp);
    results.push(report);
  }
  assert.deepEqual(results[0],results[1]);
  assert.deepEqual(plain({save:LF.storage.data,hero,original:clip.game.result(),frames:clip.frames}),before);
});

test('Exercice · une blessure fatale évitable sur la vague 12, sans créditer les coups antérieurs',()=>{
  const {LF:{bench}}=createRuntime({arena:true});
  const clip=replay(bench,bench.build(4,5),{wave:12,style:'hold'});
  assert.equal(clip.hit.after,0);
  const g=start(bench,clip);
  assert.ok(g.lastHit.tick<=g.start);
  g.keys.add('ArrowRight');
  g.dash();
  const report=finish(g);
  assert.equal(report.pilot,0);
  assert.equal(report.hit,null);
  assert.equal(report.hurt,0);
  assert.ok(report.hp>50);
  assert.equal(report.hp,report.delta);
});

test('Exercice · préparation requise, départ cohérent et fin bornée',()=>{
  const {LF:{bench}}=createRuntime({arena:true});
  const clip=replay(bench,bench.build(0,1),{wave:4,style:'hold'});
  for(const bad of [NaN,-1,.1,clip.end,clip.end+1])assert.throws(()=>new bench.Dodge(clip,bad));
  const game=new bench.Dodge(clip);
  assert.throws(()=>game.compare());
  game.advance();
  assert.equal(game.ticks,0);
  game.prepare();
  assert.throws(()=>game.compare());
  game.end(false);
  assert.equal(game.done,true);
  clip.frames[0].player.hp=0;
  assert.throws(()=>start(bench,clip),/situation initiale/);
  clip.ready=false;
  assert.throws(()=>new bench.Dodge(clip));
});
