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
  // Le premier choix suit Null. La Gueule, la Couronne puis un descendant
  // répondent au même geste, même si les témoins quittent les archives.
  const crossroads=[
    {
      title:'Le dernier quai', pair:'Refuge × Aube dispersée',
      scene:'Sous les capsules de Null, un navire tient encore par une racine. Dans la soute, des enfants dorment au milieu des pépins de verre. Il reste assez de sève pour nourrir le Verger cet hiver ou porter le navire jusqu’au printemps.',
      choices:[
        {id:'orchard',name:'Enraciner la coque',promise:'Le quai deviendra la maison des dormeurs.',
          maw:'La Gueule recrache un hublot couvert de buée. Un enfant y a dessiné sa chambre, dans le ventre du navire.',
          crown:'Au pied du trône, les amarres ont fleuri. Sur le quai, on compte les années en récoltes.',
          letter:'Je dors dans la cabine du capitaine. Quand le vent passe entre les branches, le plancher tangue encore.'},
        {id:'convoy',name:'Trancher la racine',promise:'Les dormeurs partiront fonder un Verger au loin.',
          maw:'Une voix traverse les dents de la Gueule. Le navire a trouvé de l’eau. Les dormeurs réclament un nom pour la mer.',
          crown:'Un fruit tombe du ciel dans la couronne. Il contient la carte du premier Verger né loin du Berceau.',
          letter:'J’ai appris à nager avant de savoir ce qu’était une pomme. Puis notre premier arbre a donné des fruits.'}
      ]
    },
    {
      title:'La clef sous la langue', pair:'Refuge × Concorde',
      scene:'Dans sa capsule, une petite serre la clef du pont entre ses dents. Sur la rive du Verger, les siens te supplient de la cacher. Sur l’autre rive, une sœur attend, les poignets encore marqués par le Péager.',
      choices:[
        {id:'root',name:'Confier la clef aux racines',promise:'Le pont attendra que l’enfant choisisse de l’ouvrir.',
          maw:'La Gueule a reçu deux lettres. Les sœurs se les passent sous la terre, dans une enveloppe de feuilles.',
          crown:'Une lettre arrive au trône. « Aujourd’hui, je suis prête. » Le pont laisse passer les deux sœurs seules.',
          letter:'Les racines ont gardé ma première lettre. J’y demandais combien de temps on pouvait prendre pour dire oui.'},
        {id:'cross',name:'Ouvrir un passage maintenant',promise:'Sa sœur pourra traverser avant le retour du Péager.',
          maw:'La Gueule hésite. Les deux sœurs grattent à son palais, côte à côte, pour y dessiner la route des fugitifs.',
          crown:'Les sœurs accrochent leurs manches au trône. Une file de fugitifs remonte ce fil jusqu’au pont.',
          letter:'Mes deux mères ont cousu ma veste ensemble. Quand je me perds, je suis le fil jusqu’à la maison.'}
      ]
    },
    {
      title:'Le prix du retour', pair:'Aube dispersée × Concorde',
      scene:'La radio de Null rediffuse un appel de détresse. Le dernier pilote de l’Aube ne voit plus son ciel. Pour l’orienter, il faut décrocher la lanterne du pont. Pour le ramener, il faut plier le pont vers son navire et fermer les autres routes.',
      choices:[
        {id:'beacon',name:'Lancer la lanterne',promise:'Le pilote retrouvera sa route. Le pont restera dans le noir.',
          maw:'La Gueule siffle dans l’obscurité. Les passeurs lui répondent. Leurs voix balisent chaque marche du pont.',
          crown:'Une lumière fait le tour de la couronne. Le pilote veille maintenant sur les navires qui débordent de la carte.',
          letter:'Je reconnais chaque marche à son chant. Mon père, lui, a vu la lumière faire le tour du monde.'},
        {id:'harbor',name:'Plier le pont',promise:'Le navire deviendra un port où les voyageurs pourront se retrouver.',
          maw:'Sur la médaille, cent petits bateaux patientent bord à bord. Le pilote leur offre son pont pour la nuit.',
          crown:'Le navire a fait escale autour du trône. Chaque cabine est devenue un départ vers un monde différent.',
          letter:'Chez nous, une chambre sur deux ouvre sur une étoile. Tu m’as laissé la seule qui donne sur le port.'}
      ]
    }
  ];
  function meeting(child) {
    const pair=LF.validation.meeting(child?.parents?.a,child?.parents?.b);
    return pair && {...pair, ...crossroads[pair.index]};
  }
  function decision(traces) {
    for (const scene of crossroads) {
      const choice=scene.choices.find(c=>traces?.includes('crossroads:'+c.id));
      if (choice) return {scene,choice};
    }
    return null;
  }
  const inherited = child => LF.validation.sanitizeTraces(child.parents?.a,child.parents?.b);
  const own = game => LF.validation.sanitizeTraces(game.child,game);
  function init(game,source={}) {
    // Reforger la même graine en campagne conserve le premier choix
    // même lorsque le nouveau brouillon ne contient pas le palmarès.
    const {onChapter,lab,reverse,expansion,bench,academy}=game.callbacks;
    const archive=onChapter&&!lab&&!reverse&&!expansion&&!bench&&!academy
      ? LF.storage?.data?.dynasty.find(h=>h.id===game.child.id) : null;
    const traces=LF.validation.sanitizeTraces({chronicles:archive?.chronicles},source);
    Object.assign(game,traces,{
      memoryEquipped:inherited(game.child).memories.includes(source.memoryEquipped)?source.memoryEquipped:'',
      memoryOffered:!!source.memoryOffered, memoryHandUsed:!!source.memoryHandUsed,
      crossedRing:!!source.crossedRing, crownFusion:!!source.crownFusion,
      abilityUses:{a:0,b:0,fusion:0,...source.abilityUses},
      breathUsed:false, glassUsed:false,
      weaknessUntil:game.time+(source.weaknessLeft||0)
    });
  }
  function checkpoint(game) {
    const {memories,chronicles,memoryEquipped,memoryOffered,memoryHandUsed,crossedRing,crownFusion,abilityUses}=game;
    return {memories:[...memories],chronicles:[...chronicles],memoryEquipped,memoryOffered,
      memoryHandUsed,crossedRing,crownFusion,abilityUses:{...abilityUses},
      ...(game.weaknessUntil>game.time?{weaknessLeft:Math.min(3,game.weaknessUntil-game.time)}:{})};
  }
  function learn(game,id) {
    if(game.callbacks.reverse || game.callbacks.academy || own(game).memories.includes(id))return;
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
    const {onChapter,reverse,lab,academy,expansion,bench}=game.callbacks;
    if(!onChapter||reverse||lab||academy||expansion||bench||!chapters[index])return done();
    const decided=own(game).chronicles;
    const queue=[];
    if((index!==1||game.child.generation>=2)&&!entries(decided).some(e=>e.index===index)){
      const chapter=chapters[index];
      queue.push({index,id:chapter.id,options:chapter.choices.map(([id])=>id)});
    }
    if(index===0&&!decision(decided)){
      const scene=meeting(game.child);
      if(scene)queue.push({index:3,id:'crossroads',options:scene.choices.map(c=>c.id)});
    }
    if(!queue.length)return done();
    game.setPaused(true,'chapter');
    const next=()=>{
      const prompt=queue.shift();
      if(!prompt){game.setPaused(false);return done();}
      let resolved=false;
      onChapter(prompt.index,choice=>{
        if(resolved||game.ended)return;
        if(choice!==null&&!prompt.options.includes(choice))return;
        resolved=true;
        if(choice){
          game.chronicles.push(prompt.id+':'+choice);
          game.callbacks.onDecision?.([...game.chronicles]);
        }
        next();
      });
    };
    next();
  }
  LF.story={memories,chapters,entries,echoes,responses,crossroads,meeting,decision,inherited,init,checkpoint,learn,crossed,wounded,fusion,offer,decide};
})();
