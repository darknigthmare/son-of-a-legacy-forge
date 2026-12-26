import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

function court(first='refuge',second='dawn') {
  const r=createRuntime({arena:true}),{ LF }=r;
  const { storage, fusion, story, inheritance }=LF;
  storage.load();
  const legend=(seed,endings)=>{
    const hero=makeChild(r,seed);
    hero.legend=true;
    hero.vows=Array.isArray(endings)?endings:[endings];
    return fusion.childAsOrigin(hero);
  };
  const a=legend('SABLE',first),b=legend('SEL',second);
  const child=fusion.generateChild(a,b,{},'LUNE');
  const prompts=[];
  const game=(hero=child,callbacks={})=>new LF.ArenaGame(makeCanvas(),hero,emptyHud(),{
    onChapter:(index,decide)=>prompts.push({index,decide}),...callbacks
  });
  return {r,LF,storage,fusion,story,inheritance,child,a,b,game,prompts};
}

for(const [index,[a,b,choices]] of [
  ['refuge','dawn',['orchard','convoy']],
  ['refuge','concord',['root','cross']],
  ['dawn','concord',['beacon','harbor']]
].entries())for(const key of choices){
  test('Deux registres · '+a+' × '+b+' · '+key+' jusqu’à G3',()=>{
    const {r,LF,storage,fusion,story,child,game,prompts}=court(a,b);
    const scene=story.meeting(child);
    assert.equal(scene.index,index);
    assert.deepEqual(plain(scene.choices.map(c=>c.id)),choices);
    assert.equal(LF.validation.meeting(child.parents.b,child.parents.a).index,index);
    let complete=0;
    assert.ok(storage.setDraft(intoRuntime(r,{mode:'campaign',child,step:'game',seed:child.seed})));
    const arena=game(child,{onDecision:chronicles=>{
      assert.ok(storage.setActiveRun({...arena.exportCheckpoint(),chronicles}),storage.lastError?.message);
    }});
    story.decide(arena,0,()=>complete++);
    assert.equal(prompts[0].index,0);
    prompts[0].decide('leave');
    prompts[0].decide('engrave');
    assert.equal(prompts.length,2);
    assert.equal(prompts[1].index,3);
    prompts[1].decide('leave');
    assert.ok(arena.paused);
    assert.equal(complete,0);
    prompts[1].decide(key);
    prompts[1].decide(key);
    assert.equal(complete,1);
    assert.equal(arena.paused,false);
    const expected=['names:leave','crossroads:'+key];
    assert.deepEqual(plain(storage.load().activeRun.chronicles),expected);
    const resumed=game();
    assert.ok(resumed.restoreCheckpoint(storage.data.activeRun));
    assert.deepEqual(plain(resumed.chronicles),expected);
    story.decide(resumed,0,()=>complete++);
    assert.equal(prompts.length,2);
    assert.equal(complete,2);
    const outcome=story.decision(resumed.chronicles);
    for(const field of ['maw','crown','letter'])assert.ok(outcome.choice[field].length>=50);
    const hero=storage.completeRun(child,makeResult(r,{chronicles:resumed.chronicles}));
    assert.ok(hero,storage.lastError?.message);
    assert.equal(storage.data.essence,0);
    assert.deepEqual(plain(storage.data.progression.expansion.endings),[]);
    assert.deepEqual(plain(fusion.decodeChild(hero.code).chronicles),expected);
    const retried=game();
    story.decide(retried,0,()=>complete++);
    assert.equal(prompts.length,2);
    assert.equal(complete,3);
    const next=fusion.generateChild(fusion.childAsOrigin(hero),LF.ORIGINS[0],{},'ENFANT');
    assert.equal(next.generation,3);
    assert.equal(story.meeting(next),null);
    assert.equal(story.decision(next.parents.a.chronicles).choice.id,key);
    assert.ok(storage.addOrUpdateHeir(next));
    assert.ok(storage.removeHeir(hero.id));
    const saved=storage.load().dynasty[0];
    assert.equal(story.decision(saved.parents.a.chronicles).choice.letter,outcome.choice.letter);
  });
}

test('Deux registres · témoins distincts, rang commun puis ordre éditorial, aucun tirage',()=>{
  const {story,fusion,a,b,child}=court(['refuge','concord'],['refuge','dawn']);
  assert.equal(story.meeting(child).index,0);
  assert.equal(story.meeting(fusion.generateChild(b,a)).index,0);
  assert.equal(story.meeting(fusion.generateChild(a,a)),null);
  const same=court('concord','concord');
  assert.equal(same.story.meeting(same.child),null);
  const single=court();
  single.child.parents.b.echoes[0].id=single.child.parents.a.echoes[0].id;
  assert.equal(story.meeting(single.child),null);
});

test('Deux registres · le choix peut être passé ou différé, le laboratoire et les défis ne l’ouvrent jamais',()=>{
  const {game,prompts,story,child}=court();
  let complete=0;
  const start=g=>story.decide(g,0,()=>complete++);
  const g=game();
  start(g);
  prompts.shift().decide(null);
  prompts.shift().decide(null);
  assert.equal(complete,1);
  assert.deepEqual(plain(g.chronicles),[]);
  g.chronicles=['names:engrave'];
  start(g);
  assert.equal(prompts[0].index,3);
  prompts.shift().decide('convoy');
  assert.equal(complete,2);
  assert.deepEqual(plain(g.chronicles),['names:engrave','crossroads:convoy']);
  for(const key of ['lab','academy','bench','reverse','expansion'])start(game(child,{[key]:true}));
  assert.equal(prompts.length,0);
  assert.equal(complete,7);
  const academy=game(child,{academy:true});
  story.learn(academy,'breath');
  assert.deepEqual(plain(academy.memories),[]);
});

test('Deux registres · rejet des fausses décisions, équipements et durées',()=>{
  const {child,fusion,inheritance,LF,game,storage,r}=court();
  for(const patch of [{chronicles:['crossroads:harbor']},{gear:'prototype'},{weaknessSlot:'prototype'}]){
    assert.throws(()=>fusion.decodeChild(fusion.encodeChild({...child,...patch})));
  }
  assert.throws(()=>inheritance.choose(child,'free'));
  const forged={...game().exportCheckpoint(),weaknessLeft:3.01};
  assert.throws(()=>LF.validation.sanitizeActiveRun(intoRuntime(r,forged)));
  const before=storage.export();
  assert.equal(storage.setActiveRun({...game().exportCheckpoint(),chronicles:['crossroads:root']}),false);
  assert.equal(storage.export(),before);
});

test('Équipement · même tirage, même défaut et même identité jusqu’à G3, sans héritage du bonus',()=>{
  const {fusion,child,inheritance,storage,r}=court();
  const original=plain(child);
  const gear=inheritance.options(child);
  assert.deepEqual(plain(gear.map(g=>g.id)),['seal','fang','boots']);
  const before=storage.export();
  for(const {id} of gear){
    const equipped=inheritance.choose(intoRuntime(r,child),id);
    assert.equal(equipped.id,child.id);
    assert.equal(fusion.decodeChild(equipped.code).gear,id);
    const origin=fusion.childAsOrigin(equipped);
    const grandson=fusion.generateChild(origin,origin,{},'ETE');
    assert.equal(grandson.gear,'seal');
    assert.deepEqual(plain(grandson.weakness),plain(child.weakness));
    assert.equal(grandson.parents[grandson.weaknessSlot].id,child.id);
  }
  assert.deepEqual(plain(child),original);
  assert.equal(storage.export(),before);
});

test('Équipement · migration du schéma 5 avec ancienne mission, défaut et combattant inchangés',()=>{
  const {r,storage,child,game,fusion,inheritance}=court();
  const old=plain(child);
  delete old.gear;
  delete old.weaknessSlot;
  old.code=fusion.encodeChild(old);
  const saved=plain(storage.data);
  saved.version='1.5.0';
  saved.schemaVersion=5;
  saved.dynasty=[old];
  saved.activeDraft={mode:'campaign',child:old,step:'game',seed:old.seed};
  saved.activeRun=game(child).exportCheckpoint();
  r.localStorage.setItem(storage.key,JSON.stringify(saved));
  const next=storage.load();
  assert.deepEqual(plain(storage.lastWarnings),[]);
  assert.equal(next.schemaVersion,6);
  assert.equal(next.dynasty[0].id,child.id);
  assert.equal(next.activeDraft.child.gear,undefined);
  assert.ok(inheritance.summary(next.activeDraft.child).includes('Sceau'));
  const resumed=game(next.activeDraft.child);
  assert.ok(resumed.restoreCheckpoint(next.activeRun));
  assert.equal(resumed.strain,0);
  assert.equal(resumed.player.damage,next.activeRun.player.damage);
  assert.deepEqual(plain(next.dynasty[0].weakness),old.weakness);
});

function forge(id,gear='fang'){
  const {LF,fusion,game}=court();
  const origin=LF.ORIGINS.find(o=>o.id===id);
  const child=fusion.generateChild(origin,origin,{},'RISQUE');
  child.mutation=null;
  child.gear=gear;
  return {LF,child,game:(hero=child)=>game(hero),g:game(child)};
}

test('Douze faiblesses · les six mutations compatibles neutralisent et les autres atténuent chaque risque',()=>{
  const {LF}=court();
  const effects=new Set();
  for(const {id} of LF.ORIGINS){
    const {child,game,g}=forge(id);
    assert.equal(g.defect,id);
    assert.equal(g.strain,1);
    const sealed=game({...child,gear:'seal'});
    assert.equal(sealed.strain,0);
    assert.equal(g.player.damage,sealed.player.damage*1.06);
    const boots=game({...child,gear:'boots'});
    assert.equal(boots.player.speed,sealed.player.speed*1.07);
    const match=LF.inheritance.traits[id][0];
    effects.add(match);
    for(const mutation of LF.fusion.mutations){
      const mutated=game({...child,mutation});
      assert.equal(mutated.strain,mutation.effect===match?0:.5);
    }
  }
  assert.equal(effects.size,6);
});

test('Nyx et Bront · les valeurs initiales et la sauvegarde appliquent le défaut une seule fois',()=>{
  for(const id of ['nyx','bront']){
    const {LF,g,child,game}=forge(id);
    const normal=game({...child,gear:'seal'});
    if(id==='nyx')assert.equal(g.player.maxHp,normal.player.maxHp*.94);
    else assert.equal(g.player.dashCooldownBase,normal.player.dashCooldownBase+.16);
    const checkpoint=LF.validation.sanitizeActiveRun(g.exportCheckpoint());
    const resumed=game();
    assert.ok(resumed.restoreCheckpoint(checkpoint));
    for(const key of ['hp','maxHp','damage','dashCooldownBase'])assert.equal(resumed.player[key],g.player[key]);
  }
});

test('Pyra, Glacia, Abyss et Aion · ralentissements conditionnels, esquive préservée',()=>{
  for(const [id,rate,activate] of [
    ['pyra',.9,g=>{g.player.cooldowns.a=g.player.cooldowns.b=1;}],
    ['glacia',.9,g=>g.damagePlayer(12)],
    ['abyss',.88,g=>{g.player.hp=g.player.maxHp*.34;}],
    ['aion',.86,g=>{g.fusionAura=5.5;}]
  ]){
    const {LF,g}=forge(id),p=g.player;
    assert.equal(LF.inheritance.stride(g),1);
    g.keys.add('KeyD');
    activate(g);
    const x=p.x;
    g.updatePlayer(.1);
    assert.ok(Math.abs((p.x-x)-p.speed*.1*rate)<1e-6);
    p.dashDir={x:1,y:0};
    p.dashTimer=.18;
    const dx=p.x;
    g.updatePlayer(.1);
    assert.ok(Math.abs(p.x-dx-p.speed*.35)<1e-6);
    p.cooldowns.a=0;
    p.hp=p.maxHp;
    g.time=2;
    g.fusionAura=3.5;
    assert.equal(LF.inheritance.stride(g),1);
  }
});

test('Volt-9 et Echo · les soins, les boucliers et les petits chocs ne bloquent pas les gestes',()=>{
  const {g}=forge('volt9');
  g.player.shieldReady=true;
  g.damagePlayer(30);
  assert.equal(g.player.cooldowns.a,0);
  g.damagePlayer(8);
  assert.equal(g.player.cooldowns.a,0);
  g.player.invuln=0;
  g.player.cooldowns.b=4;
  g.damagePlayer(22);
  assert.equal(g.player.cooldowns.a,.8);
  assert.equal(g.player.cooldowns.b,4);
  const echo=forge('echo').g;
  echo.player.cooldowns.a=2;
  echo.damagePlayer(5);
  assert.equal(echo.player.cooldowns.a,2.4);
  assert.equal(echo.player.cooldowns.b,0);
});

test('Verdance, Vesper et Mantis-9 · soin réellement réduit, temps résiduel restauré',()=>{
  for(const [id,rate] of [['verdance',.76],['vesper',.7],['mantis9',.88]]){
    const {LF,game,g}=forge(id);
    g.player.hp*=.75;
    g.time=8;
    g.damagePlayer(5);
    g.fusionAura=5.5;
    const hp=g.player.hp;
    g.healPlayer(10,false);
    assert.ok(Math.abs(g.player.hp-hp-10*g.player.healBonus*rate)<1e-6);
    if(id==='verdance'){
      g.time+=1;
      const snapshot=LF.validation.sanitizeActiveRun(g.exportCheckpoint());
      const resumed=game();
      assert.equal(snapshot.weaknessLeft,2);
      assert.ok(resumed.restoreCheckpoint(snapshot));
      assert.equal(LF.inheritance.recovery(resumed),rate);
      resumed.time=2;
      assert.equal(LF.inheritance.recovery(resumed),1);
    }
  }
});

test('Fang · la déviation alterne sous le seuil et revient dans l’axe après un soin',()=>{
  const {g}=forge('fang');
  g.player.hp*=.35;
  g.basicAttack();
  g.basicAttack();
  assert.ok(g.projectiles[0].vy<0);
  assert.ok(g.projectiles[1].vy>0);
  g.player.hp=g.player.maxHp;
  g.basicAttack();
  assert.equal(g.projectiles[2].vy,0);
});

test('Arbre · sélection persistée, échec sans écrasement et verrouillage en mission',()=>{
  const {LF,r,storage,fusion,child,inheritance,game}=court();
  const create=()=>({
    children:[],attributes:{},dataset:{},classList:{add(){}},
    appendChild(n){this.children.push(n);},
    setAttribute(key,v){this.attributes[key]=v;}
  });
  r.context.document.createElement=create;
  LF.art={icon(){},reduced(){return false;}};
  const codex=create();
  for(const origin of LF.ORIGINS)inheritance.explain(codex,origin);
  assert.equal(codex.children.length,24);
  const errors=[];
  const archive=()=>{
    const root=create();
    inheritance.archive({saveError:message=>errors.push(message)},root,storage.data.dynasty[0]);
    const body=root.children[0].children[1];
    return body.children[2].children;
  };
  storage.completeRun(child,makeResult(r,{victory:true,essence:38,chronicles:['crossroads:orchard']}));
  const [,fang,boots]=archive();
  fang.onclick();
  assert.equal(fang.attributes['aria-pressed'],'true');
  boots.onclick();
  const champion=storage.load().dynasty[0];
  assert.equal(champion.gear,'boots');
  assert.equal(champion.victories,1);
  assert.equal(storage.data.essence,38);
  assert.deepEqual(plain(champion.chronicles),['crossroads:orchard']);
  assert.equal(fusion.decodeChild(champion.code).gear,'boots');
  const before=storage.export();
  r.localStorage.failWrites=true;
  const [seal]=archive();
  seal.onclick();
  assert.equal(errors.length,1);
  assert.equal(seal.attributes['aria-pressed'],'false');
  assert.equal(champion.gear,'boots');
  assert.equal(storage.data.dynasty[0].gear,'boots');
  assert.equal(storage.export(),before);
  r.localStorage.failWrites=false;
  assert.ok(storage.setDraft(intoRuntime(r,{mode:'campaign',child:champion,step:'game',seed:child.seed})));
  assert.ok(storage.setActiveRun(game(champion).exportCheckpoint()));
  const disabled=archive();
  assert.ok(disabled.every(b=>b.disabled));
  disabled[0].onclick();
  assert.equal(storage.load().dynasty[0].gear,'boots');
});
