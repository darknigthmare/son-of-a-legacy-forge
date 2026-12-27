import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, emptyHud, makeCanvas, makeChild, makeResult, plain, intoRuntime } from './runtime.mjs';

function setup() {
  const runtime = createRuntime({ arena:true });
  const { LF } = runtime;
  const { storage, fusion } = LF;
  storage.load();
  const legend = storage.completeRun(makeChild(runtime,'CORONA'), makeResult(runtime,{ victory:true }));
  const descendant = (parent = legend, second = LF.ORIGINS[1]) =>
    fusion.generateChild(fusion.childAsOrigin(parent),second,{},'LUMIERE');
  const ending = (key, hero = legend, beforeFinish = () => {}) => {
    const game = new LF.LostGame(makeCanvas(),hero,emptyHud(),{
      quality:'low', onCheckpoint:point=>{ game.saved=storage.setExpedition(point); }
    });
    game.start();
    assert.ok(game.saved,storage.lastError?.message);
    Object.assign(game,{ realmIndex:2,wave:4,stage:'ending',relics:key==='concord'?['orchid','levy']:[] });
    game.emitCheckpoint('manual');
    assert.ok(game.saved,storage.lastError?.message);
    beforeFinish(game.runId);
    const ok = storage.finishExpedition(game.runId,key);
    game.stop();
    return ok;
  };
  return { runtime, LF, storage, fusion, legend, descendant, ending };
}

test('migration du schéma 4 avec les trois fins déjà ouvertes sans attribuer de témoin',()=>{
  const { runtime, storage, fusion, legend, descendant } = setup();
  const old=plain(storage.data);
  old.version='1.4.0';
  old.schemaVersion=4;
  delete old.progression.vows;
  old.progression.expansion={best:12,wins:3,losses:1,endings:['refuge','dawn','concord'],secrets:['orchid','levy']};
  runtime.localStorage.setItem(storage.key,JSON.stringify(old));
  const migrated=storage.load();
  assert.equal(migrated.schemaVersion, 7);
  assert.deepEqual(plain(migrated.progression.expansion),old.progression.expansion);
  assert.deepEqual(plain(migrated.progression.vows),[]);
  assert.deepEqual(plain(fusion.vows(legend)),[]);
  assert.deepEqual(plain(fusion.echoes(descendant())),[]);
  assert.equal(storage.lastWarnings.length,0);
});

for (const key of ['refuge','dawn','concord']) {
  test('la fin '+key+' voyage par la forge et les trois chapitres jusque chez les petits-enfants',()=>{
    const { LF, storage, fusion, legend, descendant, ending }=setup();
    const before=descendant();
    const initial=plain(storage.data.dynasty);
    assert.ok(ending(key));
    assert.deepEqual(plain(storage.data.dynasty),initial);
    assert.equal(storage.data.essence,120);
    const after=descendant();
    assert.notEqual(after.id,before.id);
    assert.equal(after.name,before.name);
    assert.deepEqual(plain(after.stats),plain(before.stats));
    assert.deepEqual(plain(fusion.echoes(before)),[]);
    const witness={ ending:key,id:legend.id,generation:1,name:legend.name };
    for(const child of [after,descendant(after),fusion.decodeChild(after.code)]){
      assert.deepEqual(plain(fusion.echoes(child)),[witness]);
      assert.equal(child.legend,false);
      for(const [i,chapter] of LF.story.chapters.entries()){
        const {voice,echo,scene}=LF.story.responses(child,i);
        assert.equal(voice.ending,key);
        assert.ok(scene.length>30);
        for(const [option] of chapter.choices)assert.ok(echo.replies[option].length>20);
      }
    }
  });
}

test('un brouillon reste daté de la sélection, la descendance garde les voix après suppression et import',()=>{
  const {runtime,storage,legend,ending,fusion,descendant}=setup();
  assert.ok(ending('refuge'));
  const parentA=fusion.childAsOrigin(legend);
  const parentB=runtime.LF.ORIGINS[2];
  const child=descendant();
  assert.ok(storage.addOrUpdateHeir(child));
  assert.ok(storage.setDraft(intoRuntime(runtime,{parentA,parentB})));
  assert.ok(ending('dawn'));
  assert.ok(storage.removeHeir(legend.id));
  const archive=storage.export();
  storage.import(archive);
  const profile=storage.load();
  assert.deepEqual(plain(profile.progression.vows),[]);
  const draft=fusion.generateChild(profile.activeDraft.parentA,profile.activeDraft.parentB,{},'FAMILY');
  for(const hero of [draft,profile.dynasty[0],fusion.decodeChild(child.code)]){
    assert.deepEqual(plain(fusion.echoes(hero).map(entry=>entry.ending)),['refuge']);
  }
  assert.equal(profile.dynasty.length,1);
});

test('la copie continue après retrait sans recréer de fiche ou distribuer son récit',()=>{
  const {storage,legend,ending}=setup();
  assert.ok(ending('refuge',legend,()=>assert.ok(storage.removeHeir(legend.id))));
  assert.equal(storage.data.dynasty.length,0);
  assert.equal(storage.data.essence,120);
  assert.deepEqual(plain(storage.data.progression.vows),[]);
});

test('deux branches, répétition et trois dénouements alternent sans cumul ni bonus indu',()=>{
  const {runtime,LF,storage,legend,ending,fusion,descendant}=setup();
  const other=storage.completeRun(makeChild(runtime,'AZUR'),makeResult(runtime,{victory:true}));
  assert.ok(ending('refuge'));
  assert.ok(ending('dawn'));
  assert.ok(ending('refuge'));
  assert.ok(ending('concord',other));
  assert.ok(ending('dawn',other));
  assert.deepEqual(plain(fusion.vows(legend)),['refuge','dawn']);
  assert.deepEqual(plain(fusion.vows(other)),['dawn','concord']);
  const mixed=descendant(legend,fusion.childAsOrigin(other));
  assert.deepEqual([0,1,2].map(i=>LF.story.responses(mixed,i).voice.ending),['refuge','dawn','concord']);
  assert.equal(fusion.echoes(mixed).length,3);
  assert.equal(fusion.echoes(descendant(legend,fusion.childAsOrigin(legend))).length,2);
  assert.equal(storage.data.essence,360);
  assert.equal(storage.data.progression.expansion.wins,5);
});

test('un code de Légende transmet son dénouement sans débloquer de fin ni donner d’Essence à la réception',()=>{
  const {storage,legend,fusion,ending,descendant}=setup();
  assert.ok(ending('concord'));
  const code=fusion.encodeChild(legend);
  assert.ok(storage.reset());
  const imported=storage.addOrUpdateHeir(fusion.decodeChild(code));
  assert.ok(imported);
  assert.deepEqual(plain(storage.data.progression.expansion.endings),[]);
  assert.equal(storage.data.essence,0);
  assert.equal(fusion.echoes(descendant(imported))[0].ending,'concord');
  assert.ok(storage.addOrUpdateHeir(legend));
  assert.equal(fusion.vows(storage.data.dynasty[0])[0],'concord');
});

test('quota avant le bilan, abandon et double validation ne créent aucune attribution fantôme',()=>{
  const {runtime,storage,legend,ending}=setup();
  let active;
  assert.equal(ending('refuge',legend,id=>{active=id;runtime.localStorage.failWrites=true;}),false);
  assert.deepEqual(plain(storage.data.progression.vows),[]);
  assert.equal(storage.data.essence,0);
  runtime.localStorage.failWrites=false;
  assert.ok(storage.finishExpedition(active));
  assert.equal(storage.finishExpedition(active,'refuge'),false);
  assert.deepEqual(plain(storage.data.progression.vows),[]);
  assert.equal(storage.data.essence,0);
});

test('liens de filiation malformés et dénouements incohérents sont refusés ou isolés',()=>{
  const {runtime,storage,legend,fusion,ending,descendant}=setup();
  assert.ok(ending('refuge'));
  const hero=descendant();
  const witness=plain(hero.parents.a.echoes[0]);
  for(const changes of [{ending:'invented'},{generation:2},{id:hero.id},{name:'Usurpé'}]){
    const malformed=plain(hero);
    malformed.parents.a.echoes=[{...witness,...changes}];
    assert.throws(()=>fusion.decodeChild(fusion.encodeChild(malformed)),/echoes/);
  }
  const old=plain(storage.data);
  for(const entry of [{legendId:'other',endings:['refuge']},{legendId:legend.id,endings:['dawn']},
    {legendId:legend.id,endings:['refuge','refuge']},{legendId:legend.id,endings:[]}]){
    old.progression.vows=[entry];
    const raw=JSON.stringify(old);
    runtime.localStorage.setItem(storage.key,raw);
    storage.load();
    assert.equal(storage.lastLoadError.code,'PARTIAL_SAVE');
    assert.equal(storage.export(),raw);
    assert.equal(storage.data.dynasty.length,1);
    assert.deepEqual(plain(storage.data.progression.vows),[]);
  }
});
