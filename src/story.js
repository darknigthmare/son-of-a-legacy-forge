(function(){
  const LF=window.LF;
  const memories={
    glass:{name:'Sous le verre', icon:'shield', trace:'Traverser une salve de Null en esquive, puis tomber face à lui.', desc:'En esquivant à travers un tir, récupère 45 % de la recharge d’esquive. Une fois par esquive.'},
    breath:{name:'Dernier souffle',icon:'blast', trace:'Vaincre la Gueule avec moins d’un quart de ses PV.', desc:'Sous 25 % de vie, une onde repousse les ennemis et dissipe les tirs proches. Une fois par vague.'},
    hand:{name:'Main tendue',icon:'resonance',trace:'Tomber à la Couronne après y avoir activé la fusion.',desc:'La première fusion de la mission répète le pouvoir B après 0,85 s à 85 % de puissance.'}
  };
  const chapters=[
    {
      id:'names',title:'Les noms sous le verre',realm:'Nurserie brisée',
      scene:'À genoux, Null ouvre son plastron. Sur la face intérieure, des milliers de noms minuscules. « Personne ne les a réclamés », dit-il. Les capsules alentour s’éteignent une par une. Ton gant peut emporter les inscriptions ou rallumer les cuves.',
      choices:[
        ['engrave','Graver les noms','Tu portes désormais le registre des disparus.','Sur ma manche, je lis les noms que tu as sauvés. Le dernier est encore chaud.'],
        ['leave','Rallumer les capsules','Une veilleuse reste allumée pour chaque enfant.','Une capsule répond à ma voix. Tu as laissé la lumière pour mon retour.']
      ]
    },
    {
      id:'forgotten',title:'Le terrain des oubliés',realm:'Déchets génétiques',
      scene:'La Gueule recrache une médaille. Elle a le visage de ton parent. « À quoi ressemble une vie qu’on n’a pas jetée ? » demande le monstre avec cent voix. Tu peux lui apprendre un instant de triomphe ou le geste qui suit une chute.',
      choices:[
        ['win','Offrir un triomphe','Un sceau d’or éclaire les racines. Aucun souvenir de ton arbre ne disparaît.','La première créature des Déchets porte ton sceau. Je baisse mon arme un instant.'],
        ['loss','Montrer une esquive','Les petits Clones apprennent à rouler avant de toucher terre.','Les Clones savent déjà éviter le premier coup. Ils ont appris en te regardant.']
      ]
    },
    {
      id:'unique',title:'La place de l’Unique',realm:'Couronne de l’Unique',
      scene:'Le Progéniteur te tend la couronne. « Quand tous ces noms se contrediront, qui parlera pour eux ? » Les fractures du métal dessinent ton arbre. La couronne peut servir de refuge à ta branche ou devenir mille foyers.',
      choices:[
        ['keep','Garder la couronne','Un trône fendu veille sur ta branche.','Ton trône est vide. J’y ai laissé une place pour chaque enfant à venir.'],
        ['break','Partager les éclats','Le Berceau ouvre ses forges à toutes les lignées.','Les fragments de ta couronne brillent dans toutes les forges. J’ai choisi la mienne.']
      ]
    }
  ];
  const entries = traces => chapters.flatMap((chapter,index)=>{
    const choice=chapter.choices.find(([id])=>traces?.includes(chapter.id+':'+id));
    return choice?[{chapter,choice,index}]:[];
  });
  const inherited = child => LF.validation.sanitizeTraces(child.parents?.a,child.parents?.b);
  const own = game => LF.validation.sanitizeTraces(game.child,game);
  function init(game,source={}) {
    const traces=LF.validation.sanitizeTraces(source);
    Object.assign(game,traces,{
      memoryEquipped:inherited(game.child).memories.includes(source.memoryEquipped)?source.memoryEquipped:'',
      memoryOffered:!!source.memoryOffered, memoryHandUsed:!!source.memoryHandUsed,
      crossedRing:!!source.crossedRing, crownFusion:!!source.crownFusion,
      abilityUses:{a:0,b:0,fusion:0,...source.abilityUses},
      breathUsed:false, glassUsed:false
    });
  }
  function checkpoint(game) {
    const {memories,chronicles,memoryEquipped,memoryOffered,memoryHandUsed,crossedRing,crownFusion,abilityUses}=game;
    return {memories:[...memories],chronicles:[...chronicles],memoryEquipped,memoryOffered,
      memoryHandUsed,crossedRing,crownFusion,abilityUses:{...abilityUses}};
  }
  function learn(game,id) {
    if(game.callbacks.reverse || own(game).memories.includes(id))return;
    game.memories.push(id);
    game.announce('SOUVENIR ÉVEILLÉ',memories[id].name,1.8);
  }
  function crossed(game,projectile) {
    if(game.callbacks.reverse||game.player.dashTimer<=0)return;
    if(projectile.source?.bossType==='warden'&&game.boss===projectile.source)game.crossedRing=true;
    if(game.glassUsed||game.memoryEquipped!=='glass')return;
    game.glassUsed=true;
    const p=game.player;
    p.dashCooldown=Math.max(0,p.dashCooldown-p.dashCooldownBase*.45);
    game.addEffect('ring',p.x,p.y,18,98,'#a8feff',.4);
  }
  function wounded(game,oldHp) {
    const p=game.player, threshold=p.maxHp*.25;
    if(game.memoryEquipped!=='breath'||game.breathUsed||p.hp<=0||oldHp<threshold||p.hp>=threshold)return;
    game.breathUsed=true;
    const near=target=>LF.utils.distance(target.x,target.y,p.x,p.y)<235;
    for(const enemy of game.enemies)if(!enemy.dead&&enemy.behavior!=='boss'&&near(enemy))game.knockback(enemy,p.x,p.y,535);
    for(const shot of game.enemyProjectiles)if(near(shot))shot.dispelled=true;
    if(!game.processingShots)game.enemyProjectiles=game.enemyProjectiles.filter(shot=>!shot.dispelled);
    game.addEffect('shockwave',p.x,p.y,10,235,'#cbff9a',.6);
    game.announce('DERNIER SOUFFLE','Le souvenir repousse la salve.',1.2);
  }
  function fusion(game,auto) {
    game.abilityUses.fusion++;
    if(game.realmIndex===2&&game.waveActive)game.crownFusion=true;
    if(game.memoryEquipped!=='hand'||game.memoryHandUsed)return;
    game.memoryHandUsed=true;
    game.delayedActions.push({time:.85,fn:()=>{
      game.castElement(game.child.abilities.parentB.element,.85,'memory',true,auto);
      game.announce('MAIN TENDUE','Écho de '+game.child.parents.b.name,1.2);
    }});
  }
  function offer(game,item) {
    if(game.callbacks.reverse||item.reason!=='level'||game.memoryOffered)return;
    const candidates=inherited(game.child).memories;
    if(!candidates.length)return;
    game.memoryOffered=true;
    return candidates.map(id=>({...memories[id],id:'memory-'+id, memory:id}));
  }
  function decide(game,index,done) {
    const chapter=chapters[index];
    if(!game.callbacks.onChapter||game.callbacks.reverse||game.callbacks.lab||
      (index===1&&game.child.generation<2)||entries(own(game).chronicles).some(e=>e.index===index))return done();
    game.setPaused(true,'chapter');
    let resolved=false;
    game.callbacks.onChapter(index,choice=>{
      if(resolved||game.ended)return;
      if(choice!==null&&!chapter.choices.some(c=>c[0]===choice))return;
      resolved=true;
      if(choice){
        game.chronicles.push(chapter.id+':'+choice);
        game.callbacks.onDecision?.([...game.chronicles]);
      }
      game.setPaused(false);
      done();
    });
  }
  LF.story={memories,chapters,entries,inherited,init,checkpoint,learn,crossed,wounded,fusion,offer,decide};
})();
