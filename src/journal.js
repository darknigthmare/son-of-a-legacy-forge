(function(){
  const LF=window.LF;
  const {chapters,entries,memories}=LF.story;
  const escape=LF.utils.escapeHtml;
  const el=(tag,cls,html='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.innerHTML=html;
    return node;
  };
  function action(label,cls,handler){
    const button=el('button',cls);
    button.textContent=label;
    button.addEventListener('click',handler);
    return button;
  }
  const numerals=['I','II','III'];
  const artwork=index=>'<div class="page-art panel-'+index+'" aria-hidden="true"></div>';
  const illustration=index=>'<div class="crossroads" data-scene="'+index+'" aria-hidden="true"></div>';
  const allChoices=()=>new Set(LF.storage.data.dynasty.flatMap(child=>child.chronicles));
  const allMemories=()=>new Set(LF.storage.data.dynasty.flatMap(child=>child.memories));
  function chapter(app,index,finish){
    const game=app.activeGame;
    const scene=index===3?LF.story.meeting(game.child):null;
    const c=scene||chapters[index];
    const heading=scene?'DEUX REGISTRES · '+scene.pair:'CHRONIQUE '+numerals[index]+' · '+c.realm;
    const modal=el('div','modal-card story-dialog',(scene?illustration(scene.index):artwork(index))+
      '<div class="story-copy"><p class="eyebrow">'+heading+'</p><h3>'+c.title+'</h3><p>'+c.scene+'</p><div class="page-options"></div></div>');
    const choices=modal.querySelector('.page-options');
    const memory=!scene&&LF.story.responses(game.child,index);
    if(scene){
      const voices=[scene.left,scene.right].map(e=>escape(e.name)+' · '+LF.story.echoes[e.ending].title);
      choices.before(el('div','story-echo','<strong>'+voices.join('<br>')+'</strong>'));
    }
    if(memory){
      const inherited=el('div','story-echo','<strong>'+escape(memory.voice.name)+' · '+memory.echo.title+'</strong><p>'+memory.scene+'</p>');
      inherited.dataset.echo=memory.voice.ending;
      choices.before(inherited);
    }
    const select=key=>{
      if(!modal.isConnected)return;
      LF.audio.play('select');
      app.closeModal();
      finish(key);
    };
    const outcome=LF.story.decision(LF.validation.sanitizeTraces(game.child,game).chronicles);
    if(outcome&&(index===1||index===2)){
      choices.before(el('div','story-echo continuation','<strong>'+outcome.choice.name+'</strong><p>'+
        (index===1?outcome.choice.maw:outcome.choice.crown)+'</p>'));
    }
    const options=scene?scene.choices.map(o=>[o.id,o.name,o.promise]):c.choices;
    for(const [key,name,detail] of options){
      const choice=el('button','story-option','<strong>'+name+'</strong><span>'+detail+'</span>');
      if(memory)choice.appendChild(el('em','story-response','« '+memory.echo.replies[key]+' »'));
      if(scene?.index===0)choice.appendChild(el('em','story-response',
        key==='convoy'?'Après archivage · Escorter le navire':'Après archivage · Défendre la coque'));
      choice.dataset.choice=key;
      choice.onclick=()=>select(key);
      choices.appendChild(choice);
    }
    choices.appendChild(action('Passer sans décider','text-button skip-story',()=>select(null)));
    app.showModal(modal,{onEscape:()=>select(null)});
  }

  function traces(child,includeOwn=true){
    const block=el('section','trace-list');
    const add=(name,line)=>block.appendChild(el('div','trace-entry','<strong>'+escape(name)+'</strong><p>'+escape(line)+'</p>'));
    if(includeOwn){
      for(const {chapter,choice} of entries(child.chronicles))add(chapter.title+' · '+choice[1],choice[2]);
      const outcome=LF.story.decision(child.chronicles);
      if(outcome){
        const {choice,scene}=outcome;
        add(scene.title+' · '+choice.name,choice.promise);
        for(const {index} of entries(child.chronicles)){
          if(index===1)add('La Gueule répond',choice.maw);
          if(index===2)add('Sous la Couronne',choice.crown);
        }
      }
      for(const key of child.memories||[])add('Souvenir transmissible · '+memories[key].name,memories[key].desc);
    }else{
      const scene=LF.story.meeting(child);
      if(scene)add('Deux registres · '+scene.title,'Après Null, la campagne réunit les voix de '+scene.left.name+' et '+scene.right.name+'.');
    }
    for(const echo of LF.fusion.echoes(child)){
      const tale=LF.story.echoes[echo.ending];
      const message=el('article','trace-entry echo-entry',
        '<strong>'+escape(echo.name)+' · G'+echo.generation+' · '+tale.title+'</strong><p>« '+tale.birth+' »</p>');
      message.dataset.echo=echo.ending;
      for(const {choice,index} of entries(child.chronicles)){
        if(includeOwn && LF.story.responses(child,index).voice.ending===echo.ending){
          message.appendChild(el('p','echo-reply','<b>'+choice[1]+'</b> · '+tale.replies[choice[0]]));
        }
      }
      block.appendChild(message);
    }
    const seen=new Set();
    for(const parent of Object.values(child.parents||{})){
      if(seen.has(parent.id))continue;
      seen.add(parent.id);
      const outcome=LF.story.decision(parent.chronicles);
      if(outcome)add('Lettre à '+parent.name+' · '+outcome.choice.name,'« '+outcome.choice.letter+' »');
      for(const {choice} of entries(parent.chronicles))add('À '+parent.name,choice[3]);
      for(const key of parent.memories||[])add(parent.name+' transmet '+memories[key].name,memories[key].desc);
    }
    return block;
  }
  // Une fenêtre sur trois générations. Les liens ne sont jamais résolus
  // récursivement et seules les fiches présentes peuvent être ouvertes.
  function branch(app,root,child,select){
    const {dynasty}=LF.storage.data;
    const relatives=new Map(dynasty.map(hero=>[hero.id,hero]));
    const card=(model,caption,current=false)=>{
      const known=model.generation>0?relatives.get(model.id):LF.ORIGINS.find(origin=>origin.id===model.id);
      const full=known && (known.generation||0)===model.generation && known.name===model.name ? known : null;
      const link=full && full.kind==='heir' && full.generation!==child.generation;
      const item=el(link?'button':'div','branch-link'+(current?' branch-current':''));
      if(full){
        const portrait=el('canvas','');
        portrait.width=portrait.height=120;
        portrait.setAttribute('aria-hidden','true');
        if(full.kind==='origin')LF.render.drawPortrait(portrait,full);
        else {
          const draw=()=>{
            const ctx=portrait.getContext('2d');
            ctx.clearRect(0,0,120,120);
            LF.art.heir(ctx,full,60,60,119,full.legend?'legend':'heirs');
          };
          draw();
          LF.art.whenReady(portrait,draw);
          if(full.legend)LF.art.poseReady('legend',draw);
        }
        item.appendChild(portrait);
      }
      item.appendChild(el('span','branch-caption','<small>'+caption+' · '+(model.generation?'G'+model.generation:'Origine')+
        '</small><strong>'+escape(model.name)+'</strong>'+(!full?'<small>Hors archives</small>':'')));
      if(link){
        item.dataset.relative=full.id;
        item.onclick=()=>select(full,true);
      }
      return item;
    };
    const offspring=dynasty.filter(hero=>hero.generation>child.generation &&
      Object.values(hero.parents).some(p=>p.id===child.id&&p.generation===child.generation&&p.name===child.name));
    const parents=el('div','branch-kin branch-parents');
    const {a,b}=child.parents;
    if(a.id===b.id)parents.appendChild(card(a,'Parents A et B'));
    else parents.append(card(a,'Parent A'),card(b,'Parent B'));
    const current=el('div','branch-focus');
    current.appendChild(card(child,child.legend?'Légende':'Héritier',true));
    const controls=el('div','branch-actions');
    controls.appendChild(action('Forger sa descendance','secondary-button branch-forge',
      ()=>app.beginFusion('campaign',LF.fusion.childAsOrigin(child))));
    const profile=action('Voir la fiche','text-button branch-profile',()=>{
      const title=root.querySelector('.detail-body h3');
      title.tabIndex=-1;
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'center'});
    });
    controls.appendChild(profile);
    current.appendChild(controls);
    const children=el('div','branch-kin branch-children');
    if(!offspring.length)children.appendChild(el('p','','Aucun descendant direct dans les archives.'));
    for(const next of offspring.slice(0,2))children.appendChild(card(next,'Enfant'));
    if(offspring.length>2){
      const others=el('label','branch-picker','<span>Explorer les '+offspring.length+' enfants</span><select></select>');
      const list=others.querySelector('select');
      list.add(new Option('Choisir une branche',''));
      for(const hero of offspring)list.add(new Option(hero.name+' · G'+hero.generation+' · '+hero.seed,hero.id));
      list.onchange=()=>{if(list.value)select(relatives.get(list.value),true);};
      children.appendChild(others);
    }
    const panel=el('section','lineage-map');
    panel.setAttribute('aria-label','Filiation de '+child.name);
    const tree=el('div','branch-path');
    tree.append(parents,current,children);
    panel.appendChild(tree);
    const received=LF.fusion.echoes(child), vows=LF.fusion.vows(child);
    const stories=[...new Set([...vows,...received.map(e=>e.ending)])];
    const narrative=el('div','branch-narrative');
    if(stories.length){
      const selector=el('div','branch-choices'),record=el('section','branch-record');
      record.setAttribute('aria-live','polite');
      narrative.append(selector,record);
      const display=key=>{
        const witness=received.find(e=>e.ending===key);
        const tale=LF.story.echoes[key],own=vows.includes(key);
        for(const entry of selector.children)entry.setAttribute('aria-pressed',String(entry.dataset.echo===key));
        narrative.dataset.echo=key;
        const origin=own?'Dénouement de '+child.name:'Héritage de '+witness.name+' · G'+witness.generation;
        record.innerHTML='<small>'+escape(origin)+'</small><h3>'+tale.token+'</h3>'+
          '<p>'+(own?LF.expansion.endings[key].text:'« '+tale.birth+' »')+'</p>';
        if(own)record.appendChild(el('p','branch-future','Ses futurs enfants recevront ce récit.'));
        if(witness && own){
          const note=el('p','branch-future');
          note.textContent='Ce choix fait écho à celui de '+witness.name+' · G'+witness.generation+'.';
          record.appendChild(note);
        }
      };
      for(const key of stories){
        const entry=action(LF.story.echoes[key].title,'branch-choice',()=>display(key));
        entry.dataset.echo=key;
        selector.appendChild(entry);
      }
      display(stories[0]);
    }else{
      const hint=el('div','branch-record','<small>Héritage des Royaumes perdus</small><p>'+
        (child.legend?'Achève une traversée avec cette Légende pour transmettre son dénouement aux enfants forgés ensuite.':
        'Une victoire dans les Fractures ouvre les Royaumes perdus. Les futurs enfants de ta Légende porteront le souvenir de sa traversée.')+'</p>');
      if(child.legend)hint.appendChild(action('Ouvrir les Royaumes perdus','text-button',()=>LF.expansion.hub(app,child.id)));
      narrative.appendChild(hint);
    }
    panel.appendChild(narrative);
    const meeting=LF.story.meeting(child);
    if(meeting){
      const decision=LF.story.decision(child.chronicles);
      narrative.appendChild(el('div','branch-record crossroads-record','<small>Deux registres · '+meeting.title+'</small><p>'+
        (decision?'<b>'+decision.choice.name+'</b> · '+decision.choice.promise:'Après Null en campagne, deux témoins réclament ton aide.')+'</p>'));
    }
    LF.quay.link(app,narrative,child);
    LF.inheritance.archive(app,narrative,child);
    LF.inheritance.compareBranches(app,root,child,select,controls,panel);
    const old=root.querySelector('.lineage-map');
    if(old)old.replaceWith(panel);
    else root.querySelector('.dynasty-summary').after(panel);
    return panel;
  }

  function menu(app,node){
    const choices=allChoices(),reverse=LF.storage.data.progression.reverse;
    const unlocked=LF.storage.data.dynasty.some(c=>c.legend);
    const count=chapters.filter(c=>c.choices.some(([key])=>choices.has(c.id+':'+key))).length;
    const pages=node.querySelector('.menu-journal');
    pages.textContent='Chroniques · '+count+'/3';
    pages.onclick=()=>journal(app);
    const button=node.querySelector('.menu-reverse');
    button.textContent='Archives inversées'+(unlocked?' · '+reverse.best+'/3':'');
    button.classList.toggle('awakened',unlocked);
    button.onclick=()=>reverseHub(app);
    if(choices.has('unique:break'))node.classList.add('shared-crown');
    else if(choices.has('unique:keep'))node.classList.add('kept-crown');
  }
  function screen(app,title,kicker,kind){
    const node=app.mount(el('section','journal screen-enter '+kind,
      '<div class="section-heading"><div><p class="eyebrow">'+kicker+'</p><h2>'+title+'</h2></div></div>'),kind,kicker);
    node.querySelector('.section-heading').appendChild(action('Retour au menu','ghost-button close-journal',()=>app.showMenu()));
    return node;
  }
  function journal(app){
    const node=screen(app,'Chroniques de la Rupture','LES VOIX DU BERCEAU','story-book');
    const grid=el('div','journal-pages');
    const requirements=['Vaincre Null et ses renforts.','Vaincre la Gueule avec un descendant de génération 2 ou plus.','Vaincre le Progéniteur et ses derniers renforts.'];
    for(const [i,c] of chapters.entries()){
      const witnesses=LF.storage.data.dynasty.filter(hero=>entries(hero.chronicles).some(e=>e.index===i));
      const article=el('article','book-page',artwork(i)+'<div class="page-text"><p class="eyebrow">'+numerals[i]+' · '+c.realm+'</p><h3>'+c.title+'</h3><p>'+(witnesses.length?c.scene:requirements[i])+'</p></div>');
      const copy=article.querySelector('.page-text');
      for(const [id,title,ending] of c.choices){
        const heroes=witnesses.filter(h=>h.chronicles.includes(c.id+':'+id));
        if(!heroes.length)continue;
        const btn=el('button','story-option','<strong>'+title+' · '+escape(heroes[0].name)+'</strong><span>'+ending+'</span>');
        btn.onclick=()=>app.showDynasty(heroes[0].id);
        copy.appendChild(btn);
      }
      grid.appendChild(article);
    }
    node.appendChild(grid);
    const scenes=LF.story.crossroads;
    const seen=LF.storage.data.dynasty.map(child=>({child,resolution:LF.story.decision(child.chronicles)}));
    const resolved=new Set(seen.filter(e=>e.resolution).map(e=>e.resolution.choice.id));
    node.appendChild(el('div','journal-sub','<p class="eyebrow">DEUX REGISTRES · '+resolved.size+'/6 RÉPONSES</p><h3>Quand les témoins se contredisent</h3><p>Réunis deux parents distincts porteurs de dénouements différents. En campagne, après Null, un second choix réunit leurs témoins. Pour essayer l’autre voie, forge un enfant avec une autre graine.</p>'));
    const books=el('div','journal-pages');
    for(const [index,scene] of scenes.entries()){
      const witnesses=seen.filter(entry=>entry.resolution?.scene===scene);
      const article=el('article','book-page',illustration(index)+'<div class="page-text"><p class="eyebrow">'+scene.pair+'</p><h3>'+scene.title+'</h3><p>'+
        (witnesses.length?scene.scene:'Aucun témoin de cette rencontre dans les archives.')+'</p></div>');
      for(const choice of scene.choices){
        const witness=witnesses.find(entry=>entry.resolution.choice===choice);
        if(!witness)continue;
        const btn=el('button','story-option','<strong>'+choice.name+' · '+escape(witness.child.name)+'</strong><span>'+choice.promise+'</span>');
        btn.onclick=()=>app.showDynasty(witness.child.id);
        article.querySelector('.page-text').appendChild(btn);
      }
      books.appendChild(article);
    }
    node.appendChild(books);
    LF.quay.shelf(app,node);
    node.appendChild(el('div','journal-sub','<p class="eyebrow">TRANSMISSION</p><h3>Les gestes qui survivent</h3><p>Un héritier peut proposer ses souvenirs à ses enfants, même après une défaite. Au premier choix de niveau, un seul souvenir peut remplacer une carte. Les parcours libres ne modifient aucune archive.</p>'));
    const remembered=allMemories();
    const skills=el('div','journal-pages');
    for(const [id,m] of Object.entries(memories)){
      const skill=el('article','memory-entry','<canvas width="112" height="112" aria-hidden="true"></canvas><p class="eyebrow">'+(remembered.has(id)?'ARCHIVÉ':'À ÉVEILLER')+'</p><h3>'+m.name+'</h3><p>'+m.trace+'</p><p>'+m.desc+'</p>');
      LF.art.icon(skill.querySelector('canvas'),m.icon);
      skills.appendChild(skill);
    }
    node.appendChild(skills);
    node.appendChild(action('Consulter les Archives inversées','secondary-button journal-next',()=>reverseHub(app)));
  }

  const gesture={a:'Pouvoir A',b:'Pouvoir B',fusion:'Fusion'};
  function reverseHub(app,selectedId=null,selectedGift='a'){
    const legends=LF.storage.data.dynasty.filter(c=>c.legend);
    const record=LF.storage.data.progression.reverse;
    const node=screen(app,'Archives inversées','APRÈS LA COURONNE','reverse-hub');
    const panel=el('section','reverse-panel',artwork(3)+'<div class="reverse-copy"><p class="eyebrow">RECORD · '+record.best+'/3 &nbsp; / &nbsp; VICTOIRES · '+record.wins+'</p><h3>Le dernier prototype</h3><p>Remonte les Fractures avec le reflet d’une Légende. Ta campagne reste intacte. Les trois épreuves se jouent d’une traite, sans point de reprise.</p><ol><li>Déjoue le reflet qui imite ton pouvoir favori.</li><li>Protège le Clone pendant 18 secondes. Reste près de lui pour le soigner.</li><li>Active ton geste dans le cercle, puis terrasse Null avec le prototype.</li></ol></div>');
    node.appendChild(panel);
    const body=panel.querySelector('.reverse-copy');
    if(record.wins>0)body.appendChild(el('p','trace-entry','Dernier geste transmis · '+gesture[record.gift]));
    if(!legends.length){
      body.appendChild(el('p','reverse-lock','Une Légende est requise. Remporte les douze vagues en campagne ou importe le code d’un héros victorieux.'));
      body.appendChild(action('Ouvrir la forge','primary-button reverse-locked',()=>app.beginFusion('campaign')));
      return;
    }
    const controls=el('div','archive-inputs','<label>Légende<select class="choose-legend"></select></label><label>Geste à transmettre<select class="choose-gift"></select></label>');
    const legendSelect=controls.querySelector('.choose-legend'), giftSelect=controls.querySelector('.choose-gift');
    for(const hero of legends)legendSelect.add(new Option(hero.name+' · G'+hero.generation,hero.id));
    if(legends.some(h=>h.id===selectedId))legendSelect.value=selectedId;
    const prompt=el('p','mirror-note');
    const current=()=>legends.find(h=>h.id===legendSelect.value);
    const update=()=>{
      const hero=current(), mirror=LF.ReverseGame.mirrorFor(hero);
      prompt.textContent=mirror?'Le reflet connaît déjà ton geste le plus fréquent · '+gesture[mirror]+'.':'Le reflet apprendra ton geste pendant le duel.';
      giftSelect.replaceChildren();
      for(const [id,key] of [['a','parentA'],['b','parentB'],['fusion','fusion']])
        giftSelect.add(new Option(gesture[id]+' · '+hero.abilities[key].name,id));
    };
    legendSelect.onchange=update;
    update();
    giftSelect.value=selectedGift;
    body.append(controls,prompt,action('Franchir le miroir','primary-button reverse-start',()=>startReverse(app,current(),giftSelect.value)));
  }
  function startReverse(app,legend,gift){
    const child=LF.utils.deepClone(legend);
    const node=app.mount(app.template('gameTemplate'),'game','ARCHIVES INVERSÉES');
    node.classList.add('reverse-mode');
    app.resultHandled=false;
    const game=new LF.ReverseGame(node.querySelector('#gameCanvas'),child,node,{
      gift,reverse:true,quality:LF.storage.data.settings.quality,
      onPause:()=>app.showPauseModal(game),
      onEnd:result=>{
        if(game!==app.activeGame||app.resultHandled)return;
        app.resultHandled=true;
        const saved=LF.storage.recordReverse(child.id,result.cleared,gift);
        const summary=screen(app,result.victory?'Un geste demeure':'Le miroir se referme','ARCHIVES INVERSÉES','reverse-result');
        const panel=el('section','reverse-panel',artwork(3)+'<div class="reverse-copy"><p class="eyebrow">'+result.cleared+' / 3 ÉPREUVES · '+LF.utils.formatTime(result.time)+'</p><h3>'+escape(child.name)+'</h3><p class="reverse-epilogue">'+escape(result.epilogue)+'</p><p>'+result.kills+' éliminations · '+LF.utils.formatNumber(result.score)+' points</p><p>'+(result.victory?'Geste transmis · '+gesture[gift]:'Ta Légende et ta campagne restent intactes.')+'</p></div>');
        const body=panel.querySelector('.reverse-copy');
        if(!saved){
          app.saveError('Le bilan des Archives n’a pas pu être enregistré.');
          const retry=action('Réessayer l’enregistrement','ghost-button',()=>{
            if(LF.storage.recordReverse(child.id,result.cleared,gift)){retry.remove();app.toast('Record enregistré.');}
            else app.saveError('Enregistrement impossible.');
          });
          body.appendChild(retry);
        }
        body.appendChild(action('Retour au miroir','primary-button reverse-again',()=>reverseHub(app,child.id,gift)));
        summary.appendChild(panel);
      }
    });
    app.activeGame=game;
    game.start();
  }
  LF.journal={chapter,menu,traces,branch,journal,reverseHub,allChoices,allMemories};
})();
