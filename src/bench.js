(function () {
  'use strict';
  const LF=window.LF;
  const U=LF.utils;
  const DT=1/60;
  const silent=Object.freeze({play(){},voice(){},tension(){},startMusic(){},stopMusic(){},setPaused(){}});
  const emptyHud={querySelector(){return null;}};
  const fixedEducation={mentor:'zero',discipline:'engineer',event:'rescue'};

  function parameters({seed='PRISME',wave=8,style='orbit',second=true}={}) {
    if(typeof seed!=='string'||!/^[A-Z0-9_-]{1,12}$/.test(seed)||
       !Number.isInteger(wave)||wave<1||wave>12||
       !['orbit','hold','basic'].includes(style)||typeof second!=='boolean')throw Error('Paramètres de combat invalides.');
    return {seed,wave,style,second};
  }

  function build(a,b) {
    // Une graine de forge constante permet de modifier le combat indépendamment.
    return LF.fusion.generateChild(LF.ORIGINS[a],LF.ORIGINS[b],fixedEducation,'PRISME');
  }

  function encode(config,heroes) {
    const pair = heroes.map(child=>LF.fusion.encodeChild(child));
    if(pair.length!==2||pair.some(code=>code.length>120000))throw Error('Duo trop volumineux.');
    return 'LAB1-'+U.encodeData({rules:parameters(config),pair});
  }

  function decode(code) {
    if(typeof code!=='string'||code.length>330000||!/^LAB1-[A-Za-z0-9+/_=-]+$/.test(code))
      throw Error('Code LAB1 invalide.');
    const {rules,pair}=U.decodeData(code.slice(5));
    if(!rules||!Array.isArray(pair)||pair.length!==2||!pair.every(c=>typeof c==='string'))
      throw Error('Duo incomplet.');
    return {config:parameters(rules),heroes:pair.map(c=>LF.fusion.decodeChild(c))};
  }

  const WIDTH=1280,HEIGHT=720,MAX_TICKS=60*60;

  // Le pilote et les compteurs appartiennent à cette copie d’arène. Aucun
  // écouteur de commandes, appel de sauvegarde ou résultat de campagne.
  class Trial extends LF.ArenaGame {
    constructor(child,config,canvas) {
      const rules=parameters(config);
      const key=rules.seed+'/'+rules.wave;
      const ctx=canvas?.getContext('2d');
      ctx?.setTransform(canvas.width/WIDTH,0,0,canvas.height/HEIGHT,0,0);
      let serial=0;
      super({width:WIDTH,height:HEIGHT,getContext:()=>ctx},U.deepClone(child),emptyHud,{
        bench:true,quality:'low',audio:silent,enemyGeneration:1,
        random:U.seeded(key+'/combat'),drawRandom:U.seeded(key+'/image'),
        entityId:kind=>kind+'_'+(++serial)
      });
      this.rules=rules;
      this.decorSeed=U.hashString(key);
      this.realmIndex=Math.floor((rules.wave-1)/4);
      this.wave=(rules.wave-1)%4;
      this.ticks=0;
      this.lastFusion=-Infinity;
      this.meter={damage:0,hurt:0,healed:0,blocked:0,forms:0,second:0,impacts:0};
      this.targets=new Set();
      this.outcome='En cours';
      if(!canvas)this.reducedMotion=true;
      this.spawned=this.retired=0;
      this.spawnRng=U.seeded(key+'/entrées');
      this.summonRng=U.seeded(key+'/renforts');
      this.withRandom(U.seeded(key+'/vague'),()=>this.startWave());
    }
    bindInput() {}
    gainXp() {}
    readLegacyRanks() { return {vitality:0,power:0,resonance:0}; }

    // Isoler le tirage des entrées évite qu'un effet visuel, un coup critique
    // ou un ennemi divisé ne déplace la prochaine créature de la vague.
    withRandom(rng,operation) {
      const original=this.callbacks.random;
      this.callbacks.random=rng;
      try { return operation(); }
      finally { this.callbacks.random=original; }
    }
    spawnEnemy(type,options={}) {
      return this.withRandom(options.mini?this.summonRng:this.spawnRng,()=>super.spawnEnemy(type,options));
    }
    healPlayer(...args) {
      const before=this.player.hp;
      super.healPlayer(...args);
      this.meter.healed+=this.player.hp-before;
    }
    damagePlayer(...args) {
      const before=this.player.hp;
      super.damagePlayer(...args);
      this.meter.hurt+=Math.max(0,before-this.player.hp);
    }
    damageEnemy(enemy,...args) {
      if(!enemy||enemy.dead)return;
      const before=enemy.hp;
      super.damageEnemy(enemy,...args);
      const loss=Math.max(0,before-Math.max(0,enemy.hp));
      if(!loss)return;
      this.meter.damage+=loss;
      this.meter.impacts++;
      this.targets.add(enemy);
    }
    spawnEnemyProjectile(...args) {
      super.spawnEnemyProjectile(...args);
      this.spawned++;
    }
    updateProjectiles(dt) {
      // Dans cette phase, retrancher les expirations et collisions ordinaires.
      // Les pétales de givre, eux, constituent des interceptions.
      const count=this.enemyProjectiles.length;
      const petals=this.frostPetals;
      const dispelled=this.enemyProjectiles.reduce((n,shot)=>n+Number(!!shot.dispelled),0);
      super.updateProjectiles(dt);
      this.retired+=count-this.enemyProjectiles.length-(petals-this.frostPetals)-dispelled;
    }
    checkWaveClear() {
      if(!this.spawnQueue.length&&!this.enemies.some(e=>!e.dead))this.end(true);
    }
    end(victory) {
      if(this.ended)return;
      this.outcome=victory?'Vague vaincue':'Défaite';
      this.ended=true;
      this.waveActive=false;
    }
    pilot() {
      const p=this.player, target=this.nearestEnemy(p.x,p.y,9999);
      this.touchBasic=!!target;
      if(!target)return;
      if(this.rules.style!=='hold') {
        // Un même cercle de consignes, même si les vitesses de suivi divergent.
        const x=WIDTH*.5+Math.cos(this.time*.72)*234-p.x;
        const y=HEIGHT*.5+Math.sin(this.time*.72)*172-p.y;
        const length=Math.max(8,Math.hypot(x,y));
        this.touchVector={x:x/length,y:y/length};
        if(!p.dashCooldown&&Math.hypot(target.x-p.x,target.y-p.y)<100)this.dash();
      }
      if(this.rules.style==='basic')return;
      if(this.ticks>=48&&!p.cooldowns.a)this.castAbility('a',true);
      if(this.ticks>=84&&!p.cooldowns.b)this.castAbility('b',true);
      if(this.ticks>=132&&!p.cooldowns.fusion) {
        this.castFusion(true);
        this.lastFusion=this.ticks;
        if(this.metamorph?.active)this.meter.forms++;
      } else if(this.rules.second&&this.ticks-this.lastFusion>=90&&
        (LF.pure?.canRecast(this)||LF.signatures.canRecast(this))) {
        this.castFusion(true);
        this.meter.second++;
      }
    }
    advance() {
      if(this.ended)return;
      const count=this.enemyProjectiles.length;
      this.spawned=this.retired=0;
      this.pilot();
      if(!this.ended)this.update(DT);
      this.meter.blocked+=Math.max(0,count+this.spawned-this.retired-this.enemyProjectiles.length);
      this.runTime=++this.ticks*DT;
      if(!this.ended&&this.ticks>=MAX_TICKS) {
        this.end(false);
        this.outcome='Temps écoulé';
      }
    }
    result() {
      const {damage,hurt,healed,blocked,forms,second,impacts}=this.meter;
      const rounded=n=>Math.round(n*10)/10;
      return {
        outcome:this.outcome,time:rounded(this.runTime),hp:rounded(this.player.hp),maxHp:this.player.maxHp,
        damage:rounded(damage),dps:rounded(this.runTime?damage/this.runTime:0),
        hurt:rounded(hurt),healed:rounded(healed),blocked,forms,second,impacts,
        targets:this.targets.size,kills:this.stats.kills,hits:this.stats.hits
      };
    }
  }
  const metrics=[
    ['time','Durée (s)'],['damage','Dégâts utiles'],['dps','Dégâts / seconde'],['hurt','PV perdus'],
    ['healed','Soin utile'],['blocked','Tirs interceptés'],['hits','Impacts de projectiles'],
    ['targets','Cibles touchées'],['kills','Éliminations'],['forms','Formes légendaires'],['second','Seconds gestes']
  ];
  const fmt = new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
  function analysis([a,b]) {
    const won=x=>x.outcome==='Vague vaincue';
    if(won(a)!==won(b))return 'Seul le sujet '+(won(a)?'A':'B')+' a franchi la vague.';
    if(won(a)&&a.time!==b.time)
      return 'Le sujet '+(a.time<b.time?'A':'B')+' a terminé '+fmt.format(Math.abs(a.time-b.time))+' s plus tôt.';
    if(!won(a)&&!won(b))return 'Aucun sujet n’a franchi la vague. Compare leur survie ou essaie le combat mobile.';
    return 'Les deux sujets ont terminé dans le même dixième de seconde.';
  }

  function open(app,selected=null) {
    const root=document.createElement('section');
    root.className='bench-screen screen-enter';
    const q=s=>root.querySelector(s);
    root.innerHTML=`
      <header class="section-heading compact-heading">
        <div><p class="eyebrow">LABORATOIRE LIBRE · ESSAI EN PARALLÈLE</p>
        <h2>Combat comparatif</h2><p>Deux héritiers, une même vague. Aucune modification de la dynastie.</p></div>
        <button class="ghost-button bench-back">Retour à la forge</button>
      </header>
      <div class="bench-settings">
        <label>Vague des Fractures<select class="bench-wave"></select></label>
        <label>Graine du combat<input class="bench-seed" maxlength="12" value="PRISME" spellcheck="false" autocomplete="off"></label>
        <label>Pilotage<select class="bench-style"><option value="orbit">Mobile · tous pouvoirs</option>
          <option value="hold">Fixe · tous pouvoirs</option><option value="basic">Mobile · tir simple</option></select></label>
        <label class="bench-check"><input class="bench-second" type="checkbox" checked>Second geste</label>
      </div>
      <div class="bench-sides"></div>
      <div class="bench-controls">
        <button class="primary-button bench-start">Lancer le duel</button>
        <button class="secondary-button bench-pause" disabled>Pause</button>
        <button class="ghost-button bench-fast">Voir le bilan</button>
        <button class="ghost-button bench-edit" hidden>Modifier le duel</button>
        <label>Lecture<select class="bench-speed"><option value="1">× 1</option><option value="2">× 2</option><option value="4">× 4</option></select></label>
      </div>
      <p role="status" class="bench-status"></p>
      <div class="bench-results" hidden>
        <table><caption>Relevé de combat</caption><thead><tr><th scope="col">Mesure</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody></tbody></table>
      </div>
      <details class="bench-share"><summary>Partager ou charger un duel</summary>
        <p>Le code LAB1 contient les deux fiches, leurs parents et les paramètres du combat. Il ne contient pas les historiques de missions. Charge-le dans cette édition du jeu pour reproduire le test.</p>
        <textarea maxlength="330000" rows="3" placeholder="LAB1-…" aria-label="Code de duel LAB1" spellcheck="false"></textarea>
        <div class="bench-controls"><button class="secondary-button bench-copy">Copier le duo</button>
          <button class="ghost-button bench-load">Charger le duo</button></div>
      </details>
      <details><summary>Comment lire les mesures</summary>
        <p>Vagues 1 à 12 des Fractures. Chaque sujet conserve ses statistiques et sa génération. Tous les ennemis affrontent une génération de référence G1, avec les mêmes points d’entrée et les mêmes reliques. Limite de 60 s au niveau 1, sans rang permanent ni carte.</p>
        <p>Le pilote mobile tourne et esquive. Le pilote fixe garde sa place, sauf déplacement par un pouvoir. Tous deux visent l’ennemi le plus proche. Avec les pouvoirs, A puis B préparent la fusion. Le second geste relance la fusion si la paire le permet.</p>
        <p>La forge rapide utilise toujours le Berceau Zéro, l’Académie du Berceau, le Sauvetage impossible et la graine PRISME. Utilise le laboratoire libre ou un héritier archivé pour essayer une autre éducation.</p>
        <p>Les dégâts et soins utiles ne comptent que les PV retirés ou rendus. Les impacts comptent chaque contact de projectile, y compris les traversées. Les tirs interceptés comprennent les renvois et les barrières. Une invocation peut augmenter le nombre de cibles d’un seul côté.</p>
      </details>`;
    app.mount(root,'bench','LABORATOIRE LIBRE — COMBAT COMPARATIF');
    const wave=q('.bench-wave'),seed=q('.bench-seed'),style=q('.bench-style'),second=q('.bench-second');
    const start=q('.bench-start'),pause=q('.bench-pause'),fast=q('.bench-fast'),speed=q('.bench-speed');
    const status=q('.bench-status'),results=q('.bench-results'),area=q('textarea');
    const config=()=>parameters({seed:seed.value.trim().toUpperCase(),wave:Number(wave.value),style:style.value,second:second.checked});
    for(let i=1;i<=12;i++) {
      const realm=LF.REALMS[Math.floor((i-1)/4)];
      const name=(i%4?realm.name:realm.boss.name).toLocaleLowerCase('fr-FR');
      wave.add(new Option(i+' · '+name[0].toUpperCase()+name.slice(1),i));
    }
    wave.value='8';
    const heroes=[selected,...(app.labParents||[]),...LF.storage.data.dynasty].filter(Boolean);
    let trials=[],frame=0,last=0,credit=0,mode='idle',lastPaint=0;
    const reduced=LF.art.reduced();
    const sides=['A','B'].map((letter,i)=>{
      const side=document.createElement('article');
      side.className='bench-side bench-'+letter.toLowerCase();
      side.innerHTML=`
        <div class="bench-identity"><canvas class="bench-portrait" width="172" height="172" aria-hidden="true"></canvas>
          <div><span class="eyebrow">SUJET ${letter}</span><h3></h3><span class="bench-detail"></span></div></div>
        <div class="bench-choices"><label>Héritier ${letter}<select class="bench-source"><option value="">Forge rapide</option></select></label>
          <label>Origine 1<select class="bench-first" aria-label="Première origine du sujet ${letter}"></select></label>
          <label>Origine 2<select class="bench-last" aria-label="Deuxième origine du sujet ${letter}"></select></label>
        </div>
        <div class="bench-field" hidden><canvas class="bench-arena" width="640" height="360" aria-hidden="true"></canvas>
          <div class="bench-track"><span></span></div>
          <div class="bench-score"><b></b><span></span></div></div>`;
      q('.bench-sides').append(side);
      const el=s=>side.querySelector(s);
      const source=el('.bench-source'),first=el('.bench-first'),last=el('.bench-last');
      for(const select of [first,last]) LF.ORIGINS.forEach((hero,n)=>select.add(new Option(hero.name,n)));
      first.value=i?'4':'0';
      last.value=i?'5':'1';
      function roster() {
        source.length=1;
        heroes.forEach((h,n)=>source.add(new Option(h.name+' · G'+h.generation+(n===0&&selected?' · Forge':''),n)));
      }
      roster();
      if(selected&&!i)source.value='0';
      let child;
      function choose() {
        const free=source.value==='';
        first.parentElement.hidden=last.parentElement.hidden=!free;
        child=free?build(+first.value,+last.value):heroes[+source.value];
        el('h3').textContent=child.name+' · G'+child.generation;
        const {parentA,parentB}=child.abilities;
        const power=LF.pure?.forChild(child)?.name||child.abilities.fusion.name;
        el('.bench-detail').textContent=LF.ELEMENTS[parentA.element].name+' × '+LF.ELEMENTS[parentB.element].name+' · '+power;
        LF.render.drawPortrait(el('.bench-portrait'),child,{time:0});
      }
      choose();
      const field=el('.bench-field'),canvas=el('.bench-arena'),track=el('.bench-track span');
      const readout=el('.bench-score b'),clock=el('.bench-score span');
      return {field,canvas,choose,source,roster,child:()=>child,
        paint(game) {
          game.draw();
          track.style.width=U.clamp(100*game.player.hp/game.player.maxHp,0,100)+'%';
          readout.textContent=(game.ended?game.outcome:'PV '+Math.ceil(game.player.hp))+' · '+fmt.format(Math.round(game.meter.damage))+' dégâts';
          clock.textContent=fmt.format(Math.round(game.runTime*10)/10)+' s';
        }
      };
    });

    function cancel() {
      cancelAnimationFrame(frame);
      frame=0; credit=0; last=0;
    }
    function controls(next) {
      mode=next;
      root.classList.toggle('bench-live',mode!=='idle');
      q('.bench-edit').hidden=mode==='idle';
      pause.disabled=mode!=='running'&&mode!=='paused';
      pause.textContent=mode==='paused'?'Reprendre':'Pause';
      start.textContent=mode==='idle'?'Lancer le duel':mode==='finished'?'Rejouer':'Recommencer';
      fast.disabled=mode==='finished'||mode==='fast';
    }
    function refresh() {
      cancel();controls('idle');
      trials=[];results.hidden=true;
      for(const side of sides){side.field.hidden=true;side.choose();}
      second.disabled=style.value==='basic';
      status.textContent='Ennemis de référence G1 · Niveau 1 sans cartes ni rangs · 60 s maximum';
    }
    function paint() {
      trials.forEach((game,i)=>sides[i].paint(game));
    }
    function finish() {
      cancel();controls('finished');paint();
      const pair=trials.map(g=>g.result());
      status.textContent=analysis(pair);
      const body=q('tbody');
      body.replaceChildren();
      for(const [key,label] of [['outcome','Issue'],...metrics]) {
        const row=body.insertRow(),th=document.createElement('th');
        th.scope='row';th.textContent=label;row.append(th);
        for(const entry of pair)row.insertCell().textContent=key==='outcome'?entry[key]:fmt.format(entry[key]);
      }
      results.hidden=false;
      if(!root.querySelector('details[open]'))status.scrollIntoView({block:'start'});
    }
    function loop(now) {
      if(mode!=='running'&&mode!=='fast')return;
      if(mode==='fast')credit=120;
      else credit+=Math.min(.1,(now-(last||now))/1000)*60*Number(speed.value);
      last=now;
      const deadline=performance.now()+10;
      while(credit>=1) {
        for(const g of trials)g.advance();
        if(trials.every(g=>g.ended))return finish();
        credit--;
        if(performance.now()>=deadline)break;
      }
      credit=Math.min(credit,30);
      if(mode==='running'&&now-lastPaint>=(reduced?320:32)){paint();lastPaint=now;}
      frame=requestAnimationFrame(loop);
    }
    function run(skip) {
      let rules;
      try{rules=config();}
      catch {seed.focus();app.toast('Graine de 1 à 12 lettres A–Z, chiffres, tirets ou traits de soulignement.','error');return;}
      cancel();
      seed.value=rules.seed;
      if(!skip||!trials.length)trials=sides.map(s=>new Trial(s.child(),rules,s.canvas));
      for(const side of sides)side.field.hidden=false;
      results.hidden=true;
      controls(skip?'fast':'running');
      for(const panel of root.querySelectorAll('details'))panel.open=false;
      q('.bench-sides').scrollIntoView({block:'start'});
      status.textContent=skip?'Calcul des résultats…':'Combat en cours · Vague '+rules.wave+' · Graine '+rules.seed;
      paint();
      frame=requestAnimationFrame(loop);
    }
    function toggle() {
      if(mode==='running'){
        cancel();controls('paused');paint();
        status.textContent='Duel en pause.';
      } else if(mode==='paused') {
        controls('running');status.textContent='Combat en cours.';
        frame=requestAnimationFrame(loop);
      }
    }
    function visibility() { if(document.hidden&&mode==='running')toggle(); }
    document.addEventListener('visibilitychange',visibility);
    app.onCleanup(()=>{cancel();document.removeEventListener('visibilitychange',visibility);});
    q('.bench-back').onclick=()=>selected?app.showReveal():app.showFusion();
    start.onclick=()=>run(false);
    q('.bench-edit').onclick=()=>{refresh();wave.focus();root.scrollIntoView({block:'start'});};
    fast.onclick=()=>run(true);
    pause.onclick=toggle;
    q('.bench-copy').onclick=async()=>{
      try{area.value=encode(config(),sides.map(s=>s.child()));}
      catch {app.toast('Vérifie la graine avant de copier.','error');return;}
      area.select();
      try{await U.copyText(area.value);app.toast('Code de duel copié.');}
      catch {area.select();app.toast('Copie manuellement le code sélectionné.','error');}
    };
    q('.bench-load').onclick=()=>{
      let imported;
      try{imported=decode(area.value.trim());}
      catch {app.toast('Code LAB1 incomplet ou invalide.','error');return;}
      const rules=imported.config;
      wave.value=String(rules.wave);style.value=rules.style;seed.value=rules.seed;second.checked=rules.second;
      // Deux entrées temporaires maximum, même après de nombreux imports.
      heroes.splice(originalCount,2,...imported.heroes);
      sides.forEach((s,i)=>{s.roster();s.source.value=String(originalCount+i);});
      refresh();app.toast('Duo chargé pour cette session.');
      start.focus();root.scrollIntoView({block:'start'});
    };
    const originalCount=heroes.length;
    for(const input of root.querySelectorAll('.bench-settings select,.bench-choices select,.bench-second'))input.onchange=refresh;
    seed.oninput=refresh;
    refresh();
  }

  LF.bench={build,parameters,encode,decode,Trial,open};
})();
