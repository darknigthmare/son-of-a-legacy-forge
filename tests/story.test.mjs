import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,makeCanvas,makeChild,emptyHud,plain} from './runtime.mjs';

function arena(callbacks={}) {
  const r=createRuntime({arena:true}),{ LF }=r;
  const hero=makeChild(r);
  hero.parents.a.memories=['glass','hand'];
  hero.parents.b.memories=['hand','breath'];
  const game=new LF.ArenaGame(makeCanvas(),hero,emptyHud(),callbacks);
  game.player.phaseChance=0;
  game.player.echoChance=0;
  return {game,LF,r};
}
test('geste réel contre Null, défaite puis souvenir utilisable une fois par esquive',()=>{
  let end;
  const {game:g,r}=arena({onEnd:v=>end=v});
  const p=g.player;
  g.wave=4;g.waveActive=true;
  const boss=g.spawnBoss();
  g.memoryEquipped='glass';
  g.dash();
  for(let n=0;n<3;n++){
    g.spawnEnemyProjectile(boss,0,220,15,'#fff');
    Object.assign(g.enemyProjectiles.at(-1),{x:p.x,y:p.y});
  }
  g.updateProjectiles(.005);
  assert.ok(g.crossedRing);
  assert.ok(Math.abs(p.dashCooldown-p.dashCooldownBase*.55)<1e-6);
  assert.equal(p.hp,p.maxHp);
  p.dashTimer=0;p.invuln=0;
  g.damagePlayer(10000,boss);
  r.timers.runAll();
  assert.deepEqual(plain(end.memories),['glass']);
});
test('un abandon ou un tir hors esquive ne crée aucune trace fictive',()=>{
  let end;
  const {game:g,r}=arena({onEnd:v=>end=v});
  const boss=g.spawnBoss();
  g.spawnEnemyProjectile(boss,0,0,1,'#fff');
  Object.assign(g.enemyProjectiles[0],{x:g.player.x,y:g.player.y});
  g.updateProjectiles(.01);
  assert.equal(g.crossedRing,false);
  g.crossedRing=true;
  g.end(false);
  r.timers.runAll();
  assert.deepEqual(plain(end.memories),[]);
});
test('Dernier souffle se débloque contre la Gueule et ne se répète pas après un soin',()=>{
  const {game:g}=arena();
  g.realmIndex=1;g.wave=4;
  g.player.hp=g.player.maxHp*.2;
  g.killEnemy(g.spawnBoss(),'ice');
  assert.deepEqual(plain(g.memories),['breath']);
  g.memoryEquipped='breath';
  g.player.hp=g.player.maxHp*.3;
  const nearby={x:g.player.x+80,y:g.player.y},far={x:g.player.x+260,y:g.player.y};
  g.enemyProjectiles.push(nearby,far);
  g.damagePlayer(g.player.maxHp*.15);
  assert.deepEqual(plain(g.enemyProjectiles),[far]);
  g.player.invuln=0;
  g.player.hp=g.player.maxHp*.3;
  g.enemyProjectiles.push(nearby);
  g.damagePlayer(g.player.maxHp*.15);
  assert.equal(g.enemyProjectiles.length,2);
  g.startWave();
  assert.equal(g.breathUsed,false);
});
test('la défaite après fusion à la Couronne transmet Main tendue, sans cascade',()=>{
  let result;
  const {game:g,r}=arena({onEnd:v=>result=v});
  g.realmIndex=2;g.waveActive=true;
  g.memoryEquipped='hand';
  const actions=[];
  g.castElement=(element,scale,source)=>actions.push(source);
  g.castFusion();g.processDelayed(1);
  g.player.cooldowns.fusion=0;
  g.castFusion();g.processDelayed(1);
  assert.equal(actions.filter(s=>s==='memory').length,1);
  g.player.invuln=0;
  g.damagePlayer(10000);
  r.timers.runAll();
  assert.deepEqual(plain(result.memories),['hand']);
  assert.equal(result.abilityUses.fusion,2);
});
test('la première offre de niveau regroupe les deux branches sans doublons',()=>{
  const events=[];
  const {game:g}=arena({onUpgrade:(_,event)=>events.push(event)});
  g.enqueueUpgrade('realm');
  g.chooseUpgrade(events[0].options[0].id);
  g.enqueueUpgrade('level');
  assert.deepEqual(plain(events[1].memories.map(s=>s.memory)),['glass','hand','breath']);
  g.chooseUpgrade('memory-glass');
  assert.equal(g.memoryEquipped,'glass');
  g.enqueueUpgrade('level');
  assert.equal(events[2].memories.length,0);
});
test('les trois chapitres attendent un choix unique et respectent génération, reprise et laboratoire',()=>{
  const choices=[],finished=[];
  const {game:g,LF}=arena({onChapter:(i,done)=>choices.push({i,done})});
  const decide=i=>LF.story.decide(g,i,()=>finished.push(i));
  decide(1);
  assert.deepEqual(finished,[1]);
  g.child.generation=2;
  for(const [i,id] of ['leave','loss','keep'].entries()){
    decide(i);
    assert.equal(g.pauseReason,'chapter');
    choices[i].done(id);
    choices[i].done(id);
    assert.equal(g.paused,false);
  }
  assert.deepEqual(plain(g.chronicles),['names:leave','forgotten:loss','unique:keep']);
  assert.deepEqual(finished,[1,0,1,2]);
  assert.ok(g.restoreCheckpoint(g.exportCheckpoint()));
  decide(0);
  assert.equal(choices.length,3);
  g.callbacks.lab=true;g.chronicles=[];
  decide(2);
  assert.equal(choices.length,3);
});

test('un tir déclenche Dernier souffle sans déplacer deux fois les projectiles épargnés',()=>{
  const {game:g}=arena();
  const p=g.player;
  g.memoryEquipped='breath';
  p.hp=p.maxHp*.26;
  for(const delta of [-300,-15,2,12,300]){
    g.spawnEnemyProjectile({x:p.x+delta,y:p.y},0,90,10,'#fff');
  }
  g.updateProjectiles(1/60);
  assert.deepEqual(plain(g.enemyProjectiles.map(shot=>shot.x)),[p.x-298.5,p.x+301.5]);
  assert.ok(g.breathUsed);
});

test('la mort de la Gueule au quart exact ne donne pas Dernier souffle',()=>{
  const {game:g}=arena();
  g.realmIndex=1;g.wave=4;
  g.player.hp=g.player.maxHp*.25;
  g.killEnemy(g.spawnBoss(),'fire');
  assert.deepEqual(plain(g.memories),[]);
});
