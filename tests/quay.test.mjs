import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime,makeCanvas,makeChild,emptyHud,makeResult,plain} from './runtime.mjs';

function play(id='orchard'){
  const r=createRuntime({arena:true}),{LF}=r;
  LF.storage.load();
  const parents=['refuge','dawn'].map(key=>{
    const hero=makeChild(r,key);
    hero.legend=true;hero.vows=[key];
    return LF.fusion.childAsOrigin(hero);
  });
  const hero=LF.fusion.generateChild(...parents,{},'GERME');
  const child=LF.storage.completeRun(hero,makeResult(r,{chronicles:['crossroads:'+id]}));
  assert.ok(child,LF.storage.lastError?.message);
  const reports=[];
  const game=new LF.quay.QuayGame(makeCanvas(),child,emptyHud(),{
    onEnd:result=>reports.push(plain(result))
  });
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

// Stick continu et visée du tir au clavier, sans toucher aux PV, dégâts ou délais.
function pilot(g){
  const goal=g.flower||g.ship;
  const dx=goal.x-g.player.x,dy=goal.y-g.player.y,d=Math.max(40,Math.hypot(dx,dy));
  g.touchVector={x:dx/d,y:dy/d};
  g.keys.add('KeyJ');
  if(g.enemies.length>=3){
    g.castAbility('a',true);
    g.castAbility('b',true);
    g.castFusion(true);
  }
}
for(const id of ['orchard','convoy']){
  test('Le dernier quai · '+id+' · trois objectifs sans bonus de test',()=>{
    const {LF,game,child,run,reports}=play(id);
    const before=plain(LF.storage.data);
    run(40,pilot);
    assert.equal(reports.length,1);
    assert.equal(reports[0].victory,true,JSON.stringify(reports));
    assert.equal(reports[0].total,3);
    assert.equal(reports[0].gold,true);
    assert.ok(game.stats.kills>0);
    assert.equal(game.weather,undefined);
    assert.deepEqual(plain(LF.storage.data),before);
    assert.equal(LF.quay.record(child.id,id,true),true);
    const saved=plain(LF.storage.load());
    assert.equal(LF.quay.count(saved.progression),2);
    const other=createRuntime({arena:true});
    other.LF.storage.load();
    other.LF.storage.import(LF.storage.export());
    assert.equal(other.LF.quay.count(other.LF.storage.data.progression),2);
    assert.ok(LF.quay.record(child.id,id,false));
    assert.deepEqual(plain(LF.storage.data),saved);
    saved.progression.unlockedFeatures=before.progression.unlockedFeatures;
    for(const key of ['revision','updatedAt'])saved[key]=before[key];
    assert.deepEqual(saved,before);
  });
  test('Le dernier quai · '+id+' · pause et destruction de la coque',()=>{
    const {game,run,reports,LF}=play(id);
    const before=plain(LF.storage.data);
    run(1);game.setPaused(true);
    const t=game.time;
    run(3,pilot);
    assert.equal(t,game.time);
    game.setPaused(false);
    game.keys.clear();game.touchVector={x:0,y:0};
    run(40);
    assert.equal(reports.length,1);
    assert.equal(reports[0].victory,false);
    assert.equal(reports[0].hp,0);
    game.end(true);run(1);
    assert.equal(reports.length,1);
    assert.deepEqual(plain(LF.storage.data),before);
  });
}
test('Seule une décision archivée peut créditer la bonne route, avec reprise après erreur de quota',()=>{
  const {LF,localStorage,child}=play();
  const {storage,quay}=LF;
  const before=plain(storage.data);
  assert.throws(()=>new quay.QuayGame(makeCanvas(),{chronicles:[]},emptyHud()),/décision/);
  assert.equal(quay.record(child.id,'convoy',true),false);
  assert.equal(quay.record('fantome','orchard',true),false);
  localStorage.failWrites=true;
  assert.equal(quay.record(child.id,'orchard',true),false);
  assert.deepEqual(plain(storage.data),before);
  localStorage.failWrites=false;
  assert.ok(quay.record(child.id,'orchard',false));
  assert.equal(quay.count(storage.data.progression),1);
  assert.ok(quay.record(child.id,'orchard',true));
  assert.equal(quay.count(storage.data.progression),2);
});
test('Un phare hors de portée interrompt la progression et le temps finit par manquer',()=>{
  const {game,run,reports}=play('convoy');
  game.attack=()=>{};
  game.player.x=game.width-70;
  run(34);
  assert.equal(game.sailed,0);
  run(6,pilot);
  assert.equal(reports[0].victory,false);
  assert.equal(reports[0].hp,100);
  assert.match(reports[0].reason,/phare/);
});
test('Fleur expirée et soins, mort du pilote et feu de la coque',()=>{
  const {game,run,reports}=play();
  game.attack=()=>{};
  game.ship.hp=60;
  run(10);
  assert.equal(game.flower,null);
  assert.equal(game.fruit,0);
  run(3,pilot);
  assert.equal(game.fruit,1);
  assert.equal(game.ship.hp,82);
  game.player.phaseChance=0;
  game.damagePlayer(10000,{});
  run(1);
  assert.equal(reports[0].reason,'Héritier à terre');
});
