import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,makeCanvas,makeChild,emptyHud,makeResult,plain} from './runtime.mjs';

function play(id,{unlock=true}={}){
  const r=createRuntime({arena:true}),{LF}=r;
  const {storage:s,voyages:v}=LF;
  s.load();
  let child;
  if(v.routes[id].reunion){
    if(unlock)s.data.progression.unlockedFeatures.push('quay_orchard','quay_orchard_gold','quay_convoy','quay_convoy_gold');
    assert.ok(s.save());
    [child]=v.crew(s.data);
  }else{
    const parents=[['root','cross'].includes(id)?'refuge':'dawn','concord'].map(key=>{
      const hero=makeChild(r,key);
      hero.legend=true;hero.vows=[key];
      return LF.fusion.childAsOrigin(hero);
    });
    const hero=LF.fusion.generateChild(...parents,{},'GERME');
    child=s.completeRun(hero,makeResult(r,{chronicles:['crossroads:'+id]}));
    assert.ok(child,s.lastError?.message);
  }
  const reports=[];
  const game=new v.Voyage(makeCanvas(),child,emptyHud(),id,{onEnd:result=>reports.push(plain(result))});
  const run=(seconds,step)=>{
    for(let i=0;i<Math.round(seconds*60)&&!game.ended;i++){
      step?.(game);
      game.update(1/60);
    }
    r.timers.runAll();
  };
  game.start();
  return {...r,game,child,reports,run};
}

function pilot(g){
  let goal=g.goal;
  if(g.reflected)goal=g.mirror(goal);
  if(g.route==='cross'){
    const lined=Math.abs(goal.y-g.player.y)<g.height*.075;
    goal={x:goal.x+(lined?44:-55),y:goal.y};
  }
  const dx=goal.x-g.player.x,dy=goal.y-g.player.y,d=Math.max(40,Math.hypot(dx,dy));
  g.touchVector={x:dx/d,y:dy/d};
  g.keys.add('KeyJ');
  if(g.enemies.length>=3){g.castAbility('a',true);g.castAbility('b',true);g.castFusion(true);}
}

for(const id of ['root','cross','beacon','harbor','falls','moon']){
  test('Voyages · '+id+' · victoire sans modifier les statistiques du héros',()=>{
    const {LF,child,game,run,reports}=play(id);
    const before=plain(LF.storage.data);
    run(45,pilot);
    assert.equal(reports.length,1);
    const [result]=reports;
    assert.ok(result.victory,JSON.stringify(result));
    assert.equal(result.total,LF.voyages.routes[id].target);
    assert.ok(result.gold,JSON.stringify(result));
    assert.deepEqual(plain(LF.storage.data),before);
    assert.ok(LF.quay.record(child.id,id,true));
    const after=plain(LF.storage.load());
    assert.ok(after.progression.unlockedFeatures.includes('voyage_'+id+'_gold'));
    assert.equal(LF.voyages.destinations(after.progression),game.partner?1:0);
    assert.equal(LF.voyages.seals(after.progression),game.partner?0:2);
    assert.equal(LF.quay.count(after.progression),game.partner?4:0);
    assert.ok(LF.quay.record(child.id,id,false));
    assert.deepEqual(plain(LF.storage.data),after);
    const other=createRuntime({arena:true}).LF;
    other.storage.load();other.storage.import(LF.storage.export());
    assert.deepEqual(plain(other.storage.data.progression),after.progression);
    for(const key of ['dynasty','essence','statistics','activeRun','activeDraft','activeExpedition','settings'])assert.deepEqual(before[key],after[key]);
  });
  test('Voyages · '+id+' · pause et échec à expiration',()=>{
    const {game,run,reports,LF}=play(id);
    const before=plain(LF.storage.data);
    game.attack=()=>{};
    run(1);game.setPaused(true);
    const t=game.time;
    run(3,pilot);assert.equal(t,game.time);
    game.setPaused(false);
    game.keys.clear();game.touchVector={x:0,y:0};
    run(44);
    assert.equal(reports[0].victory,false);
    assert.equal(reports[0].time,game.duration);
    game.end(true);run(1);assert.equal(reports.length,1);
    assert.deepEqual(plain(LF.storage.data),before);
  });
}
test('Retrouvailles bloquées avant les quatre sceaux, sans dépendance aux archives ensuite',()=>{
  assert.throws(()=>play('falls',{unlock:false}),/sceaux/);
  const {LF,child}=play('root');
  assert.equal(LF.quay.record(child.id,'moon',true),false);
  assert.equal(LF.quay.record(child.id,'cross',true),false);
  assert.equal(LF.quay.record(child.id,'__proto__',true),false);
  const {game}=play('falls');
  assert.ok(game.partner.name.includes('large'));
  assert.ok(game.child.name.includes('quai'));
});
test('Sauvegarde en échec, récupération et décès sans double récompense',()=>{
  const {LF,localStorage,child,game,reports,run}=play('harbor');
  const before=plain(LF.storage.data);
  game.player.phaseChance=0;
  game.damagePlayer(10000,{});
  run(1);
  assert.equal(reports[0].reason,'Héritier à terre');
  localStorage.failWrites=true;
  assert.equal(LF.quay.record(child.id,'harbor',true),false);
  assert.deepEqual(plain(LF.storage.data),before);
  localStorage.failWrites=false;
  assert.ok(LF.quay.record(child.id,'harbor',false));
  assert.equal(LF.voyages.seals(LF.storage.data.progression),1);
  assert.ok(LF.quay.record(child.id,'harbor',true));
  assert.equal(LF.voyages.seals(LF.storage.data.progression),2);
});
test('La barrière repousse même un saut, un heurt coûte l’or',()=>{
  const {game,run,reports}=play('cross');
  game.player.x=game.width-70;game.player.y=game.height*.84;
  run(.1);
  assert.equal(game.faults,1);
  assert.equal(game.total,0);
  assert.ok(game.player.x<game.gate.x);
  run(35,pilot);
  assert.ok(reports[0].victory);assert.equal(reports[0].gold,false);
});
test('Le reflet protège le second côté de l’arène avec sa propre affinité',()=>{
  const {game:g}=play('falls');
  const ally=g.mirror(g.player);
  const foe=g.spawnEnemy('crawler');
  foe.x=ally.x+80;foe.y=ally.y;
  g.support(.01);g.support(.01);
  assert.equal(g.projectiles.length,1);
  assert.equal(g.projectiles[0].x,ally.x);
  assert.equal(g.projectiles[0].element,g.partner.element);
  assert.ok(g.projectiles[0].vx>0);
});
test('La clef ne charge pas à distance et la lanterne change de porteur',()=>{
  const {game:g,run}=play('root');
  Object.assign(g.player,g.goal);run(.1);
  assert.ok(g.cargo);
  run(.5);assert.equal(g.charge,0);
  Object.assign(g.player,g.goal);run(.5);assert.ok(g.charge>0);
  const {game:m,run:advance}=play('moon');
  Object.assign(m.player,m.goal);advance(.1);
  assert.ok(m.reflected);
  Object.assign(m.player,m.goal);advance(.1);
  assert.equal(m.total,1);
  Object.assign(m.player,m.mirror(m.goal));advance(.1);
  assert.equal(m.total,2);
});
