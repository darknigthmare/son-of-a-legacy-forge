(function(){
  const LF=window.LF;
  const memories={
    glass:{name:'Sous le verre', icon:'shield', trace:'Traverser une salve de Null en esquive, puis tomber face à lui.', desc:'En esquivant à travers un tir, récupère 45 % de la recharge d’esquive. Une fois par esquive.'},
    breath:{name:'Dernier souffle',icon:'blast', trace:'Vaincre la Gueule avec moins d’un quart de ses PV.', desc:'Sous 25 % de vie, une onde repousse les ennemis et dissipe les tirs proches. Une fois par vague.'},
    hand:{name:'Main tendue',icon:'resonance',trace:'Tomber à la Couronne après y avoir activé la fusion.',desc:'La première fusion de la mission répète le pouvoir B après 0,85 s à 85 % de puissance.'}
  };
  // Les répliques appartiennent au jeu. Les archives ne contiennent que
  // des clés et les identités figées à la forge, jamais du texte exécutable.
  const echoes={
    refuge:{
      title:'Le Refuge', token:'Un pépin de verre',
      birth:'J’ai trouvé mon nom entre deux racines. Quelqu’un me gardait déjà une place au Verger.',
      scenes:[
        'Un pépin roule entre les noms. Une pousse minuscule s’accroche au gant de Null.',
        'La médaille sent la pomme. La Gueule se tait pour entendre le vent dans les branches.',
        'Une racine traverse le trône. Sous la couronne, la première fleur du Refuge s’ouvre.'
      ],
      replies:{
        engrave:'Je graverai leurs noms dans l’écorce, assez bas pour que les enfants les lisent.',
        leave:'Chaque capsule aura sa veilleuse et sa graine.',
        win:'Sur la médaille, je grave le jour où le Verger a donné son premier fruit.',
        loss:'J’apprends aux petits à rouler dans la mousse. Même tomber peut être doux.',
        keep:'Je plante le trône au milieu du Verger. Les branches feront le reste.',
        break:'Chaque éclat portera une graine du Refuge au-delà du mur.'
      }
    },
    dawn:{
      title:'L’Aube dispersée', token:'Un fragment de voûte',
      birth:'Cette nuit, cent navires ont répondu. L’un d’eux a laissé son cap vide pour moi.',
      scenes:[
        'Une radio crépite sous le plastron de Null. Au loin, un navire énumère ces mêmes noms.',
        'La médaille reçoit un signal. Derrière les cent voix de la Gueule, une enfant demande sa route.',
        'Dans chaque fissure de la couronne brille un monde différent. Un vaisseau attend ton signal.'
      ],
      replies:{
        engrave:'J’enverrai le registre à chaque navire. Que tous sachent qui ils cherchent.',
        leave:'Les veilleuses dessinent une carte. Un pilote y reconnaît sa maison.',
        win:'Je raconte le premier départ, quand personne ne savait encore piloter.',
        loss:'J’enseigne aux pilotes comment plonger entre deux étoiles mortes.',
        keep:'Je garde une fréquence ouverte pour les vaisseaux qui se perdent.',
        break:'Les éclats deviennent des balises. Les enfants inventent leur propre ciel.'
      }
    },
    concord:{
      title:'La Concorde', token:'Une clef enracinée',
      birth:'J’ai traversé le pont dans les deux sens. J’ai deux maisons et la même clef.',
      scenes:[
        'La serrure de la première cuve tourne. De l’autre côté du verre, une main tourne la même clef.',
        'Sur la médaille, le pont tremble sous deux pas. La Gueule se souvient du chemin du retour.',
        'Une enfant traverse la salle, pose une clef sur le trône et repart chercher sa sœur.'
      ],
      replies:{
        engrave:'J’écrirai chaque nom aux deux bouts du pont. Personne ne manquera à l’appel.',
        leave:'Chaque berge allume ses capsules pour guider l’autre.',
        win:'Je raconte à la Gueule le premier aller-retour. Elle me demande où commence le pont.',
        loss:'Je montre comment tomber et tendre la main à celle qui traverse derrière moi.',
        keep:'Le trône veillera sur le pont. Qui veut passer pourra aussi revenir.',
        break:'Je fais de chaque éclat une clef qui ouvre les deux rives.'
      }
    }
  };
  function responses(child,index){
    const voices=LF.fusion.echoes(child);
    if(!voices.length)return null;
    const voice=voices[index%voices.length];
    const echo=echoes[voice.ending];
    return {voice,echo,scene:echo.scenes[index]};
  }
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
  LF.story={memories,chapters,entries,echoes,responses,inherited,init,checkpoint,learn,crossed,wounded,fusion,offer,decide};
})();
