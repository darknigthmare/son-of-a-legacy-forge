import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuntime, FakeLocalStorage, intoRuntime, makeResult, plain} from './runtime.mjs';

function profile(){
  const r=createRuntime({arena:true}),{LF}=r;
  const {storage,fusion,inheritance}=LF;
  storage.load();
  const app={};
  r.context.sessionStorage=new FakeLocalStorage();
  const create=(i,j,seed,vow)=>{
    const hero=fusion.generateChild(LF.ORIGINS[i],LF.ORIGINS[j],{},seed);
    hero.name='Cendre';
    hero.legend=true;
    hero.vows=[vow];
    hero.mutation=null;
    return storage.completeRun(hero,makeResult(r,{victory:true,essence:1}));
  };
  const a=create(0,0,'QUAI','refuge');
  const b=create(1,1,'QUAI','dawn');
  assert.ok(a&&b&&a.id!==b.id);
  const pin=(ids,owner=app)=>inheritance.pins(owner,ids);
  return {r,LF,app,storage,fusion,inheritance,a,b,pin};
}
const ids=pair=>Array.from(pair,c=>c?.id||null);
const read=(duo,title)=>duo.rows.find(r=>r.title===title);

test('Épingles · deux homonymes, permutation, réouverture et suppression sans toucher à la campagne',()=>{
  const {r,storage,a,b,pin}=profile();
  assert.ok(storage.setDraft(intoRuntime(r,{mode:'campaign',child:a,step:'reveal',seed:a.seed})));
  const before=storage.export();
  assert.deepEqual(ids(pin()),[null,null]);
  assert.deepEqual(ids(pin([a.id,a.id])),[a.id,null]);
  assert.deepEqual(ids(pin(['unknown',b.id])),[null,b.id]);
  assert.deepEqual(ids(pin([a.id,b.id])),[a.id,b.id]);
  assert.deepEqual(ids(pin([b.id,a.id])),[b.id,a.id]);
  assert.deepEqual(ids(pin(undefined,{})),[b.id,a.id]);
  assert.equal(storage.export(),before);
  assert.ok(storage.removeHeir(a.id));
  assert.deepEqual(ids(pin()),[b.id,null]);
  assert.deepEqual(ids(pin(undefined,{})),[b.id,null]);
  assert.deepEqual(ids(pin(['',''])),[null,null]);
  assert.deepEqual(ids(pin(undefined,{})),[null,null]);
});

test('Épingles · session inaccessible ou altérée, absence de fuite entre deux profils',()=>{
  const {r,a,b,storage,pin}=profile();
  r.context.sessionStorage.getItem=()=>'{';
  assert.deepEqual(ids(pin()),[null,null]);
  Object.defineProperty(r.context,'sessionStorage',{get(){throw Error('session interdite');}});
  assert.deepEqual(ids(pin([a.id,b.id])),[a.id,b.id]);
  assert.deepEqual(ids(pin()),[a.id,b.id]);
  assert.deepEqual(ids(pin(undefined,{})),[null,null]);
  const imported=plain(storage.data);
  imported.createdAt='2020-04-04T20:20:00.000Z';
  storage.import(JSON.stringify(imported));
  assert.deepEqual(ids(pin()),[null,null]);
});

test('Héritage · deux voix du même dénouement restent distinctes, même après retrait des parents',()=>{
  const {r,storage,fusion,inheritance,a,b}=profile();
  b.vows=['dawn','refuge'];
  assert.ok(storage.addOrUpdateHeir(b));
  const child=fusion.generateChild(fusion.childAsOrigin(a),fusion.childAsOrigin(b),{},'G2');
  const sibling=fusion.generateChild(fusion.childAsOrigin(a),fusion.childAsOrigin(b),{},'G2B');
  assert.ok(storage.completeRun(child,makeResult(r,{chronicles:['crossroads:orchard','names:leave']})));
  assert.ok(storage.addOrUpdateHeir(sibling));
  const result=inheritance.compare(storage.data.dynasty.slice(2));
  assert.match(read(result,'Témoins du parent A').cells[0],/Le Refuge · Cendre · G1 · n° 1/);
  assert.match(read(result,'Témoins du parent B').cells[0],/Le Refuge · Cendre · G1 · n° 2/);
  assert.match(read(result,'Témoins du parent B').cells[0],/L’Aube dispersée/);
  assert.match(read(result,'Deux registres').cells[0],/Enraciner la coque/);
  assert.match(read(result,'Deux registres').cells[1],/En attente/);
  assert.match(read(result,'Chroniques').cells[0],/Rallumer les capsules/);
  const original=inheritance.compare([a,b]);
  assert.ok(original.preview.includes('Le dernier quai'));
  assert.deepEqual(plain(read(original,'Enfants directs').cells),['2','2']);
  assert.ok(storage.removeHeir(a.id));
  const updated=inheritance.compare(storage.load().dynasty.slice(1));
  assert.match(read(updated,'Témoins du parent A').cells[0],/hors archives/);
  assert.match(read(updated,'Témoins du parent B').cells[0],/n° 1/);
});

test('Équipement · changements dans l’arbre, compatibilité et malus effectif après mutation',()=>{
  const {LF,a,b,storage,inheritance,pin}=profile();
  const initial=inheritance.compare(pin([a.id,b.id]));
  assert.equal(read(initial,'Équipement').different,false);
  assert.match(read(initial,'Équipement').cells[0],/Sceau d’ambre/);
  a.mutation=LF.fusion.mutations.find(m=>m.effect==='phase');
  b.mutation=LF.fusion.mutations.find(m=>m.effect==='giant');
  assert.ok(storage.addOrUpdateHeir(inheritance.choose(a,'fang')));
  assert.ok(storage.addOrUpdateHeir(inheritance.choose(b,'boots')));
  const current=inheritance.compare(pin());
  assert.equal(read(current,'Équipement').different,true);
  assert.equal(read(current,'Mutation').different,true);
  assert.match(read(current,'Équipement').cells[0],/\+6 % de dégâts/);
  assert.match(read(current,'Équipement').cells[1],/\+7 % de vitesse/);
  const [reduced,immune]=read(current,'Effet actuel').cells;
  assert.match(reduced,/atténué de 50 %/);
  assert.match(reduced,/ralentie de 5 %/);
  assert.match(immune,/Mutation compatible/);
  assert.doesNotMatch(immune,/réduits de/);
});

test('Combat · mêmes valeurs initiales que le laboratoire, quel que soit le rang de campagne',()=>{
  const {LF,a,b,storage,inheritance,pin}=profile();
  Object.assign(storage.data.progression.legacy,{vitality:5,power:5,resonance:5});
  assert.ok(storage.save());
  const combat=[['PV maximum',p=>p.maxHp],['Dégâts de base',p=>p.damage],['Vitesse de base',p=>p.speed],
    ['Recharge d’esquive',p=>p.dashCooldownBase],['Recharge de fusion',p=>p.baseCooldowns.fusion]];
  const pair=pin([a.id,b.id]);
  for(const item of inheritance.options()){
    const candidates=pair.map(c=>inheritance.choose(LF.utils.deepClone(c),item.id));
    const profiles=candidates.map(c=>LF.ArenaGame.previewPlayer(c));
    for(const [index,hero] of candidates.entries()){
      const trial=new LF.bench.Trial(hero,{wave:3});
      for(const [,value] of combat)assert.equal(value(profiles[index]),value(trial.player));
    }
    const before=storage.export();
    const direct=inheritance.compare(candidates),reverse=inheritance.compare(candidates.slice().reverse());
    for(const [name,value] of combat){
      const metric=read(direct,name),other=read(reverse,name);
      assert.ok(Math.abs(value(profiles[1])-value(profiles[0])-metric.delta)<.011);
      assert.ok(metric.delta===-other.delta);
      assert.deepEqual(plain(metric.cells),plain(other.cells).reverse());
    }
    assert.equal(storage.export(),before);
  }
  assert.equal(pair[0].gear,'seal');
});

test('Écarts seuls · deux fiches anciennes identiques sont comparables sans matériel ni mutation',()=>{
  const {a,b,inheritance}=profile();
  const copy={...a,id:b.id};
  delete a.gear;
  delete copy.gear;
  const {rows}=inheritance.compare([a,copy]);
  assert.ok(rows.every(row=>!row.different&&!row.delta));
  assert.deepEqual([...new Set(rows.map(r=>r.section))],['Héritage','Combat','Famille']);
});
