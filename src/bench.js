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

  function seriesRules(options) {
    if(!options||![3,5,10].includes(options.count)||typeof options.doubles!=='boolean')
      throw Error('Série invalide.');
    return {count:options.count,doubles:options.doubles};
  }

  function encode(config,heroes,series) {
    const pair = heroes.map(child=>LF.fusion.encodeChild(child));
    if(pair.length!==2||pair.some(code=>code.length>120000))throw Error('Duo trop volumineux.');
    const payload={rules:parameters(config),pair};
    if(series)payload.series=seriesRules(series);
    return (series?'LAB2-':'LAB1-')+U.encodeData(payload);
  }

  function decode(code) {
    if(typeof code!=='string'||code.length>330000||!/^LAB[12]-[A-Za-z0-9+/_=-]+$/.test(code))
      throw Error('Code de laboratoire invalide.');
    const {rules,pair,series}=U.decodeData(code.slice(5));
    if(!rules||!Array.isArray(pair)||pair.length!==2||!pair.every(c=>typeof c==='string'))
      throw Error('Duo incomplet.');
    const result={config:parameters(rules),heroes:pair.map(c=>LF.fusion.decodeChild(c))};
    if(code.startsWith('LAB2-'))result.series=seriesRules(series);
    return result;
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
        // La trajectoire des tireurs dépend de la longueur de l’identifiant.
        entityId:kind=>kind+'_'+String(++serial).padStart(3,'0')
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
      this.bossRng=U.seeded(key+'/gardien');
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
    updateBoss(...args) {
      // Les critiques du héros ne doivent pas déplacer les téléportations.
      this.withRandom(this.bossRng,()=>super.updateBoss(...args));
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
  const won=x=>x.outcome==='Vague vaincue';
  function analysis([a,b]) {
    if(won(a)!==won(b))return 'Seul le sujet '+(won(a)?'A':'B')+' a franchi la vague.';
    if(won(a)&&a.time!==b.time)
      return 'Le sujet '+(a.time<b.time?'A':'B')+' a terminé '+fmt.format(Math.abs(a.time-b.time))+' s plus tôt.';
    if(!won(a)&&!won(b))return 'Aucun sujet n’a franchi la vague. Compare leur survie ou essaie le combat mobile.';
    return 'Les deux sujets ont terminé dans le même dixième de seconde.';
  }

  function seriesSeeds(seed,count) {
    // Garder le duel initial et le même préfixe quand on prolonge la série.
    const seeds=[seed],prefix='R'+U.hashString(seed).toString(36).toUpperCase()+'_';
    for(let i=2;seeds.length<count;i++) {
      const next=prefix+String(i).padStart(2,'0');
      if(seed!==next)seeds.push(next);
    }
    return seeds;
  }
  const round=n=>Math.round(n*10)/10;
  const mean=list=>round(list.reduce((sum,n)=>sum+n,0)/list.length);
  function median(list) {
    const values=[...list].sort((a,b)=>a-b);
    if(!values.length)return null;
    const m=Math.floor(values.length/2);
    return round((values[m]+values[values.length-1-m])/2);
  }
  const hpRate=r=>100*U.clamp(r.hp/r.maxHp,0,1);
  function summarize(results) {
    const times=results.filter(won).map(r=>r.time);
    const averages=Object.fromEntries(metrics.map(([key])=>[key,mean(results.map(r=>r[key]))]));
    return {
      wins:times.length, rate:round(100*times.length/results.length),
      losses:results.filter(r=>r.outcome==='Défaite').length,
      expired:results.filter(r=>r.outcome==='Temps écoulé').length,
      median:median(times), best:times.length?Math.min(...times):null, worst:times.length?Math.max(...times):null,
      life:mean(results.map(hpRate)), averages, results
    };
  }
  function rank(subjects) {
    const compare=(a,b)=>b.wins-a.wins||(a.wins?a.median-b.median:b.averages.time-a.averages.time)||b.life-a.life;
    const ranking=[...subjects].sort(compare);
    ranking.forEach((s,i)=>s.rank=i&&compare(s,ranking[i-1])===0?ranking[i-1].rank:i+1);
    return ranking;
  }

  class Series {
    constructor(pair,config,options) {
      this.config=parameters(config);
      this.options=seriesRules(options);
      this.seeds=seriesSeeds(this.config.seed,this.options.count);
      if(!Array.isArray(pair)||pair.length!==2)throw Error('Duo incomplet.');
      this.heroes=U.deepClone(pair);
      if(this.options.doubles)LF.ORIGINS.forEach((_,i)=>this.heroes.push(build(i,i)));
      this.rows=this.heroes.map(()=>[]);
      this.total=this.heroes.length*this.seeds.length;
      this.completed=0;
      this.current=null;
      this.ranking=null;
    }
    // Une seule arène à la fois, sans dessin. La page rend la main entre les lots.
    advance() {
      if(this.ranking)return;
      const index=this.completed%this.heroes.length;
      const row=this.rows[index];
      if(!this.current)this.current=new Trial(this.heroes[index],{...this.config,seed:this.seeds[row.length]});
      this.current.advance();
      if(!this.current.ended)return;
      row.push(this.current.result());
      this.current=null;
      if(++this.completed!==this.total)return;
      this.subjects=this.rows.map((results,i)=>({
        label:i===0?'A':i===1?'B':'Double '+LF.ORIGINS[i-2].name,
        child:this.heroes[i],...summarize(results)
      }));
      this.ranking=rank(this.subjects);
    }
    csv() {
      if(!this.ranking)throw Error('Série inachevée.');
      const fields=[['outcome','Issue'],['hp','PV restants'],['maxHp','PV max'],...metrics];
      const lines=[['Édition','Vague','Graine','Pilote','Second geste','Rang','Sujet','Héritier','Génération','Équipement','Victoires','Essais','Médiane gagnée (s)',...fields.map(([,label])=>label)]];
      for(const s of this.ranking)s.results.forEach((r,i)=>{
        lines.push([LF.VERSION,this.config.wave,this.seeds[i],this.config.style,this.config.second&&this.config.style!=='basic'?'oui':'non',
          s.rank,s.label,s.child.name,s.child.generation,s.child.gear||'seal',s.wins,this.seeds.length,s.median??'',...fields.map(([key])=>r[key])]);
      });
      // Même une fiche importée doit être lue comme texte par le tableur.
      const cell=v=>typeof v==='number'?String(v).replace('.',','):
        '"'+String(v).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
      return '\uFEFF'+lines.map(line=>line.map(cell).join(';')).join('\r\n')+'\r\n';
    }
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
      <div class="bench-controls bench-duel">
        <button class="primary-button bench-start">Lancer le duel</button>
        <button class="secondary-button bench-pause" disabled>Pause</button>
        <button class="ghost-button bench-fast">Voir le bilan</button>
        <button class="ghost-button bench-edit" hidden>Modifier le duel</button>
        <button class="secondary-button bench-return" hidden>Retour au classement</button>
        <label>Lecture<select class="bench-speed"><option value="1">× 1</option><option value="2">× 2</option><option value="4">× 4</option></select></label>
      </div>
      <div class="bench-batch">
        <div><p class="eyebrow">CLASSEMENT</p><h3>Série de combats</h3></div>
        <label>Terrains communs<select class="bench-count"><option value="3">3 graines</option><option value="5" selected>5 graines</option><option value="10">10 graines</option></select></label>
        <label class="bench-check"><input class="bench-doubles" type="checkbox">Inclure les 12 doubles</label>
        <button class="secondary-button bench-series">Lancer la série</button>
      </div>
      <p role="status" class="bench-status"></p>
      <div class="bench-progress" hidden>
        <progress aria-label="Combats terminés"></progress>
        <button class="ghost-button bench-cancel">Annuler la série</button>
      </div>
      <div class="bench-results bench-table" hidden>
        <table><caption>Relevé de combat</caption><thead><tr><th scope="col">Mesure</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody></tbody></table>
      </div>
      <section class="bench-report" aria-label="Classement de la série" hidden>
        <div class="bench-controls">
          <button class="secondary-button bench-export">Exporter les combats (CSV)</button>
          <button class="ghost-button bench-change">Modifier la série</button>
        </div>
        <div class="bench-leaders"></div>
        <div class="bench-table bench-board">
          <table><caption>Classement par victoires</caption><thead><tr>
            <th scope="col">Rang · Sujet</th><th scope="col">Victoires</th><th scope="col">Médiane (s)</th>
            <th scope="col">PV finaux</th><th scope="col">Dégâts / s</th>
          </tr></thead><tbody></tbody></table>
          <p>À égalité, la victoire médiane la plus rapide prime. Sans victoire, la survie moyenne la plus longue prime. Enfin, les PV restants départagent les sujets.</p>
        </div>
        <div class="bench-table bench-split"><table>
          <caption>Détail par graine</caption><thead><tr><th scope="col">Revoir le duel</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody></tbody>
        </table></div>
        <div class="bench-table bench-averages"><table>
          <caption>Moyennes sur tous les terrains</caption><thead><tr><th scope="col">Mesure</th><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody></tbody>
        </table></div>
      </section>
      <details class="bench-share"><summary>Partager ou charger un duel ou une série</summary>
        <p>Le code contient les deux fiches, leurs parents, les équipements testés et les réglages. LAB2 ajoute la taille de la série et le choix des doubles. Les historiques de missions sont exclus. Rejoue dans cette édition pour reproduire les résultats.</p>
        <textarea maxlength="330000" rows="3" placeholder="LAB1-… ou LAB2-…" aria-label="Code de laboratoire LAB1 ou LAB2" spellcheck="false"></textarea>
        <div class="bench-controls"><button class="secondary-button bench-copy">Copier le duo</button>
          <button class="secondary-button bench-copy-series">Copier la série</button>
          <button class="ghost-button bench-load">Charger le code</button></div>
      </details>
      <details><summary>Comment lire les mesures</summary>
        <p>Vagues 1 à 12 des Fractures. Chaque sujet conserve ses statistiques et sa génération. Tous les ennemis affrontent une génération de référence G1, avec les mêmes points d’entrée et les mêmes reliques. Limite de 60 s au niveau 1, sans rang permanent ni carte.</p>
        <p>Le pilote mobile tourne et esquive. Le pilote fixe garde sa place, sauf déplacement par un pouvoir. Tous deux visent l’ennemi le plus proche. Avec les pouvoirs, A puis B préparent la fusion. Le second geste relance la fusion si la paire le permet.</p>
        <p>La forge rapide utilise toujours le Berceau Zéro, l’Académie du Berceau, le Sauvetage impossible et la graine PRISME. Utilise le laboratoire libre ou un héritier archivé pour essayer une autre éducation.</p>
        <p>Les dégâts et soins utiles ne comptent que les PV retirés ou rendus. Les impacts comptent chaque contact de projectile, y compris les traversées. Les tirs interceptés comprennent les renvois et les barrières. Une invocation peut augmenter le nombre de cibles d’un seul côté.</p>
        <p>Chaque série commence par la graine saisie. Les suivantes sont identiques pour tous les participants. Les douze doubles facultatifs utilisent chacun deux fois la même Origine et les réglages de la forge rapide. L’équipement choisi ici reste dans le laboratoire.</p>
      </details>`;
    app.mount(root,'bench','LABORATOIRE LIBRE — COMBAT COMPARATIF');
    const wave=q('.bench-wave'),seed=q('.bench-seed'),style=q('.bench-style'),second=q('.bench-second');
    const start=q('.bench-start'),pause=q('.bench-pause'),fast=q('.bench-fast'),speed=q('.bench-speed');
    const status=q('.bench-status'),results=q('.bench-results'),area=q('textarea');
    const report=q('.bench-report'),batch=q('.bench-batch'),progress=q('.bench-progress');
    const count=q('.bench-count'),doubles=q('.bench-doubles'),seriesButton=q('.bench-series');
    const options=()=>({count:Number(count.value),doubles:doubles.checked});
    const config=()=>parameters({seed:seed.value.trim().toUpperCase(),wave:Number(wave.value),style:style.value,second:second.checked});
    for(let i=1;i<=12;i++) {
      const realm=LF.REALMS[Math.floor((i-1)/4)];
      const name=(i%4?realm.name:realm.boss.name).toLocaleLowerCase('fr-FR');
      wave.add(new Option(i+' · '+name[0].toUpperCase()+name.slice(1),i));
    }
    wave.value='8';
    const save=LF.storage.data;
    const active=save.activeDraft?.child||save.activeRun?.draft?.child;
    const heroes=[selected,active,...(app.labParents||[]),...save.dynasty].filter(Boolean);
    let trials=[],frame=0,last=0,credit=0,mode='idle',lastPaint=0,series=null;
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
          <label class="bench-kit">Équipement d’essai ${letter}<select class="bench-gear"></select></label>
          <span class="bench-effect"></span>
        </div>
        <div class="bench-field" hidden><canvas class="bench-arena" width="640" height="360" aria-hidden="true"></canvas>
          <div class="bench-track"><span></span></div>
          <div class="bench-score"><b></b><span></span></div></div>`;
      q('.bench-sides').append(side);
      const el=s=>side.querySelector(s);
      const source=el('.bench-source'),first=el('.bench-first'),last=el('.bench-last');
      const gear=el('.bench-gear');
      for(const select of [first,last]) LF.ORIGINS.forEach((hero,n)=>select.add(new Option(hero.name,n)));
      first.value=i?'4':'0';
      last.value=i?'5':'1';
      function roster() {
        source.length=1;
        heroes.forEach((h,n)=>{
          const label=h===selected?'Forge':h===active?'Campagne':save.dynasty.includes(h)?'Archive':'Import';
          source.add(new Option(label+' · '+h.name+' · G'+h.generation,n));
        });
      }
      roster();
      if((selected||active)&&!i)source.value='0';
      let child;
      function choose() {
        const free=source.value==='';
        first.parentElement.hidden=last.parentElement.hidden=!free;
        child=free?build(+first.value,+last.value):U.deepClone(heroes[+source.value]);
        gear.length=0;
        for(const item of LF.inheritance.options(child))gear.add(new Option(item.name+' · '+item.desc,item.id));
        gear.value=child.gear||'seal';
        el('.bench-effect').textContent=LF.inheritance.summary(child);
        el('h3').textContent=child.name+' · G'+child.generation;
        const {parentA,parentB}=child.abilities;
        const power=LF.pure?.forChild(child)?.name||child.abilities.fusion.name;
        const detail=LF.ELEMENTS[parentA.element].name+' × '+LF.ELEMENTS[parentB.element].name+' · '+power;
        el('.bench-detail').textContent=detail;
        LF.render.drawPortrait(el('.bench-portrait'),child,{time:0});
      }
      for(const select of [source,first,last])select.onchange=choose;
      gear.onchange=()=>{
        LF.inheritance.choose(child,gear.value);
        el('.bench-effect').textContent=LF.inheritance.summary(child);
      };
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
      q('.bench-duel').hidden=mode==='series'||mode==='ranked';
      progress.hidden=mode!=='series';
      report.hidden=mode!=='ranked';
      batch.hidden=mode!=='idle';
      q('.bench-return').hidden=!series?.ranking;
      q('.bench-edit').hidden=mode==='idle';
      pause.disabled=mode!=='running'&&mode!=='paused';
      pause.textContent=mode==='paused'?'Reprendre':'Pause';
      start.textContent=mode==='idle'?'Lancer le duel':mode==='finished'?'Rejouer':'Recommencer';
      fast.disabled=mode==='finished'||mode==='fast';
    }
    function refresh() {
      series=null;
      cancel();controls('idle');
      trials=[];results.hidden=true;
      for(const side of sides)side.field.hidden=true;
      second.disabled=style.value==='basic';
      const {count,doubles}=options();
      status.textContent='Série de '+count*(doubles?14:2)+' combats · Ennemis G1 · Niveau 1 sans cartes ni rangs · 60 s maximum';
    }
    function paint() {
      trials.forEach((game,i)=>sides[i].paint(game));
    }
    function tableRow(body,label,values) {
      const row=body.insertRow(),th=document.createElement('th');
      th.scope='row';row.append(th);
      if(typeof label==='string')th.textContent=label;
      else th.append(label);
      for(const value of values)row.insertCell().textContent=typeof value==='number'?fmt.format(value):value;
      return row;
    }
    function finish() {
      cancel();controls('finished');paint();
      const pair=trials.map(g=>g.result());
      status.textContent=analysis(pair);
      const body=q('.bench-results tbody');
      body.replaceChildren();
      for(const [key,label] of [['outcome','Issue'],...metrics])tableRow(body,label,pair.map(r=>r[key]));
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
    function validated() {
      try{return config();}
      catch {seed.focus();app.toast('Graine de 1 à 12 lettres A–Z, chiffres, tirets ou traits de soulignement.','error');}
    }
    function run(skip) {
      const rules=validated();
      if(!rules)return;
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
    function showReport() {
      cancel();controls('ranked');
      trials=[];results.hidden=true;
      seed.value=series.config.seed;
      for(const side of sides)side.field.hidden=true;
      status.textContent=series.total+' combats · Vague '+series.config.wave+' · '+series.seeds.length+
        ' graines · '+style.selectedOptions[0].textContent;
      status.scrollIntoView({block:'start'});
      q('.bench-export').focus({preventScroll:true});
    }
    function finishSeries() {
      const leaders=q('.bench-leaders'),board=q('.bench-board tbody');
      const split=q('.bench-split tbody'),averages=q('.bench-averages tbody');
      for(const node of [leaders,board,split,averages])node.replaceChildren();
      const pair=series.subjects.slice(0,2);
      for(const s of pair) {
        const card=document.createElement('article');
        card.className='bench-side bench-'+s.label.toLowerCase();
        const summary=s.median===null?'Aucune victoire':'Médiane '+fmt.format(s.median)+' s · De '+fmt.format(s.best)+' à '+fmt.format(s.worst)+' s';
        card.innerHTML=`<span class="eyebrow">N° ${s.rank} · ${s.label} · ${U.escapeHtml(s.child.name)}</span>
          <strong>${fmt.format(s.rate)} % de victoires</strong><meter min="0" max="100" value="${s.rate}" aria-label="Victoires du sujet ${s.label}"></meter>
          <span>${summary}</span><span>${U.escapeHtml(LF.inheritance.summary(s.child))}</span>`;
        leaders.append(card);
      }
      for(const s of series.ranking) {
        const row=tableRow(board,s.rank+' · '+s.label+(s.label.length===1?' · '+s.child.name:''),[
          s.wins+' / '+series.seeds.length,s.median??'—',fmt.format(s.life)+' %',s.averages.dps
        ]);
        if(s===pair[0]||s===pair[1])row.className='bench-rank-'+s.label.toLowerCase();
      }
      for(const [index,key] of series.seeds.entries()) {
        const play=document.createElement('button');
        play.className='ghost-button bench-replay';
        play.textContent=key;
        play.setAttribute('aria-label','Revoir le duel sur la graine '+key);
        play.onclick=()=>{seed.value=key;run(false);pause.focus({preventScroll:true});};
        tableRow(split,play,pair.map(s=>{
          const r=s.results[index];
          return (won(r)?'Victoire':r.outcome)+' · '+fmt.format(r.time)+' s';
        }));
      }
      for(const [key,label] of [['losses','Défaites'],['expired','Temps écoulé']])
        tableRow(averages,label+' (%)',pair.map(s=>round(100*s[key]/series.seeds.length)));
      for(const [key,label] of metrics)tableRow(averages,label,pair.map(s=>s.averages[key]));
      showReport();
    }
    function calculate() {
      const before=series.completed;
      const deadline=performance.now()+7;
      do {
        series.advance();
        if(series.ranking)return finishSeries();
      } while(performance.now()<deadline);
      if(before!==series.completed) {
        q('progress').value=series.completed;
        status.textContent='Série en cours · '+series.completed+' / '+series.total+' combats';
      }
      frame=requestAnimationFrame(calculate);
    }
    seriesButton.onclick=()=>{
      const rules=validated();
      if(!rules)return;
      seed.value=rules.seed;
      series=new Series(sides.map(s=>s.child()),rules,options());
      controls('series');
      q('progress').max=series.total;
      q('progress').value=0;
      status.textContent='Série en cours · 0 / '+series.total+' combats';
      q('.bench-cancel').focus({preventScroll:true});
      status.scrollIntoView({block:'center'});
      frame=requestAnimationFrame(calculate);
    };
    q('.bench-return').onclick=showReport;
    q('.bench-export').onclick=()=>U.download('Legacy-Forge-V'+series.config.wave+'-'+series.config.seed+'.csv',series.csv(),'text/csv;charset=utf-8');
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
    q('.bench-cancel').onclick=q('.bench-change').onclick=q('.bench-edit').onclick=()=>{
      refresh();wave.focus();root.scrollIntoView({block:'start'});
    };
    fast.onclick=()=>run(true);
    pause.onclick=toggle;
    async function share(asSeries){
      try{area.value=encode(asSeries&&series?series.config:config(),sides.map(s=>s.child()),asSeries?options():null);}
      catch {app.toast('Vérifie la graine avant de copier.','error');return;}
      area.select();
      try{await U.copyText(area.value);app.toast(asSeries?'Code de série copié.':'Code de duel copié.');}
      catch {area.select();app.toast('Copie manuellement le code sélectionné.','error');}
    }
    q('.bench-copy').onclick=()=>share(false);
    q('.bench-copy-series').onclick=()=>share(true);
    q('.bench-load').onclick=()=>{
      let imported;
      try{imported=decode(area.value.trim());}
      catch {app.toast('Code LAB1 ou LAB2 incomplet ou invalide.','error');return;}
      const rules=imported.config;
      wave.value=String(rules.wave);style.value=rules.style;seed.value=rules.seed;second.checked=rules.second;
      if(imported.series){count.value=String(imported.series.count);doubles.checked=imported.series.doubles;}
      // Deux entrées temporaires maximum, même après de nombreux imports.
      heroes.splice(originalCount,2,...imported.heroes);
      sides.forEach((s,i)=>{s.roster();s.source.value=String(originalCount+i);s.choose();});
      refresh();app.toast(imported.series?'Série chargée. Lance-la pour la recalculer.':'Duo chargé pour cette session.');
      (imported.series?seriesButton:start).focus();root.scrollIntoView({block:'start'});
    };
    const originalCount=heroes.length;
    style.onchange=count.onchange=doubles.onchange=refresh;
    refresh();
  }

  LF.bench={build,parameters,encode,decode,Trial,Series,open};
})();
