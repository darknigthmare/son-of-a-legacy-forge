(function(){
  'use strict';
  const LF=window.LF;
  const gear=[
    {id:'seal',icon:'shield',name:'Sceau d’ambre',desc:'Neutralise le défaut'},
    {id:'fang',icon:'power',name:'Croc solaire',desc:'+6 % de dégâts'},
    {id:'boots',icon:'speed',name:'Bottes du vent',desc:'+7 % de vitesse'}
  ];
  const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
  const fmt=value=>number.format(value);
  // Les anciennes fiches ont déjà le nom du défaut. Ne jamais analyser le
  // texte libre des descriptions pour définir un coefficient de combat.
  const traits={
    pyra:['overload',m=>'Quand A et B rechargent ensemble, marche ralentie de '+10*m+' %.'],
    nyx:['giant',m=>'PV de départ et maximum réduits de '+6*m+' % à la naissance.'],
    bront:['phase',m=>'Recharge de l’esquive augmentée de '+fmt(.16*m)+' s.'],
    volt9:['echo',m=>'Après un choc de 12 PV ou plus, A et B restent indisponibles au moins '+fmt(.8*m)+' s.'],
    glacia:['thirdElement',m=>'Après chaque blessure, marche ralentie de '+10*m+' % pendant 2 s.'],
    verdance:['ancestor',m=>'Après chaque blessure, soins réduits de '+24*m+' % pendant 3 s.'],
    abyss:['giant',m=>'Sous 35 % de vie, marche ralentie de '+12*m+' %.'],
    echo:['echo',m=>'En cas de blessure, ajoute '+fmt(.4*m)+' s aux recharges A et B déjà commencées.'],
    vesper:['thirdElement',m=>'Pendant l’aura de fusion, soins réduits de '+30*m+' %.'],
    aion:['phase',m=>'Les 2 premières secondes de l’aura de fusion ralentissent la marche de '+14*m+' %.'],
    fang:['overload',m=>'Sous 40 % de vie, les tirs de base dévient de '+2*m+'° en alternance.'],
    mantis9:['ancestor',m=>'Soins reçus réduits de '+12*m+' %.']
  };
  const names=new Map(LF.ORIGINS.map(o=>[o.weakness.name,o.id]));
  function defect(child){
    const id=names.get(child.weakness.name);
    const [match,describe]=traits[id]||['',()=> 'Ce trait ancien reste narratif.'];
    const mutation=LF.fusion.mutations.find(m=>m.effect===match);
    const compatible=child.mutation?.id===mutation?.id&&child.mutation?.effect===match;
    const severity=(!id||compatible)?0:(child.mutation ? .5 : 1);
    const risk=severity&&child.gear&&child.gear!=='seal'?describe(severity):'';
    return {id,desc:describe(1),mutation,severity,risk};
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
  // Les épingles restent dans cet onglet. Seuls les identifiants sont
  // mémorisés afin de toujours relire l’équipement et les récits actuels.
  function pins(app,ids){
    const {createdAt,dynasty}=LF.storage.data;
    const key=LF.storage.key+'-comparison';
    let prior=app.branchPins;
    if(!prior){
      try{prior=JSON.parse(window.sessionStorage.getItem(key));}catch{}
    }
    const saved=prior?.owner===createdAt&&Array.isArray(prior.ids)?prior.ids:[];
    const slots=[0,1].map(i=>dynasty.find(hero=>hero.id===(ids||saved)[i])||null);
    if(slots[0]===slots[1])slots[1]=null;
    const record={owner:createdAt,ids:slots.map(c=>c?.id||'')};
    app.branchPins=record;
    if(ids||saved.some((id,i)=>record.ids[i]!==id)){
      try{window.sessionStorage.setItem(key,JSON.stringify(record));}catch{}
    }
    return slots;
  }

  const kin=person=>person.name+' · '+(person.generation?'G'+person.generation:'Origine');
  const list=items=>items.length?items.join('\n'):'—';
  function compare(heroes){
    const {dynasty}=LF.storage.data;
    const records=new Map(dynasty.map((h,n)=>[h.id,{hero:h,index:n+1}]));
    const matches=(a,b)=>a?.id===b.id&&a.generation===b.generation&&a.name===b.name;
    const identity=person=>{
      if(!person.generation)return kin(person);
      const archive=records.get(person.id);
      return kin(person)+(matches(archive?.hero,person)?' · n° '+archive.index:' · hors archives');
    };
    const related=(child,parent)=>Object.values(child.parents).some(p=>matches(p,parent));
    const witness=parent=>list((parent.echoes||[]).map(e=>LF.story.echoes[e.ending].title+' · '+identity(e)));
    const memory=keys=>list(keys.map(k=>LF.story.memories[k].name));
    const players=heroes.map(LF.ArenaGame.previewPlayer);
    const rows=[];
    function row(section,title,read,unit=''){
      const values=heroes.map(read);
      const numeric=typeof values[0]==='number';
      const displayed=numeric?values.map(value=>Math.round((value+Number.EPSILON)*100)/100):values;
      const cells=displayed.map(value=>numeric?fmt(value)+unit:value);
      const delta=numeric?Number((displayed[1]-displayed[0]).toFixed(2)):0;
      rows.push({section,title,cells,different:cells[0]!==cells[1],delta});
    }
    row('Héritage','Équipement',c=>{
      const item=gear.find(g=>g.id===c.gear)||gear[0];
      return item.name+'\n'+item.desc;
    });
    row('Héritage','Mutation',c=>c.mutation?c.mutation.name+'\n'+c.mutation.desc:'Aucune mutation');
    row('Héritage','Faiblesse',c=>c.weakness.name+(c.weaknessSlot?' · '+c.parents[c.weaknessSlot].name:''));
    row('Héritage','Effet actuel',c=>[status(c),defect(c).risk].filter(Boolean).join('\n'));
    row('Héritage','Témoins du parent A',c=>witness(c.parents.a));
    row('Héritage','Témoins du parent B',c=>witness(c.parents.b));
    row('Héritage','Fins personnelles',c=>list(LF.fusion.vows(c).map(key=>LF.story.echoes[key].title)));
    row('Héritage','Deux registres',c=>{
      const scene=LF.story.meeting(c);
      return scene?scene.title+'\n'+(LF.story.decision(c.chronicles)?.choice.name||'En attente'):'Aucune rencontre';
    });
    for(const [key,name] of Object.entries({vitality:'Vitalité',power:'Puissance',speed:'Vitesse',control:'Contrôle'})){
      row('Combat',name,c=>c.stats[key],' / 13');
    }
    row('Combat','PV maximum',(_,i)=>players[i].maxHp);
    row('Combat','Dégâts de base',(_,i)=>players[i].damage);
    row('Combat','Vitesse de base',(_,i)=>players[i].speed,' px/s');
    row('Combat','Critique',(_,i)=>Math.min(1,players[i].critChance)*100,' %');
    row('Combat','Recharge d’esquive',(_,i)=>players[i].dashCooldownBase,' s');
    row('Combat','Recharge de fusion',(_,i)=>players[i].baseCooldowns.fusion,' s');
    row('Combat','Fusion',c=>c.abilities.fusion.name);
    row('Combat','Ultime du double',c=>LF.pure.forChild(c)?.name||'—');
    row('Combat','Forme légendaire',c=>LF.legend.forms[c.element].name);
    row('Famille','Origines de la lignée',c=>list(Object.values(c.parents).map(identity)));
    row('Famille','Enfants directs',c=>dynasty.filter(h=>h.generation>c.generation&&related(h,c)).length);
    row('Famille','Affinités',c=>[...new Set([c.element,c.secondaryElement,c.thirdElement].filter(Boolean))].map(k=>LF.ELEMENTS[k].name).join(' · '));
    row('Famille','Éducation',c=>[c.education.mentorName,c.education.disciplineName,c.education.eventName].join('\n'));
    row('Famille','Souvenirs reçus',c=>memory(LF.story.inherited(c).memories));
    row('Famille','À transmettre',c=>memory(c.memories));
    row('Famille','Chroniques',c=>list(LF.story.entries(c.chronicles).map(entry=>entry.choice[1])));
    row('Famille','Victoires',c=>c.victories);
    row('Famille','Défaites',c=>c.defeats);
    row('Famille','Record',c=>c.bestScore);
    const [a,b]=heroes.map(LF.fusion.childAsOrigin);
    const meeting=LF.story.meeting({parents:{a,b}});
    const preview=LF.fusion.getSynergy(a,b).name+' · '+(meeting?meeting.title+' après Null':'Aucune rencontre des deux registres');
    return {rows,preview};
  }

  function button(root,label,cls,callback){
    const element=text(root,'button',label,cls);
    element.type='button';
    element.onclick=callback;
    return element;
  }
  function showComparison(app,heroes,select){
    const {rows,preview}=compare(heroes);
    const modal=document.createElement('div');
    modal.className='modal-card pin-dialog';
    const header=text(modal,'div','','pin-header');
    text(header,'h3','Comparer les branches');
    button(header,'Fermer','ghost-button pin-close',()=>app.closeModal());
    const portraits=text(modal,'div','','pin-portraits');
    for(const [i,hero] of heroes.entries()){
      const slot=i?'B':'A';
      const portrait=button(portraits,'','pin-hero',()=>{
        app.closeModal();
        select(hero,true);
      });
      const canvas=text(portrait,'canvas','');
      canvas.width=canvas.height=164;
      canvas.setAttribute('aria-hidden','true');
      LF.render.drawPortrait(canvas,hero,{time:0});
      const heading=text(portrait,'span','');
      text(heading,'small',slot+' · G'+hero.generation+' · '+hero.seed);
      text(heading,'strong',hero.name);
      text(heading,'span',hero.legend?'Légende':'Héritier');
      portrait.setAttribute('aria-label','Afficher dans l’arbre · '+slot+' · '+kin(hero)+' · '+hero.seed);
    }
    const filters=text(modal,'div','','pin-filters');
    const panels=text(filters,'div','','pin-pages');
    panels.setAttribute('role','group');
    panels.setAttribute('aria-label','Aspect de la comparaison');
    let section='Héritage',different=false;
    for(const topic of [...new Set(rows.map(r=>r.section))]){
      button(panels,topic,'branch-choice',()=>{section=topic;draw();});
    }
    const toggle=button(filters,'Écarts seuls','branch-choice pin-differences',()=>{different=!different;draw();});
    const area=text(modal,'div','','pin-data');
    area.tabIndex=0;
    area.setAttribute('role','region');
    area.setAttribute('aria-label','Comparaison détaillée des héritiers');
    const draw=()=>{
      for(const btn of panels.children)btn.setAttribute('aria-pressed',String(btn.textContent===section));
      toggle.setAttribute('aria-pressed',String(different));
      area.replaceChildren();
      area.scrollTop=0;
      const visible=rows.filter(row=>row.section===section&&(!different||row.different));
      if(section==='Combat')text(area,'p','Niveau 1 avec équipement, sans rang permanent ni carte. Les écarts indiquent B moins A.','pin-info');
      if(!visible.length)text(area,'p','Aucun écart pour cette rubrique.','pin-info');
      else{
        const table=text(area,'table','','pin-table');
        text(table,'caption',section+' · '+(different?'Écarts seuls':'Toutes les valeurs'),'visually-hidden');
        const head=text(text(table,'thead',''),'tr','');
        for(const name of [section,'A · '+heroes[0].name,'B · '+heroes[1].name])text(head,'th',name).scope='col';
        const body=text(table,'tbody','');
        for(const row of visible){
          const line=text(body,'tr','',row.different?'pin-changed':'');
          text(line,'th',row.title).scope='row';
          text(line,'td',row.cells[0]);
          const last=text(line,'td',row.cells[1]);
          if(row.delta)text(last,'span',(row.delta>0?'+':'')+fmt(row.delta),'pin-delta');
        }
      }
      if(section==='Famille'){
        text(area,'p','Si ces deux parents sont choisis ensemble · '+preview,'pin-info');
        button(area,'Préparer ce duo à la forge','secondary-button pin-forge',()=>{
          app.closeModal();
          app.beginFusion('campaign',...heroes.map(LF.fusion.childAsOrigin));
        });
      }
      groups.textContent=section+' · '+visible.length+' lignes';
    };
    const groups=text(modal,'span','','visually-hidden');
    groups.setAttribute('role','status');
    draw();
    const foot=text(modal,'div','','pin-footer');
    text(foot,'span','Un portrait ouvre sa branche. Les essais utilisent des copies.');
    button(foot,'Essayer au laboratoire','secondary-button pin-lab',()=>{
      app.closeModal(false);
      LF.bench.open(app,null,heroes,()=>{
        app.showDynasty(heroes[0].id);
        const reopen=app.root.querySelector('.pin-compare');
        if(!reopen||reopen.disabled)return;
        reopen.focus();
        reopen.click();
      });
    });
    app.showModal(modal);
  }

  function compareBranches(app,root,child,select,controls,panel){
    const bar=text(panel,'section','','pin-bar');
    bar.setAttribute('aria-label','Héritiers épinglés');
    const status=text(bar,'div','','pin-count');
    status.setAttribute('role','status');
    const pin=button(controls,'','branch-choice branch-pin',()=>{
      const ids=pins(app).map(h=>h?.id||'');
      const current=ids.indexOf(child.id);
      if(current<0&&!ids.includes('')){
        menus[0].focus();
        return;
      }
      ids[current<0?ids.indexOf(''):current]=current<0?child.id:'';
      refresh(ids);
    });
    const menus=['A','B'].map((slot,i)=>{
      const label=text(bar,'label',slot);
      const menu=text(label,'select','','pin-'+slot.toLowerCase());
      menu.setAttribute('aria-label','Épingler en '+slot);
      menu.add(new Option('Choisir un héritier',''));
      for(const [n,hero] of LF.storage.data.dynasty.entries()){
        menu.add(new Option(kin(hero)+' · '+hero.seed+' · n° '+(n+1),hero.id));
      }
      menu.onchange=()=>{
        const ids=menus.map(el=>el.value);
        if(menu.value&&ids[1-i]===menu.value)ids[1-i]='';
        refresh(ids);
      };
      return menu;
    });
    const swap=button(bar,'Inverser','ghost-button pin-swap',()=>refresh(menus.map(e=>e.value).reverse()));
    const launch=button(bar,'Comparer','secondary-button pin-compare',()=>{
      const pair=pins(app);
      if(pair.every(Boolean))showComparison(app,pair,select);
    });
    const reset=button(bar,'Effacer','ghost-button pin-clear',()=>{
      refresh(['','']);
      menus[0].focus();
    });
    reset.setAttribute('aria-label','Effacer les deux épingles');
    function refresh(ids){
      const pair=pins(app,ids);
      const count=pair.filter(Boolean).length;
      const key=pair.findIndex(hero=>hero?.id===child.id);
      status.textContent=LF.storage.data.dynasty.length<2?'Il faut deux héritiers pour comparer.':'Épingles · '+count+'/2';
      menus.forEach((menu,i)=>{
        menu.value=pair[i]?.id||'';
        for(const entry of menu.options)entry.disabled=entry.value!==''&&entry.value===pair[1-i]?.id;
      });
      pin.setAttribute('aria-pressed',String(key>=0));
      pin.textContent=key>=0?'Détacher '+(key?'B':'A'):count===2?'Changer le duo':'Épingler en '+(!pair[0]?'A':'B');
      swap.disabled=launch.disabled=count<2;
      reset.disabled=!count;
      for(const tile of root.querySelectorAll('.heir-node')){
        const slot=pair.findIndex(hero=>hero?.id===tile.dataset.id);
        const badge=tile.querySelector('.pin-badge');
        if(slot<0)badge?.remove();
        else (badge||text(tile,'span','','pin-badge')).textContent='Épingle '+(slot?'B':'A');
      }
    }
    refresh();
  }
  LF.inheritance={traits,options,choose,summary,equip,stride,hurt,recovery,drift,parent,preview,explain,reveal,archive,pins,compare,compareBranches};
})();
