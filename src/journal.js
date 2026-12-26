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
  const allChoices=()=>new Set(LF.storage.data.dynasty.flatMap(child=>child.chronicles));
  const allMemories=()=>new Set(LF.storage.data.dynasty.flatMap(child=>child.memories));
  function chapter(app,index,finish){
    const c=chapters[index];
    const modal=el('div','modal-card story-dialog',artwork(index)+
      '<div class="story-copy"><p class="eyebrow">CHRONIQUE '+numerals[index]+' · '+c.realm+'</p><h3>'+c.title+'</h3><p>'+c.scene+'</p><div class="page-options"></div></div>');
    const choices=modal.querySelector('.page-options');
    const select=key=>{
      if(!modal.isConnected)return;
      LF.audio.play('select');
      app.closeModal();
      finish(key);
    };
    for(const [key,name,detail] of c.choices){
      const choice=el('button','story-option','<strong>'+name+'</strong><span>'+detail+'</span>');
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
      for(const key of child.memories||[])add('Souvenir transmissible · '+memories[key].name,memories[key].desc);
    }
    const seen=new Set();
    for(const parent of Object.values(child.parents||{})){
      if(seen.has(parent.id))continue;
      seen.add(parent.id);
      for(const {choice} of entries(parent.chronicles))add('À '+parent.name,choice[3]);
      for(const key of parent.memories||[])add(parent.name+' transmet '+memories[key].name,memories[key].desc);
    }
    return block;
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
  LF.journal={chapter,menu,traces,journal,reverseHub,allChoices,allMemories};
})();
