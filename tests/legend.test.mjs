import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime, makeCanvas, emptyHud} from './runtime.mjs';

function build(element='fire', callbacks={}) {
  const {LF}=createRuntime({arena:true});
  const parent=LF.ORIGINS.find(o=>o.element===element);
  const child=LF.fusion.generateChild(parent,parent,{},'LUMIERE');
  const g=new LF.ArenaGame(makeCanvas(),child,emptyHud(),{quality:'low',random:()=>.65,...callbacks});
  return {LF,g};
}

test('métamorphose avec deux appuis réels et une fusion en huit secondes',()=>{
  for(const order of ['ab','ba']){
    const {g}=build();
    g.castAbility(order[0]);
    g.time=7;
    g.castAbility(order[1]);
    g.time=8;
    g.castFusion();
    assert.equal(g.metamorph.active,true);
    assert.equal(g.abilityUses.fusion,1);
    g.dash();
    assert.equal(g.player.invuln,1.25,'un dash ne raccourcit pas la protection');
    for(let i=0;i<320;i++)g.update(1/60);
    assert.equal(g.metamorph.pulses,4);
    for(let i=0;i<15;i++)g.update(1/60);
    assert.equal(g.metamorph.active,false);
    g.player.cooldowns.fusion=0;
    g.castFusion();
    assert.equal(g.metamorph.active,false);
  }
});

test('fusion normale après expiration ou si un pouvoir est bloqué ou gratuit',()=>{
  for(const event of ['expired','blocked','echo','repeat','paused']){
    const {g}=build();
    g.castAbility('a');
    if(event==='expired'){g.time=8.001;g.castAbility('b');}
    if(event==='blocked'){g.player.cooldowns.b=1;g.castAbility('b');}
    if(event==='echo')g.castElement(g.child.element,1,'echo',true);
    if(event==='repeat')g.castAbility('a');
    if(event==='paused'){g.setPaused(true);g.castAbility('b');g.setPaused(false);}
    g.castFusion();
    assert.equal(g.metamorph.active,false,event);
    assert.equal(g.fusionAura,5.5);
  }
});

test('reprise sans régénérer les quatre charges légendaires',()=>{
  const {g}=build();
  g.castAbility('a');g.castAbility('b');g.castFusion();
  const point=g.exportCheckpoint();
  assert.ok(g.restoreCheckpoint(point));
  assert.equal(g.metamorph.active,false);
  assert.equal(g.fusionAura,0);
  assert.equal(g.player.cooldowns.fusion,point.player.cooldowns.fusion);
});

for (const element of ['fire','shadow','earth','electric','ice','nature','water','sound','spirit','time','beast','bio']){
  test('pouvoir légendaire · '+element,()=>{
    const {LF,g}=build(element);
    assert.equal(g.child.element,element);
    assert.ok(LF.legend.forms[element].desc.length>15);
    const p=g.player;
    p.hp=p.maxHp/2;
    const before=p.hp;
    const targets=[0,1,2,3].map(i=>Object.assign(g.spawnEnemy(),{
      x:p.x+50+i*18,y:p.y,maxHp:5e3,hp:5000-i*500
    }));
    g.enemyProjectiles=targets.map(({x,y})=>({x,y}));
    g.metamorph.active=true;
    g.player.cooldowns={a:5,b:.4,fusion:18};
    g.player.dashCooldown=.9;
    g.fusionAura=4.5;
    LF.legend.update(g);
    LF.legend.update(g);
    assert.equal(g.metamorph.pulses,1);
    const hits=targets.filter((e,i)=>e.hp<5000-i*500);
    if(element==='fire')assert.equal(hits.length,4);
    if(element==='shadow'){assert.equal(hits.length,1);assert.equal(hits[0],targets[3]);assert.ok(p.hp>before);}
    if(element==='earth')assert.ok(targets.every(e=>e.statuses.stun));
    if(element==='electric')assert.equal(hits.length,3);
    if(element==='ice'){assert.equal(g.enemyProjectiles.filter(s=>s.dispelled).length,2);assert.ok(targets[0].statuses.slow);}
    if(element==='nature'){assert.ok(p.hp>before);assert.ok(targets.every(e=>e.statuses.root));}
    if(element==='sound')assert.equal(g.enemyProjectiles.filter(s=>s.dispelled).length,3);
    if(element==='water'){assert.equal(g.projectiles.length,3);assert.ok(g.projectiles.every(s=>s.knockback&&s.pierce));}
    if(element==='spirit'){assert.equal(g.projectiles.length,2);assert.ok(g.projectiles.every(s=>s.homing&&s.lifeSteal));}
    if(element==='time'){assert.ok(g.timeSlowTimer>0);assert.equal(p.cooldowns.a,4.3);assert.equal(p.cooldowns.b,0);}
    if(element==='beast'){assert.ok(targets.every(e=>e.statuses.bleed));assert.equal(p.dashCooldown,.4);}
    if(element==='bio'){assert.equal(g.projectiles.length,5);assert.ok(g.projectiles.every(s=>s.poison));}
    g.setPaused(true);
    g.fusionAura=3;
    LF.legend.update(g);
    assert.equal(g.metamorph.pulses,1);
    g.setPaused(false);
    g.enemies=[];
    g.enemyProjectiles=[];
    LF.legend.update(g);
    assert.equal(g.metamorph.pulses,2);
  });
}
