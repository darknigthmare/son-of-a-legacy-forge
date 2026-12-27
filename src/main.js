(function () {
  const LF = window.LF;
  const U = LF.utils;

  class LegacyForgeApp {
    constructor() {
      this.root = document.getElementById('screenRoot');
      this.modalLayer = document.getElementById('modalLayer');
      this.toastLayer = document.getElementById('toastLayer');
      this.statusText = document.getElementById('statusText');
      this.essenceCount = document.getElementById('essenceCount');
      this.cleanupTasks = [];
      this.activeGame = null;
      this.activeRunToken = null;
      this.modalCleanup = null;
      this.previousFocus = null;
      this.currentScreen = 'menu';
      this.storageChanged = false;
      this.resultHandled = false;
      this.draft = { mode:'campaign', parentA:null, parentB:null, education:{mentor:null,discipline:null,event:null}, seed:'GENESIS', child:null };
      LF.storage.load();
      LF.art.emblem(document.querySelector('.resource-gem'),'essence');
      LF.audio.init(LF.storage.data.settings.sound);
      this.applySettings();
      this.bindGlobal();
      this.refreshMeta();
      this.showMenu();
      this.registerServiceWorker();
      if(LF.storage.readOnly || LF.storage.lastError) this.saveError('Sauvegarde locale indisponible.');
      else if(LF.storage.lastWarnings.length) this.toast('Certaines données invalides ont été écartées à la lecture. Vérifie les archives.','error',6500);
      else if(!LF.storage.data.progression?.tutorialSeen && !LF.storage.data.statistics?.runs){
        const timer=setTimeout(()=>this.showOnboarding(),180);
        this.onCleanup(()=>clearTimeout(timer));
      }
    }

    bindGlobal() {
      document.getElementById('homeBtn').addEventListener('click', () => {
        LF.audio.play('back');
        if (this.activeGame && !this.activeGame.ended) {
          if(['upgrade','chapter'].includes(this.activeGame.pauseReason)){
            this.toast('Termine le choix en cours avant de quitter.', 'error');
            return;
          }
          this.confirmReturn(this.activeGame);
        } else if(this.activeGame?.ended && !this.resultHandled) {
          this.toast('Archivage de la mission en cours…');
        } else this.showMenu();
      });
      document.getElementById('soundBtn').addEventListener('click', () => {
        const value = !LF.storage.data.settings.sound;
        LF.storage.data.settings.sound = value;
        const saved=LF.storage.save();
        this.applySettings();
        if(saved)this.toast(value?'Son activé':'Son coupé');
        else this.saveError('Le réglage n’a pas pu être enregistré.');
      });
      document.getElementById('fullscreenBtn').addEventListener('click', async () => {
        try {
          if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
          else await document.exitFullscreen();
        } catch { this.toast('Le plein écran est indisponible dans ce navigateur.', 'error'); }
      });
      document.addEventListener('pointerover', event => {
        const button = event.target.closest('button,.file-label');
        if (button && !button.dataset.hovered) {
          button.dataset.hovered = '1';
          LF.audio.play('hover');
          setTimeout(() => delete button.dataset.hovered, 120);
        }
      });
      // Sur mobile, une page peut être restaurée avec son DOM et ses écouteurs.
      window.addEventListener('pagehide',event=>{
        if(!event.persisted)this.activeGame?.stop();
      });
      window.addEventListener('pageshow',event=>{
        if(!event.persisted)return;
        const game=this.activeGame;
        if(game?.running&&!game.paused&&!game.ended)game.callbacks.onPause?.(game);
        if(this.currentScreen==='menu'){
          this.storageChanged=true;
          this.showMenu();
        }
      });
      window.addEventListener('storage', event=>{
        if(event.key!==LF.storage.key && event.key!==null)return;
        // Never attach an old forge or combat to another tab's newer revision.
        this.storageChanged=true;
        if(this.currentScreen==='menu'){
          this.showMenu();
          if(!LF.storage.readOnly)this.toast('Sauvegarde synchronisée depuis un autre onglet.');
        }else this.toast('Sauvegarde modifiée ailleurs. Retourne au menu pour la recharger.','error',6500);
      });
      window.addEventListener('error',event=>{console.error(event.error||event.message);this.toast('Une erreur inattendue a été contenue. La sauvegarde reste intacte.','error');});
      window.addEventListener('unhandledrejection',event=>{console.error(event.reason);this.toast('Une opération a échoué sans endommager la dynastie.','error');});
    }

    async registerServiceWorker() {
      if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        try{
          const registration=await navigator.serviceWorker.register('./sw.js');
          registration.addEventListener('updatefound',()=>{
            const worker=registration.installing;
            worker?.addEventListener('statechange',()=>{
              if(worker.state==='installed'&&navigator.serviceWorker.controller)this.toast('Mise à jour prête. Elle sera active au prochain chargement.');
            });
          });
        }catch(error){console.warn('Service worker indisponible.',error);}
      }
    }

    applySettings() {
      const settings=LF.storage.data.settings||{};
      const sound=Boolean(settings.sound);
      if(LF.audio.enabled!==sound){
        LF.audio.setEnabled(sound);

      }
      LF.audio.mix(settings);
      const soundBtn=document.getElementById('soundBtn');
      soundBtn.textContent=sound?'♪':'×';
      soundBtn.setAttribute('aria-pressed',String(sound));
      document.documentElement.classList.toggle('reduced-motion',Boolean(settings.reducedMotion));
      document.documentElement.classList.toggle('high-contrast',Boolean(settings.highContrast));
    }

    saveError(message) {
      if(this.storageChanged||LF.storage.lastError?.code==='STALE_SAVE'){
        this.storageChanged=true;
        message='Sauvegarde modifiée ailleurs. Retourne au menu pour la recharger.';
      }else if(LF.storage.lastError?.code==='DYNASTY_FULL'){
        message=LF.storage.fullMessage;
      }else if(LF.storage.lastLoadError?.code==='PARTIAL_SAVE'){
        message='Profil partiellement lisible. Exporte l’original depuis l’arbre. Réimporte une copie pour récupérer les données valides.';
      }else if(LF.storage.readOnly){
        message='Sauvegarde en lecture seule. Exporte les données depuis l’arbre généalogique avant tout remplacement.';
      }
      this.toast(message,'error',6500);
    }

    template(id) {
      const template = document.getElementById(id);
      return template.content.firstElementChild.cloneNode(true);
    }

    mount(node, screenName, status) {
      this.cleanup();
      if(screenName!=='reveal')LF.audio.silenceVoice();
      this.currentScreen = screenName;
      this.root.innerHTML = '';
      this.root.appendChild(node);
      this.statusText.textContent = status || 'BERCEAU ZÉRO — ACTIF';
      this.refreshMeta();
      this.root.scrollTop=0;
      this.root.focus({preventScroll:true});
      window.scrollTo(0,0);
      return node;
    }

    cleanup() {
      this.cleanupTasks.splice(0).forEach(task => { try { task(); } catch {} });
      if (this.activeGame) {
        this.activeGame.stop();
        this.activeGame = null;
      }
      this.closeModal();
    }

    onCleanup(task) { this.cleanupTasks.push(task); }

    refreshMeta() {
      this.essenceCount.textContent = U.formatNumber(LF.storage.data.essence || 0);
    }

    toast(message, type='success', duration=2700) {
      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.textContent = message;
      this.toastLayer.appendChild(toast);
      setTimeout(() => { toast.style.opacity='0'; toast.style.transform='translateX(15px)'; }, duration-300);
      setTimeout(() => toast.remove(), duration);
    }

    showModal(content, options={}) {
      this.closeModal(false);
      this.previousFocus=document.activeElement;
      this.modalLayer.innerHTML = '';
      this.modalLayer.appendChild(content);
      const title=content.querySelector('h1,h2,h3');
      if(title){
        title.id=title.id||'activeModalTitle';
        this.modalLayer.setAttribute('aria-labelledby',title.id);
      }else this.modalLayer.setAttribute('aria-label','Fenêtre de dialogue');
      this.modalLayer.classList.remove('hidden');
      const keyHandler=event=>{
        if(event.key==='Escape'){
          event.preventDefault();
          event.stopPropagation();
          if(typeof options.onEscape==='function')options.onEscape();
          else if(!options.locked)this.closeModal();
          return;
        }
        if(event.key!=='Tab')return;
        const focusable=[...content.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[href],[tabindex]:not([tabindex="-1"])')];
        if(!focusable.length){event.preventDefault();content.focus();return;}
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      };
      document.addEventListener('keydown',keyHandler);
      this.modalCleanup=()=>document.removeEventListener('keydown',keyHandler);
      requestAnimationFrame(()=>{
        if(content.isConnected)(content.querySelector('[autofocus]')||content.querySelector('button:not([disabled]),input:not([disabled]),textarea:not([disabled])')||content).focus();
      });
    }

    closeModal(restoreFocus=true) {
      this.modalCleanup?.();this.modalCleanup=null;
      this.modalLayer.classList.add('hidden');
      this.modalLayer.innerHTML = '';
      this.modalLayer.removeAttribute('aria-labelledby');
      this.modalLayer.removeAttribute('aria-label');
      if(restoreFocus&&this.previousFocus?.isConnected)this.previousFocus.focus();
      this.previousFocus=null;
    }

    confirm(title, text, confirmLabel, onConfirm, danger=false, onCancel=null) {
      const card = document.createElement('div');
      card.className = 'modal-card';card.tabIndex=-1;
      card.innerHTML = `<p class="eyebrow">CONFIRMATION</p><h3>${U.escapeHtml(title)}</h3><p>${U.escapeHtml(text)}</p><div class="modal-actions"><button class="ghost-button modal-cancel">Annuler</button><button class="${danger?'primary-button':'secondary-button'} modal-confirm">${U.escapeHtml(confirmLabel)}</button></div>`;
      const cancel=()=>{this.closeModal();onCancel?.();};
      card.querySelector('.modal-cancel').addEventListener('click',cancel);
      card.querySelector('.modal-confirm').addEventListener('click', onConfirm);
      this.showModal(card,{onEscape:cancel});
    }

    randomSeed() {
      const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out='';for(let i=0;i<8;i++)out+=alphabet[Math.floor(Math.random()*alphabet.length)];
      return out;
    }

    persistDraft(step=this.currentScreen) {
      if(this.draft.mode==='lab')return true;
      this.draft.step=step;
      const saved=LF.storage.setDraft(this.draft);
      if(!saved)this.saveError('La forge n’a pas pu être sauvegardée. Libère de l’espace et réessaie.');
      return saved;
    }

    showMenu() {
      if(this.storageChanged){
        this.storageChanged=false;
        LF.storage.load();
        this.applySettings();
        if(LF.storage.readOnly||LF.storage.lastError)this.saveError('Impossible de relire la sauvegarde.');
      }
      const node = this.mount(this.template('menuTemplate'), 'menu', 'BERCEAU ZÉRO — EN ATTENTE');
      const dynasty = LF.storage.data.dynasty;
      const latest = dynasty[dynasty.length-1];
      const activeRun=LF.storage.data.activeRun;
      const saved=LF.storage.data.activeDraft || activeRun?.draft;
      const canResume=activeRun && saved?.mode==='campaign' && saved.child?.id===activeRun.childId;
      const hasDraft=saved?.mode==='campaign' && (saved.parentA || saved.parentB || saved.child);
      node.querySelector('#menuDynastyCount').textContent = `${dynasty.length} héritier${dynasty.length>1?'s':''}`;
      node.querySelector('.menu-new').addEventListener('click',()=>this.beginFusion('campaign'));
      node.querySelector('.menu-continue').addEventListener('click', () => {
        if(activeRun&&!canResume)return;
        if(!hasDraft)return this.beginFusion('campaign',LF.fusion.childAsOrigin(latest));
        this.draft=U.deepClone(saved);
        if(canResume)this.showGame(activeRun);
        else if(saved.child)this.showReveal();
        else if(saved.step==='education')this.showEducation();
        else this.showFusion();
      });
      const continueButton=node.querySelector('.menu-continue');
      if(canResume){
        continueButton.textContent='Reprendre la mission — royaume '+(activeRun.realmIndex+1)+', vague '+Math.max(1,activeRun.wave);
      }else if(activeRun){
        continueButton.textContent='Reprise indisponible — héritier manquant';
        continueButton.disabled=true;
      }else if(hasDraft)continueButton.textContent='Reprendre la forge';
      else if(latest)continueButton.textContent='Continuer avec '+latest.name;
      else{
        continueButton.textContent='Aucune lignée à continuer';
        continueButton.disabled=true;
      }
      node.querySelector('.menu-lab').addEventListener('click', () => this.beginFusion('lab'));
      node.querySelector('.menu-dynasty').addEventListener('click', () => this.showDynasty());
      node.querySelector('.menu-legacy').addEventListener('click',()=>this.showLegacy());
      node.querySelector('.menu-help').addEventListener('click', () => this.showHelp());
      node.querySelector('.menu-settings').addEventListener('click',()=>this.showSettings());
      node.querySelector('.menu-reset').addEventListener('click', () => {
        this.confirm('Effacer toute la dynastie ?', 'Les héritiers, l’Essence, les statistiques et la progression seront définitivement supprimés.', 'Tout effacer', () => {
          if(!LF.storage.reset()){this.saveError('La réinitialisation a échoué. Les données existantes ont été conservées.');return;}
          this.applySettings();
          this.refreshMeta();this.closeModal();this.toast('Nouvelle sauvegarde créée.');this.showMenu();
        }, true);
      });
      const models=[];
      if(latest){
        const origins=LF.fusion.getAvailableOrigins(dynasty);
        models.push(origins.find(x=>x.id===latest.parents?.a?.id)||LF.ORIGINS[0]);
        models.push(origins.find(x=>x.id===latest.parents?.b?.id)||LF.ORIGINS[1]);
        models.push(LF.fusion.childAsOrigin(latest));
      }
      node.querySelector('.menu-codex').addEventListener('click',()=>this.showCodex());
      LF.journal.menu(this,node);
      LF.expansion.attach(this,node);
      LF.academy.attach(this,node);
      const cover=node.querySelector('.forge-cover');
      const fallback=()=>{
        if(!cover.isConnected || cover.hidden)return;
        cover.hidden=true;
        const canvas=node.querySelector('.forge-canvas');
        canvas.hidden=false;
        this.onCleanup(LF.render.startForgeAnimation(canvas,models));
      };
      cover.addEventListener('error',fallback,{once:true});
      if (cover.complete && !cover.naturalWidth) fallback();
      if(latest){
        const portrait=document.createElement('canvas');
        portrait.width=portrait.height=96;
        node.querySelector('.forge-caption').prepend(portrait);
        LF.render.drawPortrait(portrait,latest);
      }
    }

    beginFusion(mode='campaign', presetA=null, presetB=null) {
      const {activeRun,activeDraft}=LF.storage.data;
      const start=()=>{
        const draft={
          mode, step:'fusion', parentA:presetA?U.deepClone(presetA):null, parentB:presetB?U.deepClone(presetB):null,
          education:{mentor:null,discipline:null,event:null}, seed:this.randomSeed(), child:null
        };
        if(mode==='campaign'&&!LF.storage.setDraft(draft,{replaceRun:true})){
          this.saveError('Impossible de démarrer la campagne. Libère de l’espace ou essaie le laboratoire libre.');
          return;
        }
        this.draft=draft;
        this.labParents=[];
        this.showFusion();
      };
      if(mode==='campaign'&&activeRun){
        this.confirm('Abandonner la mission sauvegardée ?','Le point de reprise actuel sera supprimé. Les héritiers archivés resteront disponibles.','Nouvelle lignée',start,true);
      }else if(mode==='campaign'&&(activeDraft?.parentA||activeDraft?.parentB||activeDraft?.child)){
        this.confirm('Remplacer la forge en cours ?','Les parents et les choix de ce brouillon seront remplacés. Les archives resteront intactes.','Nouvelle lignée',start,true);
      }else start();
    }

    compareButton(child){
      const button=document.createElement('button');
      button.className='secondary-button lab-bench';
      button.textContent='Comparer en combat';
      button.onclick=()=>LF.bench.open(this,child);
      return button;
    }

    showFusion() {
      const node=this.mount(this.template('fusionTemplate'),'fusion',this.draft.mode==='lab'?'LABORATOIRE LIBRE — SÉLECTION':'PROTOCOLE DE LIGNÉE — SÉLECTION');
      const dynasty=LF.storage.data.dynasty;
      const roster=this.draft.mode==='lab'?[...dynasty,...this.labParents]:dynasty;
      const origins=LF.fusion.getAvailableOrigins(roster);
      let filter='all',search='',activeSlot=this.draft.parentA&&!this.draft.parentB?'B':'A';
      const grid=node.querySelector('.roster-grid');
      const slotA=node.querySelector('.parent-slot-a'),slotB=node.querySelector('.parent-slot-b');
      const next=node.querySelector('.fusion-next');
      const importButton=document.createElement('button');
      importButton.className='ghost-button';importButton.textContent='Importer un code';
      node.querySelector('.heading-actions').insertBefore(importButton,node.querySelector('.fusion-random'));

      if(this.draft.mode==='lab')node.querySelector('.heading-actions').prepend(this.compareButton());
      const info=document.createElement('p');
      info.className='pair-advice';
      info.setAttribute('aria-live','polite');
      node.querySelector('.roster-toolbar').after(info);
      const renderSlot=(slot,parent,label)=>{
        const canvas=slot.querySelector('canvas'),info=slot.querySelector('.slot-info');
        slot.classList.toggle('empty',!parent);slot.style.setProperty('--slot-glow',parent?U.alphaColor(parent.colors[0],.25):'rgba(120,80,255,.18)');
        if(parent){
          LF.render.drawCard(canvas,parent,{ring:true,scale:1.03});
          info.innerHTML=`<button class="slot-remove" aria-label="Retirer">×</button><h3>${U.escapeHtml(parent.name)}</h3><div class="slot-role">${U.escapeHtml(parent.title)}</div><div class="slot-traits"><span class="mini-tag">${U.escapeHtml(LF.ELEMENTS[parent.element]?.name||parent.element)}</span><span class="mini-tag">G${parent.generation||0}</span><span class="mini-tag">${U.escapeHtml(parent.role||'Origine')}</span></div>`;
          const description=document.createElement('p');
          description.className='slot-story';
          description.textContent=parent.lore||parent.ability.desc;
          const power=document.createElement('strong');
          power.textContent=parent.ability.name;
          info.append(description,power);
          LF.inheritance.parent(info,parent);
          info.querySelector('.slot-remove').addEventListener('click',event=>{event.stopPropagation();if(label==='A')this.draft.parentA=null;else this.draft.parentB=null;activeSlot=label;update();});
        } else { LF.art.cancel(canvas);const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);info.innerHTML=''; }
        slot.onclick=()=>{activeSlot=label;slotA.style.outline=label==='A'?'2px solid var(--accent-2)':'';slotB.style.outline=label==='B'?'2px solid var(--accent)':'';};
      };

      const selectOrigin=origin=>{
        LF.audio.play('select');
        if(activeSlot==='A'){this.draft.parentA=U.deepClone(origin);activeSlot='B';}
        else{this.draft.parentB=U.deepClone(origin);activeSlot='A';}
        update();
      };

      const renderGrid=()=>{
        const visible=origins.filter(origin=>(filter==='all'||origin.kind===filter)&&(!search||`${origin.name} ${origin.title} ${LF.ELEMENTS[origin.element]?.name}`.toLowerCase().includes(search)));
        grid.innerHTML=visible.length?'':'<div class="empty-details">Aucune origine ne correspond à la recherche.</div>';
        for(const origin of visible){
          const card=document.createElement('button');card.className='origin-card';card.style.setProperty('--card-color',origin.colors[0]);
          if(this.draft.parentA?.id===origin.id)card.classList.add('selected-a');
          if(this.draft.parentB?.id===origin.id)card.classList.add('selected-b');
          card.innerHTML=`<canvas width="220" height="185"></canvas>${origin.generation?`<span class="card-generation">G${origin.generation}</span>`:''}<div class="origin-card-info"><strong>${U.escapeHtml(origin.name)}</strong><span>${U.escapeHtml(LF.ELEMENTS[origin.element]?.name||'Anomalie')} · ${U.escapeHtml(origin.role||'Origine')}</span></div>`;
          card.setAttribute('aria-pressed',String(this.draft.parentA?.id===origin.id||this.draft.parentB?.id===origin.id));
          const build=document.createElement('span');build.className='origin-card-build';
          build.textContent='Vie '+origin.stats.vitality+' · Force '+origin.stats.power+' · Vit. '+origin.stats.speed+' · Ctrl '+origin.stats.control;
          card.querySelector('.origin-card-info').appendChild(build);
          card.addEventListener('click',event=>{
            const index=visible.indexOf(origin);
            selectOrigin(origin);
            if(event.detail===0)grid.children[index]?.focus({preventScroll:true});
          });
          grid.appendChild(card);LF.render.drawCard(card.querySelector('canvas'),origin,{ring:false,scale:.82});
        }
      };

      const update=(persist=true)=>{
        renderSlot(slotA,this.draft.parentA,'A');renderSlot(slotB,this.draft.parentB,'B');
        next.disabled=!(this.draft.parentA&&this.draft.parentB);renderGrid();
        const a=this.draft.parentA,b=this.draft.parentB;
        const pure=a&&b&&a.element===b.element?LF.pure.skills[a.element]:null;
        info.textContent=pure?'Double · '+pure.name+' — '+pure.desc+' '+LF.pure.hint:
          a&&b?LF.fusion.getSynergy(a,b).name+' · '+(LF.SIGNATURES[LF.fusion.pairKey(a.element,b.element)]||''):
          a||b?'Choisis un deuxième parent. Deux affinités identiques ouvrent un ultime.':'';
        LF.inheritance.preview(info,a,b);
        if(persist)this.persistDraft();
      };
      node.querySelector('.roster-search').addEventListener('input',event=>{search=event.target.value.trim().toLowerCase();renderGrid();});
      node.querySelectorAll('.tab-button').forEach(button=>{
        button.setAttribute('aria-pressed',String(button.classList.contains('active')));
        button.addEventListener('click',()=>{node.querySelectorAll('.tab-button').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});button.classList.add('active');button.setAttribute('aria-pressed','true');filter=button.dataset.filter;renderGrid();});
      });
      node.querySelector('.fusion-random').addEventListener('click',()=>{this.draft.parentA=U.deepClone(U.pick(origins));this.draft.parentB=U.deepClone(U.pick(origins));activeSlot='A';update();LF.audio.play('select');});
      next.addEventListener('click',()=>this.showEducation());
      importButton.addEventListener('click',()=>this.showImportCodeModal());
      update(this.draft.step!=='fusion');
    }

    showImportCodeModal() {
      const lab=this.draft.mode==='lab';
      const card=document.createElement('div');card.className='modal-card';
      card.innerHTML=`<p class="eyebrow">IMPORT GÉNÉTIQUE</p><h3>Restaurer un héritier</h3><p>Colle un code commençant par <strong>SOA1-</strong>. L’héritier importé sera ajouté à ta dynastie et pourra servir de parent.</p><textarea class="code-area" style="width:100%;min-height:140px;border:1px solid var(--line);border-radius:12px;background:rgba(0,0,0,.25);color:var(--text);padding:12px;resize:vertical" placeholder="SOA1-…"></textarea><div class="modal-actions"><button class="ghost-button cancel">Annuler</button><button class="primary-button import">Importer</button></div>`;
      if(lab)card.querySelector('h3 + p').textContent='Colle un code SOA1- pour tester un parent pendant cette expérience. Il ne sera pas ajouté à ta dynastie.';
      card.querySelector('textarea').setAttribute('aria-label','Code génétique SOA1');
      card.querySelector('.cancel').addEventListener('click',()=>this.closeModal());
      card.querySelector('.import').addEventListener('click',()=>{
        try{
          const child=LF.fusion.decodeChild(card.querySelector('textarea').value);
          if(lab){
            const exists=[...LF.storage.data.dynasty,...this.labParents].some(parent=>parent.id===child.id);
            if(!exists)this.labParents.push(child);
          }else if(!LF.storage.addOrUpdateHeir(child))return this.saveError('L’héritier n’a pas pu être importé.');
          this.toast(lab?`${child.name} est disponible dans cette expérience.`:`${child.name} a rejoint la dynastie.`);
          this.showFusion();
        }
        catch(error){this.toast(error.message,'error');}
      });
      this.showModal(card);card.querySelector('textarea').focus();
    }

    showEducation() {
      if(!this.draft.parentA||!this.draft.parentB)return this.showFusion();
      const node=this.mount(this.template('educationTemplate'),'education','PROTOCOLE DE LIGNÉE — ÉDUCATION');
      const mini=node.querySelector('.parent-miniatures');
      [this.draft.parentA,this.draft.parentB].forEach(parent=>{const div=document.createElement('div');div.className='parent-miniature';div.innerHTML='<canvas width="100" height="100"></canvas>';mini.appendChild(div);LF.render.drawPortrait(div.querySelector('canvas'),parent,{scale:1.1});});
      const mentors=LF.fusion.getMentors(this.draft.parentA,this.draft.parentB);
      const groups=[
        {id:'mentor',number:'01',name:'Mentor principal',desc:'Qui a transmis sa vision du monde ?',options:mentors},
        {id:'discipline',number:'02',name:'Discipline',desc:'Comment le corps et les pouvoirs ont-ils été entraînés ?',options:LF.DISCIPLINES},
        {id:'event',number:'03',name:'Événement fondateur',desc:'Quel souvenir définit sa personnalité ?',options:LF.EVENTS}
      ];
      const columns=node.querySelector('.education-columns');
      const render=()=>{
        columns.innerHTML='';
        for(const group of groups){
          const section=document.createElement('section');section.className='education-group';
          section.innerHTML=`<div class="education-group-head"><span>${group.number}</span><h3>${group.name}</h3><p>${group.desc}</p></div><div class="education-options"></div>`;
          const options=section.querySelector('.education-options');
          for(const option of group.options){
            const button=document.createElement('button');button.className='education-card';if(this.draft.education[group.id]===option.id)button.classList.add('selected');
            button.setAttribute('aria-pressed',String(this.draft.education[group.id]===option.id));
            button.innerHTML=`<strong>${option.icon?`${option.icon} `:''}${U.escapeHtml(option.name)}</strong><p>${U.escapeHtml(option.desc)}</p><span class="education-effect">${U.escapeHtml(option.effect)}</span>`;
            button.addEventListener('click',event=>{
              this.draft.education[group.id]=option.id;
              LF.audio.play('select');
              render();
              if(event.detail===0)columns.children[groups.indexOf(group)].querySelector('.selected')?.focus({preventScroll:true});
            });
            options.appendChild(button);
          }
          columns.appendChild(section);
        }
        node.querySelector('.education-forge').disabled=!this.draft.education.mentor||!this.draft.education.discipline||!this.draft.education.event;
        this.persistDraft();
      };
      const seedInput=node.querySelector('#seedInput');seedInput.value=this.draft.seed;
      seedInput.addEventListener('input',()=>{
        seedInput.value=seedInput.value.toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,12);
        this.draft.seed=seedInput.value||'GENESIS';
        this.persistDraft();
      });
      seedInput.addEventListener('blur',()=>{seedInput.value=this.draft.seed;});
      node.querySelector('.seed-random').addEventListener('click',()=>{this.draft.seed=this.randomSeed();seedInput.value=this.draft.seed;LF.audio.play('select');this.persistDraft();});
      node.querySelector('.education-back').addEventListener('click',()=>this.showFusion());
      node.querySelector('.education-forge').addEventListener('click',()=>{
        if(this.draft.child)return;
        try{
          this.draft.child=LF.fusion.generateChild(this.draft.parentA,this.draft.parentB,this.draft.education,this.draft.seed);
          this.persistDraft('reveal');
          LF.audio.play('forge');
          if(LF.storage.data.settings.reducedMotion)return this.showReveal();
          node.inert=true;
          document.body.classList.add('forging');
          const timer=setTimeout(()=>this.showReveal(),620);
          this.onCleanup(()=>{clearTimeout(timer);document.body.classList.remove('forging');});
        }catch(error){this.toast(error.message,'error');}
      });
      render();
    }

    showReveal() {
      const child=this.draft.child;if(!child)return this.showEducation();
      const node=this.mount(this.template('revealTemplate'),'reveal',`HÉRITIER ${child.name.toUpperCase()} — STABLE`);
      node.querySelector('.rarity-badge').textContent=child.rarity;node.querySelector('.rarity-badge').style.color=child.rarityColor;
      node.querySelector('.child-name').textContent=child.name;node.querySelector('.child-title').textContent=child.title;
      node.querySelector('.parent-line').textContent=`Génération ${child.generation} · ${child.parents.a.name} × ${child.parents.b.name} · Trait ${child.education.trait}`;
      const statLabels={vitality:'VITALITÉ',power:'PUISSANCE',speed:'VITESSE',control:'CONTRÔLE'};
      node.querySelector('.child-stat-grid').innerHTML=Object.entries(child.stats).map(([key,value])=>`<div class="stat-tile"><small>${statLabels[key]}</small><strong>${value}</strong></div>`).join('');
      const touch=window.matchMedia('(pointer:coarse)').matches;
      const abilities=[[touch?'●':'CLIC',child.abilities.basic],[touch?'A':'1',child.abilities.parentA],[touch?'B':'2',child.abilities.parentB],[touch?'F':'R',child.abilities.fusion]];
      for(const index of [1,2]){
        const ability=abilities[index][1];
        const origin=LF.ORIGINS.find(o=>o.element===ability.element);
        if(origin)abilities[index][1]={...ability,desc:origin.ability.desc};
      }
      const key=LF.fusion.pairKey(child.abilities.parentA.element,child.abilities.parentB.element);
      const extra=child.thirdElement?' Troisième élément actif · '+LF.ELEMENTS[child.thirdElement].name+'.':'';
      abilities[3][1]={...child.abilities.fusion,desc:(LF.SIGNATURES[key]||'Onde de choc puis pouvoirs A et B renforcés. Protection pendant 1,25 s.')+extra};
      node.querySelector('.ability-list').innerHTML=abilities.map(([key,a])=>`<div class="ability-row"><span class="ability-key">${key}</span><div><strong>${U.escapeHtml(a.name)}</strong><span>${U.escapeHtml(a.desc)}</span></div><em>${Array.isArray(a.elements)?a.elements.map(e=>LF.ELEMENTS[e]?.name).join(' + '):LF.ELEMENTS[a.element]?.name||'Fusion'}</em></div>`).join('');
      LF.inheritance.reveal(this,node.querySelector('.weakness-card'),child);
      const ultimate=LF.pure.forChild(child);
      if(ultimate){
        const note=document.createElement('div');
        note.className='branch-memory pure-reveal';
        note.innerHTML='<strong>Ultime · '+ultimate.name+'</strong><br>'+ultimate.desc+' '+LF.pure.hint;
        node.querySelector('.ability-list').after(note);
      }
      if(this.draft.mode==='lab')node.querySelector('.reveal-actions').append(this.compareButton(child));
      const traces=LF.journal.traces(child,false);
      if(traces.childElementCount)node.querySelector('.weakness-card').after(traces);
      const canvas=node.querySelector('.reveal-canvas');
      canvas.dataset.pose='heirs';
      canvas.setAttribute('aria-label','Aperçu de '+child.name);
      const poses=document.createElement('div');
      poses.className='pose-controls';
      poses.setAttribute('role','group');
      poses.setAttribute('aria-label','Forme de l’héritier');
      for(const [pose,label] of [['heirs','Repos'],['stride','Course'],['strike','Frappe'],['dash','Esquive'],['ascended','Fusion'],['legend','Légende']]){
        const button=document.createElement('button');
        button.textContent=label;
        button.dataset.pose=pose;
        button.setAttribute('aria-pressed',String(pose==='heirs'));
        button.onclick=()=>{
          canvas.dataset.pose=pose;
          canvas.dataset.since=String(performance.now()/1000);
          canvas.setAttribute('aria-label',child.name+' · '+label);
          for(const btn of poses.children)btn.setAttribute('aria-pressed',String(btn===button));
          const draw=()=>LF.render.drawReveal(canvas,child,LF.art.reduced()?0:performance.now()/1000);
          draw();
          LF.art.poseReady?.(pose,draw);
          LF.audio.play('select');
        };
        poses.appendChild(button);
      }
      canvas.after(poses);
      const legendary=LF.legend.forms[child.element];
      const legend=document.createElement('div');
      legend.className='legend-note';
      legend.innerHTML='<strong>✦ '+legendary.name+'</strong> · '+legendary.desc+'<br>'+LF.legend.hint;
      poses.after(legend);
      const stop=LF.render.startRevealAnimation(canvas,child);this.onCleanup(stop);
      node.querySelector('.start-run').addEventListener('click',()=>this.showGame());
      node.querySelector('.copy-code').addEventListener('click',()=>this.copyCode(child));
      node.querySelector('.reveal-back').addEventListener('click',()=>{this.draft.child=null;this.showFusion();});
    }

    showGame(resumeState=null) {
      const child=this.draft.child;if(!child)return this.showMenu();
      if(this.draft.mode==='campaign'&&!LF.storage.canArchive(child.id))return this.toast(LF.storage.fullMessage,'error',9000);
      if(resumeState&&resumeState.childId!==child.id)return this.saveError('Ce point de reprise appartient à un autre héritier.');
      if(this.draft.mode==='campaign'&&(!resumeState||!LF.storage.data.activeDraft)&&!this.persistDraft('game'))return;
      const node=this.mount(this.template('gameTemplate'),'game',`MISSION ACTIVE — ${child.name.toUpperCase()}`);
      this.resultHandled=false;
      const runToken=U.randomId('run');this.activeRunToken=runToken;
      const canvas=node.querySelector('#gameCanvas');
      const game=new LF.ArenaGame(canvas,child,node,{
        lab:this.draft.mode==='lab',
        onChapter:(index,done)=>LF.journal.chapter(this,index,done),
        onDecision:chronicles=>{
          const run=LF.storage.data.activeRun;
          if(this.draft.mode==='campaign'&&run?.childId===child.id&&this.activeRunToken===runToken&&
            !LF.storage.setActiveRun({...run,chronicles}))this.saveError('Décision en mémoire seulement. Le prochain point tentera de la sauvegarder.');
        },
        onUpgrade:(instance,payload)=>this.showUpgradeModal(instance,payload),
        onPause:instance=>this.showPauseModal(instance),
        onEnd:result=>this.handleRunEnd(result,child,runToken),
        onCheckpoint:state=>{
          if(this.draft.mode!=='campaign'||this.activeRunToken!==runToken||this.activeGame!==game)return;
          if(!LF.storage.setActiveRun(state))this.saveError('Échec de la sauvegarde de la vague. La reprise se fera au dernier point enregistré.');
        },
        resumeState,
        quality:LF.storage.data.settings.quality||'auto'
      });
      this.activeGame=game;
      game.start();
    }

    showUpgradeModal(game,payload) {
      const card=document.createElement('div');card.className='modal-card';
      const realmReward=payload.reason==='realm';
      card.innerHTML=`<p class="eyebrow">${realmReward?'ADAPTATION DE ROYAUME':'MUTATION DE COMBAT'}</p><h3>${realmReward?'La lignée évolue':'Niveau '+payload.level}</h3><p>${realmReward?'La Fracture vaincue libère assez d’énergie pour stabiliser un nouveau gène.':'Choisis une modification immédiate pour la suite de cette mission.'}</p><div class="upgrade-grid"></div>`;
      const grid=card.querySelector('.upgrade-grid');
      const offers=payload.memories||[];
      const renderChoice=upgrade=>{
        const isMemory=Boolean(upgrade.memory);
        const button=document.createElement('button');button.className='upgrade-card';button.innerHTML=`<canvas width="112" height="112" aria-hidden="true"></canvas><strong>${U.escapeHtml(upgrade.name)}</strong><small>${U.escapeHtml(upgrade.desc)}</small>`;
        if(isMemory){
          button.classList.add('memory-card');
          button.querySelector('strong').textContent='Souvenir · '+upgrade.name;
        }
        LF.art.icon(button.querySelector('canvas'),isMemory?upgrade.icon:upgrade.id);
        button.addEventListener('click',()=>{LF.audio.play('select');this.closeModal();game.chooseUpgrade(upgrade.id);});grid.appendChild(button);
      };
      for(const option of payload.options.slice(0,offers.length?2:3))renderChoice(option);
      if(offers.length){
        let selected=0;
        renderChoice(offers[selected]);
        const line=document.createElement('p');
        line.className='memory-note';
        line.textContent='Un souvenir de tes parents remplace la troisième carte pour ce choix uniquement.';
        card.appendChild(line);
        if(offers.length>1){
          const cycle=document.createElement('button');
          cycle.className='ghost-button cycle-memory';
          const label=()=>{cycle.textContent='Autre souvenir · '+(selected+1)+' / '+offers.length+' →';};
          cycle.onclick=()=>{selected=(selected+1)%offers.length;grid.lastChild.remove();renderChoice(offers[selected]);label();};
          label();card.appendChild(cycle);
        }
      }
      this.showModal(card,{locked:true});
    }

    confirmReturn(game,fromPause=false) {
      if(game.callbacks.device)return LF.device.pause(this,game);
      if(game.callbacks.quay)return LF.quay.pause(this,game);
      if(game.callbacks.academy)return LF.academy.pause(this,game);
      if(game.callbacks.expansion)return LF.expansion.confirmReturn(this,game,fromPause);
      game.setPaused(true,'menu');
      const current=LF.storage.data.activeRun;
      const lab=this.draft.mode==='lab';
      let text='Aucun point de reprise disponible. Quitter maintenant effacera la progression de ce combat.';
      if(game.callbacks.reverse)text='Le défi en cours sera perdu. Ta Légende et ta campagne resteront intactes.';
      else if(lab)text='La simulation sera fermée sans modifier la campagne.';
      else if(this.storageChanged)text='Une autre fenêtre a modifié la sauvegarde. Quitter rechargera sa version.';
      else if(current?.childId===this.draft.child.id)text='Reprise au début de la vague '+Math.max(1,current.wave)+' du royaume '+(current.realmIndex+1)+'. Les actions suivantes ne seront pas conservées.';
      this.confirm('Retourner au Berceau ?',text,'Quitter la mission',()=>this.showMenu(),false,()=>{
        if(fromPause)this.showPauseModal(game);
        else game.setPaused(false);
      });
    }

    showPauseModal(game) {
      if(game.callbacks.expansion)return LF.expansion.pause(this,game);
      if(game.ended||['upgrade','chapter'].includes(game.pauseReason))return;
      game.setPaused(true,'manual');
      const lab=this.draft.mode==='lab';
      const card=document.createElement('div');card.className='modal-card';
      card.innerHTML=`<p class="eyebrow">${lab?'LABORATOIRE LIBRE':'MISSION SUSPENDUE'}</p><h3>Pause</h3><p>ZQSD/WASD pour bouger · clic pour tirer · 1 et 2 pour les héritages · R pour la fusion · Espace pour l’esquive.</p><div class="modal-actions"><button class="ghost-button abandon">${lab?'Terminer le test':'Abandonner'}</button><button class="secondary-button return-menu">Retour au Berceau</button><button class="primary-button resume">Reprendre</button></div>`;
      if(window.matchMedia('(pointer:coarse)').matches)card.querySelector('h3 + p').textContent='Stick à gauche pour bouger. Maintiens ● pour viser et tirer. A et B activent les pouvoirs, F la fusion et ↯ l’esquive.';
      if(game.callbacks.reverse){
        card.querySelector('.eyebrow').textContent='ARCHIVES INVERSÉES · '+game.cleared+'/3';
        card.querySelector('h3 + p').textContent=game.objective+' · Geste choisi '+({a:'A',b:'B',fusion:'Fusion'})[game.gift];
        card.querySelector('.abandon').textContent='Clore le défi';
      }else if(game.memoryEquipped){
        const note=document.createElement('p');
        const memory=LF.story.memories[game.memoryEquipped];
        note.textContent=memory.name+' · '+memory.desc;
        card.querySelector('.modal-actions').before(note);
      }
      const form=LF.legend.forms[game.child.element];
      const skill=LF.pure.forChild(game.child);
      const note=document.createElement('p');
      note.className='branch-memory';
      note.textContent=form.name+' · '+form.desc+' '+LF.legend.hint+(skill?' '+skill.name+' · '+skill.desc+' '+LF.pure.hint:'');
      note.textContent+=' '+LF.inheritance.summary(game.child)+'.';
      card.querySelector('.modal-actions').before(note);
      card.querySelector('.resume').setAttribute('autofocus','');
      card.querySelector('.resume').addEventListener('click',()=>{this.closeModal();game.setPaused(false);});
      card.querySelector('.return-menu').addEventListener('click',()=>this.confirmReturn(game,true));
      card.querySelector('.abandon').addEventListener('click',()=>this.confirm(game.callbacks.reverse?'Clore le défi ?':lab?'Terminer le test ?':'Abandonner la mission ?',game.callbacks.reverse?'Ton record sera conservé. La campagne et la Légende resteront intactes.':lab?'Aucun résultat ne sera ajouté à ta dynastie.':'L’héritier sera archivé et cette tentative comptera comme une défaite.',lab?'Terminer':'Abandonner',()=>{this.closeModal();game.end(false);},true,()=>this.showPauseModal(game)));
      this.showModal(card,{onEscape:()=>{this.closeModal();game.setPaused(false);}});
    }

    handleRunEnd(result,child,runToken) {
      if(this.resultHandled||runToken!==this.activeRunToken)return;this.resultHandled=true;
      const lab=this.draft.mode==='lab';
      const saved=lab?true:Boolean(LF.storage.completeRun(child,result));
      if(!saved)this.saveError('L’archivage de cette mission a échoué. Libère de l’espace et réessaie.');
      this.refreshMeta();
      this.showResults(result,child,{lab,saved});
    }

    showResults(result,childOverride=null,options={}) {
      const child=childOverride||this.draft.child;
      const lab=Boolean(options.lab),saved=options.saved!==false;
      const status=lab?'SIMULATION DU LABORATOIRE — TERMINÉE':saved?(result.victory?'LIGNÉE VICTORIEUSE — ARCHIVÉE':'MISSION TERMINÉE — HÉRITIER ARCHIVÉ'):'MISSION TERMINÉE — ARCHIVAGE EN ÉCHEC';
      const node=this.mount(this.template('resultsTemplate'),'results',status);
      node.querySelector('.result-kicker').textContent=result.victory?'LE PROGÉNITEUR EST TOMBÉ':'LA FRACTURE A REJETÉ L’HÉRITIER';
      node.querySelector('.result-title').textContent=result.victory?'Dynastie validée':'Lignée interrompue';
      node.querySelector('.result-copy').textContent=result.victory?`${child.name} a vaincu le Progéniteur. Les Royaumes perdus s’ouvrent à ta Légende.`:`${child.name} rejoint malgré tout les archives du Berceau. Ses gènes restent disponibles pour une nouvelle génération mieux préparée.`;
      const stats=[['SCORE',U.formatNumber(result.score)],['ÉLIMINATIONS',U.formatNumber(result.kills)],['NIVEAU',result.level],['TEMPS',U.formatTime(result.time)],['COMBO MAX',result.maxCombo],['PRÉCISION',`${result.accuracy}%`]];
      node.querySelector('.result-stats').innerHTML=stats.map(([label,value])=>`<div class="result-stat"><small>${label}</small><strong>${value}</strong></div>`).join('');
      node.querySelector('.result-rewards').innerHTML=`<strong>◆ +${U.formatNumber(result.essence)} ESSENCE DYNASTIQUE</strong><br>${result.victory?'Statut Légende obtenu. Cet héritier transmettra une lignée prestigieuse.':'L’héritier est sauvegardé et peut immédiatement devenir parent.'}`;
      if(lab){
        node.querySelector('.result-kicker').textContent='SIMULATION SANS CONSÉQUENCE';
        node.querySelector('.result-title').textContent=result.victory?'Prototype validé':'Données de combat collectées';
        node.querySelector('.result-copy').textContent=child.name+' a été testé sans modifier la dynastie ni la mission de campagne sauvegardée.';
        node.querySelector('.result-rewards').textContent='Laboratoire libre : aucun archivage et aucune Essence attribuée.';
      }else if(!saved){
        node.querySelector('.result-copy').textContent='Le combat est terminé. Ce résultat n’a pas pu être enregistré.';
        node.querySelector('.result-rewards').textContent='Libère de l’espace et réessaie avant de quitter cet écran. Tu peux aussi copier le code génétique de cet héritier.';
      }
      const actions=node.querySelector('.result-actions');
      actions.innerHTML=`<button class="primary-button next-gen">Nouvelle génération <span>→</span></button><button class="secondary-button replay">Rejouer cet héritier</button><button class="ghost-button tree">Voir la dynastie</button><button class="ghost-button menu">Menu principal</button>`;
      const persisted=LF.storage.data.dynasty.find(entry=>entry.id===child.id)||child;
      if(lab)actions.querySelector('.next-gen').textContent='Nouvelle expérience';
      const next=actions.querySelector('.next-gen'),replay=actions.querySelector('.replay');
      if(!saved){
        next.textContent='Réessayer l’archivage';
        next.addEventListener('click',()=>{
          if(!LF.storage.completeRun(child,result))return this.saveError('Échec de l’archivage. Vérifie l’espace disponible.');
          this.showResults(result,child,{saved:true});
        });
        replay.textContent='Copier le code génétique';
        replay.addEventListener('click',()=>this.copyCode(child));
      }else{
        next.addEventListener('click',()=>lab?this.beginFusion('lab'):this.beginFusion('campaign',LF.fusion.childAsOrigin(persisted)));
        replay.addEventListener('click',()=>{this.draft.child=U.deepClone(persisted);this.showGame();});
      }
      actions.querySelector('.tree').addEventListener('click',()=>this.showDynasty(child.id));
      actions.querySelector('.menu').addEventListener('click',()=>this.showMenu());
      if(!lab&&saved){
        const notes=LF.journal.traces({memories:result.memories,chronicles:result.chronicles});
        if(notes.childElementCount)actions.before(notes);
        LF.quay.link(this,actions,persisted);
        if(persisted.legend){
          const mirror=document.createElement('button');mirror.className='ghost-button reverse-link';
          mirror.textContent='Archives inversées →';
          mirror.onclick=()=>LF.journal.reverseHub(this,persisted.id);
          const beyond=document.createElement('button');beyond.className='secondary-button lost-link';
          beyond.textContent='Royaumes perdus →';
          beyond.onclick=()=>LF.expansion.hub(this,persisted.id);
          actions.append(mirror,beyond);
        }
      }
      if(!lab)LF.audio.voice(result.victory?'victory':'defeat');
      const outcome=node.querySelector('.results-visual');
      outcome.classList.add(result.victory?'victory':'defeat');
      const stop=LF.render.startRevealAnimation(outcome.querySelector('canvas'),lab||!saved?child:persisted,lab?'lab':saved?'result':'unsaved');this.onCleanup(stop);
    }

    async copyCode(child) {
      try{
        await U.copyText(LF.fusion.encodeChild(child));
        this.toast('Code génétique copié.');
      }catch{this.toast('Impossible de copier le code génétique dans ce navigateur.','error');}
    }

    showDynasty(preselectId=null) {
      const node=this.mount(this.template('dynastyTemplate'),'dynasty','ARCHIVES DU BERCEAU — CONSULTATION');
      const dynasty=LF.storage.data.dynasty;
      if(!dynasty.length)LF.inheritance.pins(this,[]);
      const stats=LF.storage.data.statistics;
      const summary=[['HÉRITIERS',dynasty.length],['GÉNÉRATION MAX',`G${stats.highestGeneration||0}`],['VICTOIRES',stats.victories||0],['MEILLEUR SCORE',U.formatNumber(stats.bestScore||0)],['MUTATIONS',stats.mutationsFound?.length||0]];
      node.querySelector('.dynasty-summary').innerHTML=summary.map(([l,v])=>`<div class="summary-tile"><small>${l}</small><strong>${v}</strong></div>`).join('');
      const lanes=node.querySelector('.generation-lanes'),details=node.querySelector('.dynasty-details');
      if(!dynasty.length){lanes.innerHTML='<div class="empty-details"><h3>Aucune lignée enregistrée</h3><p>Forge deux origines et lance une mission pour créer le premier héritier.</p><button class="primary-button empty-new">Créer le premier héritier</button></div>';lanes.querySelector('.empty-new').addEventListener('click',()=>this.beginFusion('campaign'));}
      const groups=new Map();for(const child of dynasty){const g=child.generation||1;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(child);}
      for(const [generation,children] of [...groups.entries()].sort((a,b)=>a[0]-b[0])){
        const lane=document.createElement('section');lane.className='generation-lane';lane.innerHTML=`<div class="generation-lane-head">GÉNÉRATION ${generation}</div><div class="generation-cards"></div>`;
        const cards=lane.querySelector('.generation-cards');
        for(const child of children){
          const button=document.createElement('button');button.className='heir-node';button.dataset.id=child.id;button.innerHTML=`<canvas width="210" height="170"></canvas><div><strong>${U.escapeHtml(child.name)}</strong><span>${child.legend?'LÉGENDE · ':''}${U.escapeHtml(child.lineageName||'Lignée hybride')}</span></div>`;
          const stories=LF.fusion.vows(child);
          if(stories.length||LF.fusion.echoes(child).length){
            const tag=document.createElement('span');
            tag.className='heir-echo';
            tag.textContent=stories.length?LF.story.echoes[stories[0]].title:'Héritage transmis';
            button.querySelector('div').appendChild(tag);
          }
          button.addEventListener('click',()=>showDetails(child,true));cards.appendChild(button);LF.render.drawCard(button.querySelector('canvas'),child,{ring:false,scale:.76});
        }
        lanes.appendChild(lane);
      }
      const showDetails=(child,focus=false)=>{
        // Rééquiper une branche remplace les fiches du stockage après écriture.
        child=LF.storage.data.dynasty.find(entry=>entry.id===child.id)||child;
        lanes.querySelectorAll('.heir-node').forEach(card=>{
          const selected=card.dataset.id===child.id;
          card.classList.toggle('selected',selected);
          card.setAttribute('aria-pressed',String(selected));
        });
        const branch=LF.journal.branch(this,node,child,showDetails);
        if(focus){
          branch.tabIndex=-1;
          branch.focus({preventScroll:true});
          branch.scrollIntoView({block:'nearest'});
        }
        details.innerHTML=`<div class="detail-portrait"><canvas width="400" height="350"></canvas>${child.legend?'<span class="legend-stamp">LÉGENDE</span>':''}</div><div class="detail-body"><p class="eyebrow">GÉNÉRATION ${child.generation}</p><h3>${U.escapeHtml(child.name)}</h3><div class="detail-title">${U.escapeHtml(child.title)}</div><div class="detail-parents">${U.escapeHtml(child.parents?.a?.name||'?')} × ${U.escapeHtml(child.parents?.b?.name||'?')}<br>${U.escapeHtml(child.education?.disciplineName||'Éducation inconnue')} · ${U.escapeHtml(child.education?.trait||'Trait inconnu')}</div><div class="child-stat-grid">${Object.entries(child.stats||{}).map(([k,v])=>`<div class="stat-tile"><small>${({vitality:'VITALITÉ',power:'PUISSANCE',speed:'VITESSE',control:'CONTRÔLE'})[k]||k.toUpperCase()}</small><strong>${v}</strong></div>`).join('')}</div>${child.mutation?`<div class="weakness-card"><strong>${U.escapeHtml(child.mutation.name)}</strong><br>${U.escapeHtml(child.mutation.desc)}</div>`:''}<div class="detail-actions"><button class="primary-button use-parent">Utiliser comme parent A</button><button class="secondary-button copy">Copier le code génétique</button><button class="ghost-button delete">Supprimer des archives</button></div></div>`;
        LF.render.drawCard(details.querySelector('canvas'),child,{ring:true,scale:.95});
        const memory=document.createElement('div');
        memory.className='branch-memory';
        const last=child.runHistory.at(-1);
        const summary=last ? (last.victory?'Victoire':'Défaite')+' · '+(LF.REALMS[last.realm]?.name||'Fracture')+' · Vague '+last.wave+' · '+last.kills+' éliminations.' : 'Aucune mission dans cette archive.';
        memory.textContent=child.education.mentorName+' · '+child.education.eventName+'. '+summary+' Record '+U.formatNumber(child.bestScore)+' · '+child.victories+' V / '+child.defeats+' D.';
        details.querySelector('.detail-actions').before(memory,LF.journal.traces(child));
        details.querySelector('.use-parent').addEventListener('click',()=>this.beginFusion('campaign',LF.fusion.childAsOrigin(child)));
        details.querySelector('.copy').addEventListener('click',()=>this.copyCode(child));
        details.querySelector('.delete').addEventListener('click',()=>this.confirm(`Supprimer ${child.name} ?`,'Cette branche disparaîtra des choix de parents. Les descendants déjà créés resteront archivés.','Supprimer',()=>{
          if(!LF.storage.removeHeir(child.id))return this.saveError('Impossible de retirer cet héritier.');
          this.showDynasty();
        },true));
      };
      node.querySelector('.dynasty-new').addEventListener('click',()=>this.beginFusion('campaign'));
      node.querySelector('.dynasty-export').addEventListener('click',()=>{
        try{U.download(`legacy-forge-save-${new Date().toISOString().slice(0,10)}.json`,LF.storage.export(),'application/json');}
        catch(error){this.toast(error.message,'error');}
      });
      node.querySelector('.dynasty-import').addEventListener('change',async event=>{
        const file=event.target.files?.[0];
        event.target.value='';
        if(!file)return;
        if(file.size>LF.validation.LIMITS.maxImportBytes)return this.toast('Fichier trop volumineux pour une sauvegarde du Berceau.','error');
        try{
          const text=await file.text();
          if(!node.isConnected||this.modalCleanup)return;
          const {data,issues}=LF.storage.previewImport(text);
          const warning=issues.length?' Certaines données invalides ou excédentaires seront écartées.':'';
          this.confirm('Remplacer la sauvegarde ?',`Ce fichier contient ${data.dynasty.length} héritier(s) et ${U.formatNumber(data.essence)} Essence. Il remplacera la dynastie, les réglages et toute mission en cours.${warning}`,'Importer',()=>{
            try{
              LF.storage.import(text);
              this.applySettings();
              this.showDynasty();
              this.toast('Sauvegarde importée.');
            }catch(error){this.saveError(error.message);}
          },true);
        }catch(error){this.toast(error.message,'error');}
      });
      if(dynasty.length)showDetails(dynasty.find(c=>c.id===preselectId)||dynasty[dynasty.length-1]);
    }

    showOnboarding() {
      const {activeDraft,activeRun,progression}=LF.storage.data;
      if(this.currentScreen!=='menu'||this.modalCleanup||activeDraft||activeRun||!progression||progression.tutorialSeen)return;
      const card=document.createElement('div');card.className='modal-card';card.tabIndex=-1;
      card.innerHTML='<p class="eyebrow">BIENVENUE AU BERCEAU ZÉRO</p><h3>Ta première lignée en trois gestes</h3><p>Les mondes se brisent. Le Progéniteur veut garder une seule lignée. Forge celle qui lui résistera.</p><div class="onboarding-steps"><div class="onboarding-step"><strong>1 · Fusionne</strong><span>Choisis deux origines. Leurs statistiques, éléments et pouvoirs se transmettent.</span></div><div class="onboarding-step"><strong>2 · Façonne</strong><span>Mentor, discipline et événement rendent chaque enfant réellement différent.</span></div><div class="onboarding-step"><strong>3 · Survis</strong><span>Déplace-toi, tire, esquive et combine 1, 2 puis R contre douze vagues.</span></div></div><div class="modal-actions"><button class="ghost-button guide">Guide complet</button><button class="primary-button start">Forger ma première lignée</button></div>';
      const skip=document.createElement('button');
      skip.className='text-button skip-tour';
      skip.textContent='Voir le menu';
      skip.onclick=()=>{this.markTutorialSeen();this.closeModal();};
      card.querySelector('.modal-actions').prepend(skip);
      if(window.matchMedia('(pointer:coarse)').matches)card.querySelector('.onboarding-step:last-child span').textContent='Maintiens ● pour tirer. Touche A et B pour les pouvoirs, F pour la fusion, ↯ pour esquiver.';
      card.querySelector('.guide').addEventListener('click',()=>this.showHelp());
      card.querySelector('.start').addEventListener('click',()=>{this.markTutorialSeen();this.closeModal();this.beginFusion('campaign');});
      this.showModal(card,{onEscape:()=>{this.markTutorialSeen();this.closeModal();}});
    }

    markTutorialSeen() {
      if(LF.storage.data.progression.tutorialSeen||LF.storage.readOnly)return;
      LF.storage.data.progression.tutorialSeen=true;
      if(!LF.storage.save())this.saveError('Le tutoriel pourra réapparaître au prochain démarrage.');
    }

    showSettings() {
      const card=document.createElement('div');card.className='modal-card';card.tabIndex=-1;
      card.innerHTML='<p class="eyebrow">RÉGLAGES</p><h3>Confort et accessibilité</h3><p>Ces préférences sont enregistrées avec la dynastie.</p><div class="settings-grid"><div class="setting-row"><span><strong>Son</strong><small>Musique, voix et effets stéréo</small></span><button class="ghost-button toggle-button sound-setting"></button></div><div class="setting-row"><span><strong>Mouvements réduits</strong><small>Supprime les animations non essentielles</small></span><button class="ghost-button toggle-button motion-setting"></button></div><div class="setting-row"><span><strong>Contraste renforcé</strong><small>Éclaircit les textes et les contours</small></span><button class="ghost-button toggle-button contrast-setting"></button></div><label class="setting-row"><span><strong>Qualité des effets</strong><small>Adapte les particules aux performances de l’appareil</small></span><select class="quality-setting"><option value="auto">Automatique</option><option value="high">Élevée</option><option value="medium">Moyenne</option><option value="low">Économie</option></select></label></div><div class="modal-actions"><button class="primary-button close-settings">Terminé</button></div>';
      const bindToggle=(selector,key,label)=>{
        const button=card.querySelector(selector);
        const render=()=>{const value=Boolean(LF.storage.data.settings[key]);button.textContent=value?label+' : activé':label+' : désactivé';button.setAttribute('aria-pressed',String(value));};
        button.addEventListener('click',()=>{LF.storage.data.settings[key]=!LF.storage.data.settings[key];if(!LF.storage.save())this.saveError('Le réglage n’a pas pu être enregistré.');this.applySettings();render();});
        render();
      };
      const grid=card.querySelector('.settings-grid');
      const mixer=document.createElement('section');
      mixer.className='mixer';
      const track=()=>LF.audio.frenchVoice()?.name||'Aucune voix française locale détectée. Les sous-titres restent disponibles.';
      mixer.innerHTML='<div class="mix-head"><strong>Mixage</strong><button class="ghost-button voice-check">Essayer la voix</button></div><small class="voice-info"></small>';
      const setVoiceInfo=()=>{mixer.querySelector('.voice-info').textContent=track();};
      setVoiceInfo();
      mixer.querySelector('.voice-check').onclick=()=>{setVoiceInfo();LF.audio.voice('forge');};
      for(const [key,name] of [['musicVolume','Musique'],['fxVolume','Effets'],['voiceVolume','Voix']]){
        const row=document.createElement('label');
        row.innerHTML='<span>'+name+'</span><input type="range" min="0" max="100" step="1" name="'+key+'"><output></output>';
        const slider=row.querySelector('input'),out=row.querySelector('output');
        const refresh=()=>{
          slider.value=LF.storage.data.settings[key];
          out.value=slider.value+' %';
          LF.audio.mix(LF.storage.data.settings);
        };
        slider.oninput=()=>{LF.storage.data.settings[key]=Number(slider.value);refresh();};
        slider.onchange=()=>{
          if(!LF.storage.save())this.saveError('Le volume n’a pas pu être enregistré.');
          refresh();
          if(key==='fxVolume')LF.audio.play('select');
        };
        refresh();
        mixer.appendChild(row);
      }
      grid.firstElementChild.after(mixer);
      mixer.insertAdjacentHTML('afterend','<div class="setting-row"><span><strong>Sous-titres</strong><small>Affiche les répliques même quand le son est coupé.</small></span><button class="ghost-button toggle-button caption-setting"></button></div>');
      bindToggle('.caption-setting','subtitles','Sous-titres');
      bindToggle('.sound-setting','sound','Son');
      bindToggle('.motion-setting','reducedMotion','Mouvements réduits');
      bindToggle('.contrast-setting','highContrast','Contraste');
      const quality=card.querySelector('.quality-setting');quality.value=LF.storage.data.settings.quality||'auto';
      quality.addEventListener('change',()=>{LF.storage.data.settings.quality=quality.value;if(!LF.storage.save()){quality.value=LF.storage.data.settings.quality||'auto';this.saveError('Le réglage n’a pas pu être enregistré.');}});
      card.querySelector('.close-settings').addEventListener('click',()=>this.closeModal());
      LF.device.add(this,card);
      this.showModal(card);
    }

    showLegacy() {
      const node=this.mount(this.template('legacyTemplate'),'legacy','HÉRITAGE DU BERCEAU — STABILISATION');
      const grid=node.querySelector('.legacy-grid');
      const render=()=>{
        const legacy=LF.storage.data.progression.legacy;
        node.querySelector('.legacy-balance').innerHTML='<small>ESSENCE DISPONIBLE</small><strong>◆ '+U.formatNumber(LF.storage.data.essence)+'</strong>';
        grid.innerHTML='';
        for(const upgrade of LF.LEGACY_UPGRADES){
          const rank=Number(legacy[upgrade.id])||0;
          const cost=upgrade.baseCost*(rank+1);
          const card=document.createElement('article');card.className='legacy-card';
          const ranks=Array.from({length:upgrade.maxRank},(_,index)=>'<span class="'+(index<rank?'active':'')+'"></span>').join('');
          card.innerHTML='<canvas class="legacy-art" width="160" height="160" aria-hidden="true"></canvas><h3>'+U.escapeHtml(upgrade.name)+'</h3><p>'+U.escapeHtml(upgrade.desc)+'</p><div class="legacy-ranks" aria-label="Rang '+rank+' sur '+upgrade.maxRank+'">'+ranks+'</div><button class="secondary-button" '+(rank>=upgrade.maxRank?'disabled':'')+'>'+(rank>=upgrade.maxRank?'Rang maximum':'Investir ◆ '+U.formatNumber(cost))+'</button>';
          LF.art.icon(card.querySelector('canvas'),upgrade.id);
          card.querySelector('button').addEventListener('click',()=>{
            if(LF.storage.purchaseLegacy(upgrade.id,cost,upgrade.maxRank)){LF.audio.play('level');this.refreshMeta();render();this.toast(upgrade.name+' atteint le rang '+(rank+1)+'.');}
            else if(LF.storage.lastError)this.saveError('L’investissement n’a pas pu être enregistré.');
            else this.toast('Essence insuffisante ou rang maximum atteint.','error');
          });
          grid.appendChild(card);
        }
      };
      render();
    }

    showCodex() {
      const node=this.mount(this.template('codexTemplate'),'codex','ARCHIVES — CODEX DES LIGNÉES');
      const {dynasty,statistics,progression}=LF.storage.data;
      const {pairKey,mutations}=LF.fusion;
      const ids=new Set(LF.ORIGINS.map(o=>o.id));
      const pairs=new Set();
      for(const heir of dynasty){
        const a=heir.parents.a.id,b=heir.parents.b.id;
        if(ids.has(a)&&ids.has(b))pairs.add(pairKey(a,b));
      }
      const wins=LF.REALMS.filter(r=>statistics.bossesDefeated.includes(r.boss.name));
      const found=mutations.filter(m=>statistics.mutationsFound.includes(m.id));
      const ranks=LF.LEGACY_UPGRADES.reduce((sum,u)=>sum+(progression.legacy[u.id]||0),0);
      const n=ids.size;
      const goals=[['Paires archivées',pairs.size,n*(n+1)/2],['Mutations découvertes',found.length,mutations.length],
        ['Boss vaincus',wins.length,LF.REALMS.length],['Rangs d’héritage',ranks,LF.LEGACY_UPGRADES.reduce((sum,u)=>sum+u.maxRank,0)]];
      const pureCount=LF.ORIGINS.filter(o=>pairs.has(pairKey(o.id,o.id))).length;
      goals.push(['Doubles archivés',pureCount,n]);
      const choices=new Set(dynasty.flatMap(child=>child.chronicles));
      const known=[...choices].filter(key=>!key.startsWith('crossroads:'));
      const meetings=LF.story.crossroads.filter(scene=>scene.choices.some(c=>choices.has('crossroads:'+c.id)));
      const guardians=LF.academy.unlocked(LF.storage.data);
      goals.push(['Souvenirs archivés',LF.journal.allMemories().size,3],['Décisions de branche',known.length,6],['Épreuves du miroir',progression.reverse.best,3]);
      goals.push(['Gardiens à l’Académie',guardians.size,8],['Héritages croisés',meetings.length,3],
        ['Décisions des deux familles',choices.size-known.length,6]);
      goals.push(['Dernier quai · sceaux',LF.quay.count(progression),4],
        ['Clef et lanterne · sceaux',LF.voyages.seals(progression),8],
        ['Destinations du Verger',LF.voyages.destinations(progression),2],
        ['Maîtrises du Verger',['falls','moon'].filter(id=>progression.unlockedFeatures.includes('voyage_'+id+'_gold')).length,2]);
      const expedition=progression.expansion;
      goals.push(['Royaumes perdus · vagues',expedition.best,12],['Gardiens secrets',expedition.secrets.length,2],['Dénouements',expedition.endings.length,3]);
      node.querySelector('.codex-goals').innerHTML=goals.map(([name,value,max])=>
        '<article><strong>'+value+' / '+max+'</strong>'+name+'<progress aria-label="'+name+'" max="'+max+'" value="'+value+'"></progress></article>').join('');
      node.querySelector('.codex-back').onclick=()=>this.showMenu();
      const portraits=node.querySelector('.codex-origins');
      const detail=node.querySelector('.codex-detail');
      const list=node.querySelector('.codex-pairs');
      const inspect=origin=>{
        for(const button of portraits.children)button.setAttribute('aria-pressed',String(origin.id===button.dataset.id));
        detail.innerHTML='<canvas width="320" height="320"></canvas><div><p class="eyebrow">'+origin.role+'</p><h3>'+origin.name+'</h3><p>'+origin.lore+'</p><strong>'+origin.ability.name+'</strong><p>'+origin.ability.desc+'</p></div>';
        LF.inheritance.explain(detail.querySelector('div'),origin);
        LF.render.drawPortrait(detail.querySelector('canvas'),origin);
        const element=origin.element, form=LF.legend.forms[element],ultimate=LF.pure.skills[element];
        const facts=document.createElement('div');
        facts.className='legend-facts';
        facts.innerHTML='<canvas width="336" height="336" aria-hidden="true"></canvas><div><strong>✦ '+form.name+'</strong><p>'+form.desc+' '+LF.legend.hint+'</p><strong>Double · '+ultimate.name+'</strong><p>'+ultimate.desc+' '+LF.pure.hint+'</p></div>';
        detail.append(facts);
        const tile=facts.querySelector('canvas'), ctx=tile.getContext('2d');
        const paint=()=>{
          if(!tile.isConnected)return;
          ctx.clearRect(0,0,tile.width,tile.height);
          LF.art.heir(ctx,origin,168,168,318,'legend');
        };
        LF.art.whenReady(tile,paint);
        LF.art.poseReady('legend',paint);
        paint();
        list.replaceChildren();
        for(const other of LF.ORIGINS){
          const seen=pairs.has(pairKey(origin.id,other.id));
          const button=document.createElement('button');
          const signature=origin===other?ultimate.desc:LF.SIGNATURES[pairKey(origin.element,other.element)];
          button.className='ghost-button codex-pair'+(signature?' signature':'');
          button.innerHTML='<strong>'+other.name+'</strong><span>'+LF.fusion.getSynergy(origin,other).name+'</span><small>'+(seen?'✓ Archivée':'À forger')+'</small>';
          button.title=signature||('Forger '+origin.name+' et '+other.name);
          if(signature)button.querySelector('span').append(origin===other?' · Ultime':' · Effet unique');
          button.onclick=()=>this.beginFusion('campaign',origin,other);
          list.appendChild(button);
        }
      };
      for(const origin of LF.ORIGINS){
        const button=document.createElement('button');
        button.dataset.id=origin.id;
        button.innerHTML='<canvas width="160" height="160"></canvas><span>'+origin.name+'</span>';
        button.onclick=()=>inspect(origin);
        portraits.appendChild(button);
        LF.render.drawPortrait(button.querySelector('canvas'),origin);
      }
      inspect(LF.ORIGINS[0]);
      const tactics=['Passe entre les quatorze tirs du cercle. Garde une esquive pour la deuxième salve.',
        'Sors du grand cercle avant sa fermeture. Élimine les renforts avant d’être encerclé.',
        'Change de direction entre les salves. Retrouve la cible après chaque téléportation.'];
      for(const realm of LF.REALMS){
        const article=document.createElement('article');
        article.innerHTML='<canvas width="200" height="200"></canvas><small>'+realm.name+'</small><h3>'+realm.boss.name+'</h3><strong>'+(wins.includes(realm)?'Vaincu':'À affronter')+'</strong><p>'+tactics[realm.index]+'</p>';
        node.querySelector('.codex-realms').appendChild(article);
        LF.art.emblem(article.querySelector('canvas'),realm.boss.type);
      }
      const school=document.createElement('button');
      school.className='secondary-button codex-academy';
      school.textContent='Académie des gardiens · '+guardians.size+' / 8';
      school.onclick=()=>LF.academy.open(this);
      node.querySelector('.codex-realms').after(school);
      const hints=['Une troisième couleur rompt l’équilibre.','Les portes de la forge semblent soudain plus basses.','Le corps hésite entre deux plans.','Un second battement répond au premier.','La couronne concentre une puissance dangereuse.','Les quatre caractéristiques portent la même empreinte.'];
      node.querySelector('.codex-mutations').innerHTML=mutations.map((m,i)=>'<li><strong>'+(found.includes(m)?'✓ '+m.name:'Anomalie 0'+(i+1)+' · Inconnue')+'</strong>'+(found.includes(m)?m.desc:hints[i])+'</li>').join('');
    }

    showHelp() {
      this.markTutorialSeen();
      const node=this.mount(this.template('helpTemplate'),'help','MANUEL DU BERCEAU — OUVERT');
      node.querySelector('.help-play').addEventListener('click',()=>this.beginFusion('campaign'));
    }
  }

  window.addEventListener('DOMContentLoaded',()=>{
    window.legacyForgeApp=new LegacyForgeApp();
  });
})();
