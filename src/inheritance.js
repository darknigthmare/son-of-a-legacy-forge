(function(){
  'use strict';
  const LF=window.LF;
  const gear=[
    {id:'seal',icon:'shield',name:'Sceau d’ambre',desc:'Neutralise le défaut'},
    {id:'fang',icon:'power',name:'Croc solaire',desc:'+6 % de dégâts'},
    {id:'boots',icon:'speed',name:'Bottes du vent',desc:'+7 % de vitesse'}
  ];
  // Les anciennes fiches ont déjà le nom du défaut. Ne jamais analyser le
  // texte libre des descriptions pour définir un coefficient de combat.
  const traits={
    pyra:['overload','Quand A et B rechargent ensemble, marche ralentie de 10 %.'],
    nyx:['giant','PV de départ et maximum réduits de 6 % à la naissance.'],
    bront:['phase','Recharge de l’esquive augmentée de 0,16 s.'],
    volt9:['echo','Après un choc de 12 PV ou plus, A et B restent indisponibles au moins 0,8 s.'],
    glacia:['thirdElement','Après chaque blessure, marche ralentie de 10 % pendant 2 s.'],
    verdance:['ancestor','Après chaque blessure, soins réduits de 24 % pendant 3 s.'],
    abyss:['giant','Sous 35 % de vie, marche ralentie de 12 %.'],
    echo:['echo','En cas de blessure, ajoute 0,4 s aux recharges A et B déjà commencées.'],
    vesper:['thirdElement','Pendant l’aura de fusion, soins réduits de 30 %.'],
    aion:['phase','Les 2 premières secondes de l’aura de fusion ralentissent la marche de 14 %.'],
    fang:['overload','Sous 40 % de vie, les tirs de base dévient de 2° en alternance.'],
    mantis9:['ancestor','Soins reçus réduits de 12 %.']
  };
  const names=new Map(LF.ORIGINS.map(o=>[o.weakness.name,o.id]));
  function defect(child){
    const id=names.get(child.weakness.name);
    const [match,desc]=traits[id]||['','Ce trait ancien reste narratif.'];
    const mutation=LF.fusion.mutations.find(m=>m.effect===match);
    const compatible=child.mutation?.id===mutation?.id&&child.mutation?.effect===match;
    const severity=(!id||compatible)?0:(child.mutation ? .5 : 1);
    return {id,desc,mutation,severity};
  }

  function options(){return gear;}
  function choose(child,id){
    if(!gear.some(option=>option.id===id))throw Error('Équipement inconnu.');
    child.gear=id;
    child.code=LF.fusion.encodeChild(child);
    return child;
  }
  function status(child){
    const {id,severity}=defect(child);
    if(!id)return 'Trait ancien sans malus';
    if(!severity)return 'Mutation compatible · défaut neutralisé';
    if(!child.gear||child.gear==='seal')return 'Défaut neutralisé';
    return severity===1?'Défaut actif':'Défaut atténué de 50 %';
  }
  function summary(child){
    const item=gear.find(g=>g.id===child.gear)||gear[0];
    return child.weakness.name+' · '+item.name+' · '+status(child);
  }
  function equip(game){
    const {child,player:p}=game;
    const {id,severity}=defect(child);
    const strain=child.gear==='fang'||child.gear==='boots'?severity:0;
    game.strain=strain;
    game.defect=strain?id:null;
    if(child.gear==='fang')p.damage*=1.06;
    if(child.gear==='boots')p.speed*=1.07;
    if(game.defect==='nyx')p.hp=p.maxHp=p.maxHp*(1-.06*strain);
    if(game.defect==='bront')p.dashCooldownBase+=.16*strain;
  }
  function stride({defect:id,strain,player:p,fusionAura,time,weaknessUntil}){
    switch(id){
      case 'pyra':return p.cooldowns.a>0&&p.cooldowns.b>0?1-.1*strain:1;
      case 'glacia':return time<weaknessUntil?1-.1*strain:1;
      case 'abyss':return p.hp<p.maxHp*.35?1-.12*strain:1;
      case 'aion':return fusionAura>3.5?1-.14*strain:1;
      default:return 1;
    }
  }
  function hurt(game,loss){
    if(!game.defect||loss<=0||game.player.hp<=0)return;
    const {defect:id,strain,player:p}=game;
    if(id==='glacia'||id==='verdance')game.weaknessUntil=game.time+(id==='glacia'?2:3);
    else if(id==='volt9'&&loss>=12){
      for(const key of ['a','b'])p.cooldowns[key]=Math.max(.8*strain,p.cooldowns[key]);
    }else if(id==='echo'&&(p.cooldowns.a||p.cooldowns.b)){
      for(const key of ['a','b'])if(p.cooldowns[key]>0)p.cooldowns[key]+=.4*strain;
    }else return;
    if(!game.reducedMotion)game.addDamageText({x:p.x,y:p.y-46,value:game.child.weakness.name,color:'#ffa9be',life:.8,maxLife:.8,crit:false});
  }
  function recovery({defect:id,strain,fusionAura,time,weaknessUntil}){
    if(id==='verdance'&&time<weaknessUntil)return 1-.24*strain;
    if(id==='vesper'&&fusionAura>0)return 1-.3*strain;
    if(id==='mantis9')return 1-.12*strain;
    return 1;
  }
  function drift({defect:id,strain,player:p,stats}){
    if(id!=='fang'||p.hp>=p.maxHp*.4)return 0;
    return (Math.floor(stats.shots/p.projectileCount)%2?1:-1)*strain*Math.PI/90;
  }

  function text(parent,tag,line,cls=''){
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=line;
    parent.appendChild(el);
    return el;
  }
  function parent(info,hero){
    text(info,'small',hero.weakness.name,'parent-defect');
    if(hero.echoes?.length)text(info,'small',hero.echoes.map(e=>LF.story.echoes[e.ending].title).join(' · '),'parent-echoes');
  }
  function preview(info,a,b){
    if(!a||!b)return;
    const scene=LF.story.meeting({parents:{a,b}});
    if(scene)text(info,'strong',scene.title+' · Rencontre après Null en campagne.','parent-echoes');
  }
  function explain(root,child){
    const {desc,mutation}=defect(child);
    const origin=child.parents?.[child.weaknessSlot];
    text(root,'strong',child.weakness.name+(origin?' · '+origin.name+' ('+child.weaknessSlot.toUpperCase()+')':''),'defect-title');
    text(root,'p',desc+(mutation?' '+mutation.name+' annule ce défaut. Toute autre mutation réduit le malus de moitié.':''));
  }
  function kit(root,child,save,locked=false){
    root.classList.add('hereditary-kit');
    explain(root,child);
    const controls=text(root,'div','','gear-options');
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Équipement de '+child.name);
    const note=text(root,'div','','gear-status');
    note.setAttribute('role','status');
    const refresh=()=>{
      for(const btn of controls.children)btn.setAttribute('aria-pressed',String(btn.dataset.gear===(child.gear||'seal')));
      note.textContent=status(child)+(locked?' · Termine la mission de cet héritier pour changer son équipement.':'');
    };
    for(const option of gear){
      const btn=text(controls,'button','');
      btn.type='button';
      btn.dataset.gear=option.id;
      btn.disabled=locked;
      const canvas=text(btn,'canvas','');
      canvas.width=canvas.height=96;
      canvas.setAttribute('aria-hidden','true');
      LF.art.icon(canvas,option.icon);
      text(btn,'strong',option.name);
      text(btn,'span',option.desc);
      btn.onclick=()=>{
        if(option.id===(child.gear||'seal')||locked)return;
        const previous=child.gear, code=child.code;
        choose(child,option.id);
        if(!save()){
          if(previous===undefined)delete child.gear;
          else child.gear=previous;
          child.code=code;
          return;
        }
        LF.audio.play('select');
        refresh();
      };
    }
    refresh();
  }
  function reveal(app,root,child){
    kit(root,child,()=>app.persistDraft('reveal'));
    if(child.mutation)text(root,'p',child.mutation.name+' · '+child.mutation.desc,'gear-mutation');
  }
  function archive(app,root,child){
    const {activeRun,activeExpedition}=LF.storage.data;
    const locked=activeRun?.childId===child.id||activeExpedition?.child?.id===child.id;
    const details=text(root,'details','','branch-gear');
    const title=text(details,'summary',summary(child));
    const body=text(details,'div','');
    kit(body,child,()=>{
      if(!LF.storage.addOrUpdateHeir(child)){
        app.saveError('Changement d’équipement impossible.');
        return false;
      }
      title.textContent=summary(child);
      return true;
    },locked);
  }
  LF.inheritance={traits,options,choose,summary,equip,stride,hurt,recovery,drift,parent,preview,explain,reveal,archive};
})();
