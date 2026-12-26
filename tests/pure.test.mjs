import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,emptyHud,makeCanvas,plain} from './runtime.mjs';

const {LF}=createRuntime({arena:true});
function arena(element,Type=LF.ArenaGame,other=element){
  const origin=id=>LF.ORIGINS.find(o=>o.element===id);
  const child=LF.fusion.generateChild(origin(element),origin(other),{},'DOUBLE');
  const g=new Type(makeCanvas(),child,emptyHud(),{quality:'low',random:()=>.5});
  Object.assign(g,{wave:1,waveActive:true});
  Object.assign(g.player,{x:220,y:280,critChance:0,healBonus:1});
  Object.assign(g.mouse,{active:true,x:630,y:280});
  return g;
}
function target(g,x=615,y=280){
  return Object.assign(g.spawnEnemy('crawler'),{hp:5000,maxHp:5000,x,y,speed:0});
}
function charge(g){
  g.castFusion();
  assert.equal(LF.pure.canRecast(g),false);
  g.processDelayed(.3);
  LF.pure.update(g,.3);
  assert.equal(LF.pure.canRecast(g),true);
  g.projectiles.length=0;
}
function advance(g,n){
  for(let i=0;i<n;i++)LF.pure.update(g,1/60);
}
function draw(g){
  const ctx={};
  for(const name of ['save','restore','beginPath','stroke','arc']){
    ctx[name]=(...args)=>assert.ok(args.every(Number.isFinite),name);
  }
  LF.pure.draw(g,ctx);
}

const checks={
  fire(g){
    const hosts=Array.from({length:6},(_,i)=>target(g,680,280+i));
    for(const e of hosts)g.applyStatus(e,'burn',1);
    const count=g.effects.length;
    g.castFusion();
    assert.equal(g.effects.length-count,5);
    assert.ok(hosts.every(e=>e.hp<e.maxHp));
  },
  shadow(g){
    const e=target(g,450);
    assert.ok(g.player.x>500);
    g.castFusion();
    assert.equal(g.player.x,220);
    assert.ok(e.hp<e.maxHp);
    assert.ok(g.player.invuln>=.46);
  },
  earth(g){
    g.castFusion();
    const e=target(g,317);
    for(let i=0;i<9;i++)g.enemyProjectiles.push({x:244,y:311});
    advance(g,2);
    assert.equal(g.enemyProjectiles.length,1);
    assert.ok(e.x>370);
    assert.equal(g.pureCast.blocks,0);
  },
  electric(g){
    const pack=Array.from({length:7},(_,i)=>target(g,630+i*40));
    g.castFusion();
    assert.ok(pack[0].hp<pack[1].hp);
    assert.ok(pack[5].hp<pack[5].maxHp);
    assert.equal(pack[6].hp,pack[6].maxHp);
  },
  ice(g){
    const e=target(g);
    g.applyStatus(e,'slow',1.5);
    g.castFusion();
    assert.equal(e.statuses.slow,undefined);
    assert.equal(g.projectiles.length,5);
    assert.equal(g.stats.shots,5);
  },
  nature(g){
    const e=target(g);
    g.player.hp=g.player.maxHp-40;
    g.castFusion();
    assert.equal(e.statuses.root.time,2.6);
    advance(g,40);
    assert.equal(g.player.hp,g.player.maxHp-40);
    g.player.x=601;
    advance(g,115);
    assert.equal(g.player.hp,g.player.maxHp-26);
  },
  water(g){
    const e=target(g,450);
    const boss=Object.assign(g.spawnBoss(),{x:490,y:280,hp:5000});
    g.castFusion();
    advance(g,30);
    assert.ok(e.x>500);
    assert.equal(boss.x,490);
    advance(g,35);
    assert.ok(e.hp<e.maxHp);
    assert.ok(boss.hp<5000);
  },
  sound(g){
    const e=target(g);
    for(let i=0;i<10;i++)g.enemyProjectiles.push({x:270+i,y:280,source:e});
    g.castFusion(true);
    assert.equal(g.projectiles.length,8);
    assert.equal(g.enemyProjectiles.length,2);
    assert.ok(g.projectiles.every(q=>q.vx>0&&q.homing>0));
  },
  spirit(g){
    target(g);
    g.castFusion();
    advance(g,125);
    assert.equal(g.projectiles.length,6);
    assert.ok(g.projectiles.every(q=>q.homing&&q.lifeSteal));
  },
  time(g){
    Object.assign(g.player.cooldowns,{a:8,b:5});
    g.player.dashCooldown=1;
    g.castFusion();
    assert.equal(g.player.cooldowns.a+g.player.cooldowns.b+g.player.dashCooldown,0);
  },
  beast(g){
    target(g,560);
    const prey=target(g,285);
    prey.hp=2;
    g.player.dashCooldown=1;
    g.castFusion();
    assert.ok(prey.dead);
    assert.equal(g.player.dashCooldown,0);
    assert.ok(g.player.x<360);
  },
  bio(g){
    const host=target(g);
    target(g,721);
    g.applyStatus(host,'poison',4);
    g.castFusion();
    assert.equal(host.statuses.poison,undefined);
    assert.equal(g.projectiles.length,2);
    assert.ok(g.projectiles.every(q=>q.poison>0&&q.vx>0));
  }
};

for(const [element,check] of Object.entries(checks)){
  test('Double · '+element+' · '+LF.pure.skills[element].name,()=>{
    const g=arena(element);
    const genome=plain(g.child);
    charge(g);
    draw(g);
    const cooldown=g.player.cooldowns.fusion;
    check(g);
    draw(g);
    assert.equal(LF.pure.canRecast(g),false);
    assert.equal(g.player.cooldowns.fusion,cooldown+5);
    g.castFusion();
    assert.equal(g.player.cooldowns.fusion,cooldown+5);
    assert.equal(g.abilityUses.fusion,1);
    advance(g,190);
    assert.equal(g.pureCast,null);
    assert.deepEqual(plain(g.child),genome);
  });
}

test('Les douze doubles sont accessibles uniquement par les deux éléments transmis',()=>{
  assert.equal(new Set(Object.values(LF.pure.skills).map(skill=>skill.name)).size,12);
  for(const a of LF.ORIGINS)for(const b of LF.ORIGINS){
    const child=LF.fusion.generateChild(a,b,{},'PAIRES');
    const skill=LF.pure.forChild(child);
    assert.equal(skill,a===b?LF.pure.skills[a.element]:null);
  }
  const g=arena('fire',LF.ArenaGame,'earth');
  g.castFusion();
  assert.ok(!g.pureCast);
  assert.equal(LF.pure.canRecast(g),false);
});

test('Les pressions trop rapides, tardives ou pendant la pause sont sans coût',()=>{
  const g=arena('time');
  g.castFusion();
  const base=g.player.cooldowns.fusion;
  g.castFusion(true);
  assert.equal(g.player.cooldowns.fusion,base);
  advance(g,50);
  g.setPaused(true);
  g.castFusion(true);
  advance(g,300);
  assert.equal(g.player.cooldowns.fusion,base);
  g.setPaused(false);
  assert.ok(LF.pure.canRecast(g));
  advance(g,130);
  g.castFusion();
  assert.equal(g.player.cooldowns.fusion,base);
  assert.equal(g.abilityUses.fusion,1);
});

test('Une recharge accélérée rend immédiatement la première activation',()=>{
  const g=arena('spirit');
  g.player.fusionCooldownMult=.05;
  g.castFusion();
  g.player.cooldowns.fusion=0;
  LF.pure.update(g,.75);
  assert.equal(LF.pure.canRecast(g),false);
  g.castFusion();
  assert.equal(g.abilityUses.fusion,2);
});

test('Une activation légendaire ne se répète pas à la relance et survit à son coût',()=>{
  const g=arena('time');
  g.castAbility('a');
  g.castAbility('b');
  charge(g);
  assert.ok(g.metamorph.active);
  g.castFusion(true);
  assert.ok(g.metamorph.active);
  assert.equal(g.abilityUses.fusion,1);
  const saved=g.exportCheckpoint();
  assert.ok(!('pureCast' in saved));
  assert.ok(g.restoreCheckpoint(saved));
  assert.equal(g.player.cooldowns.fusion,saved.player.cooldowns.fusion);
  assert.equal(g.pureCast,null);
});

test('Le délai de lancement reste utilisable au début de la vague, puis expire à la transition',()=>{
  const g=arena('time');
  Object.assign(g,{wave:0,waveActive:false,waveTransition:.5});
  g.castFusion();
  for(let i=0;i<35;i++)g.update(1/60);
  assert.equal(g.wave,1);
  assert.ok(LF.pure.canRecast(g));
  g.waveActive=false;
  g.waveTransition=1;
  assert.equal(LF.pure.canRecast(g),false);
  LF.pure.update(g,.01);
  assert.equal(g.pureCast,null);
});

test('Les Archives et le duel secret ne réutilisent pas le pouvoir d’une épreuve précédente',()=>{
  const mirror=arena('shadow',LF.ReverseGame);
  charge(mirror);
  mirror.enterRealm(1);
  assert.equal(LF.pure.canRecast(mirror),false);
  const lost=arena('nature',LF.LostGame);
  lost.wave=3;
  charge(lost);
  lost.stage='secret';
  assert.equal(LF.pure.canRecast(lost),false);
  LF.pure.update(lost,.01);
  assert.equal(lost.pureCast,null);
});

test('Sans cible, les replis des douze pouvoirs gardent des trajectoires finies et des effets bornés',()=>{
  for(const element of Object.keys(checks)){
    const g=arena(element);
    g.reducedMotion=true;
    charge(g);
    g.castFusion(true);
    advance(g,200);
    for(const q of g.projectiles)assert.ok([q.vx,q.vy,q.damage].every(Number.isFinite));
    assert.ok(g.projectiles.length<=5);
    assert.equal(g.pureCast,null);
    assert.ok(Number.isFinite(g.player.x)&&Number.isFinite(g.player.y));
  }
});
