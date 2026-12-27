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
      this.lastHit=null;
      this.shotSequence=0;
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
    damagePlayer(amount,source,shot) {
      const before=this.player.hp;
      super.damagePlayer(amount,source);
      const after=this.player.hp;
      if(after>=before)return;
      this.meter.hurt+=before-after;
      // Le moteur retire aussitôt le projectile. Conserver ses coordonnées,
      // sans retenir l’ennemi vivant ni dépendre du rythme d’affichage.
      const zone=!shot&&source&&!source.id;
      const attacker=zone?this.boss:source;
      const point=shot||source||this.player;
      this.lastHit={
        tick:this.ticks+1,before,after,x:point.x,y:point.y,
        kind:shot?(shot.leech?'Drain':'Projectile'):zone?'Onde de choc':'Contact',
        enemy:attacker?.name||'Ennemi',enemyId:attacker?.id,shotId:shot?.benchId
      };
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
      this.enemyProjectiles.at(-1).benchId=++this.shotSequence;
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
      if(!this.manual&&this.rules.style!=='hold') {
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
        targets:this.targets.size,kills:this.stats.kills,hits:this.stats.hits,
        lastHit:this.lastHit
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

  // Les signatures peuvent contenir des ennemis, ensembles et cartes. On garde
  // le dessin de l’instant, jamais les commandes ni les actions différées.
  function copyEffect(value) {
    if(!value||typeof value!=='object')return value;
    if(Array.isArray(value))return value.map(copyEffect);
    if(value instanceof Set)return new Set([...value].map(copyEffect));
    if(value instanceof Map)return new Map([...value].map(copyEffect));
    const copy={};
    for(const key of Object.keys(value))copy[key]=copyEffect(value[key]);
    return copy;
  }
  function visualFrame(g) {
    const weather=g.weather&&{...g.weather,relics:g.weather.relics.map(({hits,...r})=>r)};
    return {
      tick:g.ticks,time:g.time,hurt:g.meter.hurt,realmIndex:g.realmIndex,wave:g.wave,waveActive:g.waveActive,ended:g.ended,
      reducedMotion:g.reducedMotion,weather,decorSeed:g.decorSeed,boss:!!g.boss,
      player:{...g.player,cooldowns:{...g.player.cooldowns}},fusionAura:g.fusionAura,
      metamorph:{...g.metamorph},frostPetals:g.frostPetals,timeSlowTimer:g.timeSlowTimer,
      signature:copyEffect(g.signature),pureCast:copyEffect(g.pureCast),
      enemies:g.enemies.map(e=>({...e,statuses:copyEffect(e.statuses)})),
      enemyProjectiles:g.enemyProjectiles.map(({source,...p})=>p),
      projectiles:g.projectiles.map(({x,y,color,radius})=>({x,y,color,radius})),
      effects:g.effects.map(e=>({...e})),particles:g.particles.map(p=>({...p})),
      damageTexts:g.damageTexts.map(t=>({...t})),pickups:g.pickups.map(p=>({...p}))
    };
  }
  class Replay {
    constructor(child,config,result) {
      const hit=result.lastHit;
      if(!hit||!Number.isInteger(hit.tick)||hit.tick<1||hit.tick>MAX_TICKS)
        throw Error('Aucun impact à revoir.');
      this.expected=result;
      this.hit=hit;
      this.start=Math.max(0,hit.tick-180);
      this.end=hit.tick;
      this.game=new Trial(child,config);
      this.game.reducedMotion=!!LF.art?.reduced();
      this.frames=[];
      this.ready=false;
    }
    advance() {
      if(this.ready)return;
      const g=this.game;
      if(g.ticks>=this.start&&g.ticks<=this.end)this.frames.push(visualFrame(g));
      if(!g.ended){g.advance();return;}
      // Une graine incompatible ne doit jamais montrer une fausse relecture.
      if(JSON.stringify(g.result())!==JSON.stringify(this.expected))
        throw Error('Ce combat ne reproduit plus le relevé initial.');
      this.ready=true;
    }
    at(tick) {
      if(!this.ready||!Number.isInteger(tick)||tick<this.start||tick>this.end)
        throw Error('Image de relecture indisponible.');
      return this.frames[tick-this.start];
    }
    draw(tick,canvas,guides=true) {
      const frame=this.at(tick),ctx=canvas.getContext('2d');
      const view=Object.assign(Object.create(LF.ArenaGame.prototype),frame,{
        width:WIDTH,height:HEIGHT,ctx,child:this.game.child,quality:'low',flash:{alpha:0},
        // La météo mémorise son dessin au premier rendu. Le partager entre les
        // images sans écrire un canvas dans l’état qui sert à vérifier l’exercice.
        weather:frame.weather&&{...frame.weather,sprite:this.weatherSprite},
        callbacks:{drawRandom:U.seeded(this.game.rules.seed+'/'+tick)}
      });
      ctx.setTransform(canvas.width/WIDTH,0,0,canvas.height/HEIGHT,0,0);
      view.draw();
      this.weatherSprite=view.weather?.sprite;
      if(!guides)return;
      const h=this.hit,end=tick===this.end;
      const source=frame.enemies.find(e=>e.id===h.enemyId&&!e.dead);
      const shot=h.shotId&&frame.enemyProjectiles.find(p=>p.benchId===h.shotId);
      const ring=({x,y},radius,color,dashed=false)=>{
        ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
        ctx.setLineDash(dashed?[12,8]:[]);
        ctx.strokeStyle='#100c1e';ctx.lineWidth=9;ctx.stroke();
        ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
      };
      ctx.save();
      // Trajectoire observée du tir, y compris les drains à tête chercheuse.
      if((shot||end&&h.shotId)&&!frame.reducedMotion){
        ctx.beginPath();
        for(let i=Math.max(this.start,tick-18);i<=tick;i+=2){
          const point=this.at(i).enemyProjectiles.find(p=>p.benchId===h.shotId);
          if(point)ctx.lineTo(point.x,point.y);
        }
        ctx.lineTo((shot||h).x,(shot||h).y);
        ctx.strokeStyle='#fff093';ctx.lineWidth=4;ctx.stroke();
      }
      if(source)ring(source,source.radius+12,'#ffc075',true);
      if(shot)ring(shot,shot.radius+13,'#fff093');
      if(end&&h.kind==='Onde de choc')ring(h,150,'#ffb4a1',true);
      ring(frame.player,frame.player.radius+14,end?'#ff8b89':'#75ffe7');
      if(end&&h.shotId)ring(h,14,'#fff093');
      ctx.restore();
    }
  }
  // Une image ne contient ni les générateurs ni les actions différées. Rejouer
  // les mêmes pas jusqu’au point choisi avant de rendre la marche et l’esquive.
  class Dodge extends Trial {
    constructor(clip,start=clip.start,canvas) {
      if(!clip.ready||!Number.isInteger(start)||start<clip.start||start>=clip.end)
        throw Error('Départ d’exercice indisponible.');
      super(clip.game.child,clip.game.rules,canvas);
      this.reducedMotion=clip.game.reducedMotion;
      this.clip=clip;
      this.start=start;
      this.manual=false;
    }
    prepare() {
      if(this.manual)return;
      if(this.ticks<this.start&&!this.ended){super.advance();return;}
      if(this.ended||JSON.stringify(visualFrame(this))!==JSON.stringify(this.clip.at(this.start)))
        throw Error('Impossible de retrouver la situation initiale.');
      this.clearInputState();
      this.manual=true;
    }
    get done() { return this.ended||this.ticks===this.clip.end; }
    advance() {
      if(this.manual&&!this.done)super.advance();
    }
    compare() {
      if(!this.manual||!this.done)throw Error('Exercice incomplet.');
      const start=this.clip.at(this.start),end=this.clip.at(this.clip.end);
      return {
        pilot:end.player.hp,hp:this.player.hp,delta:this.player.hp-end.player.hp,
        pilotHurt:end.hurt-start.hurt,hurt:this.meter.hurt-start.hurt,
        hit:this.lastHit?.tick>this.start?this.lastHit:null
      };
    }
    draw(guides=true) {
      super.draw();
      const c=this.ctx,ghost=this.clip.at(this.ticks).player;
      c.save();
      // L’anneau en pointillés garde la position du pilote au même pas.
      for(const player of guides?[ghost,this.player]:[this.player]){
        const pilot=player===ghost;
        c.setLineDash(pilot?[12,8]:[]);
        c.beginPath();c.arc(player.x,player.y,player.radius+(pilot?26:13),0,Math.PI*2);
        c.lineWidth=9;c.strokeStyle='#100c1e';c.stroke();
        c.lineWidth=4;c.strokeStyle=pilot?'#ffcd8b':'#75ffe7';c.stroke();
      }
      c.restore();
    }
  }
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
      const lines=[['Édition','Vague','Graine','Pilote','Second geste','Rang','Sujet','Héritier','Génération','Équipement','Victoires','Essais','Médiane gagnée (s)',...fields.map(([,label])=>label),
        'Dernier coup (pas de 1/60 s)','Attaque','Adversaire','PV avant','PV après']];
      for(const s of this.ranking)s.results.forEach((r,i)=>{
        const hit=r.lastHit;
        lines.push([LF.VERSION,this.config.wave,this.seeds[i],this.config.style,this.config.second&&this.config.style!=='basic'?'oui':'non',
          s.rank,s.label,s.child.name,s.child.generation,s.child.gear||'seal',s.wins,this.seeds.length,s.median??'',...fields.map(([key])=>r[key]),
          hit?.tick??'',hit?.kind??'',hit?.enemy??'',hit?round(hit.before):'',hit?round(hit.after):'']);
      });
      // Même une fiche importée doit être lue comme texte par le tableur.
      const cell=v=>typeof v==='number'?String(v).replace('.',','):
        '"'+String(v).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
      return '\uFEFF'+lines.map(line=>line.map(cell).join(';')).join('\r\n')+'\r\n';
    }
  }

  const seconds=tick=>(tick*DT).toFixed(2).replace('.',',')+' s';

  function exercise(card,clip,canvas,start,rate,guides,back) {
    const reader=card.querySelector('.bench-readout');
    const panel=document.createElement('section');
    panel.className='bench-practice';
    const el=s=>panel.querySelector(s);
    panel.innerHTML=`
      <div class="bench-coordinates"><strong>À toi d’esquiver</strong><span></span></div>
      <div class="bench-duo"><div>Pilote <b></b></div><div>Toi <b></b></div></div>
      <div class="bench-lesson" role="status">Reconstitution de la vague…</div>
      <div class="bench-pad" hidden>
        <div class="touch-stick" aria-hidden="true"><div></div></div>
        <button class="secondary-button bench-dash" data-action="dash" aria-label="Esquiver" aria-keyshortcuts="Space">Esquiver</button>
        <button class="ghost-button bench-wait">Démarrer</button>
      </div>
      <div class="bench-help">Stick ou flèches · Espace pour esquiver · Attaques automatiques</div>
      <div class="bench-actions">
        <button class="ghost-button bench-rewind">Retour au ralenti</button>
        <button class="secondary-button bench-again" disabled>Réessayer</button>
      </div>`;
    reader.replaceWith(panel);
    const pad=el('.bench-pad'),dash=el('.bench-dash'),wait=el('.bench-wait');
    const message=el('.bench-lesson'),help=el('.bench-help'),again=el('.bench-again');
    const [pilot,you]=panel.querySelectorAll('b'),clock=el('.bench-coordinates span');
    const pv=n=>fmt.format(n)+' PV';
    const details=(hp,hurt)=>pv(hp)+(hurt>0?' · −'+fmt.format(hurt):'');
    const speed=Number(rate.value);
    const hint=help.textContent;
    let game,frame=0,last=0,credit=0;
    function draw(){
      game.draw(guides);
      const target=clip.at(game.ticks),initial=clip.at(start);
      pilot.textContent=details(target.player.hp,target.hurt-initial.hurt);
      you.textContent=details(game.player.hp,game.meter.hurt-initial.hurt);
      clock.textContent=rate.selectedOptions[0].textContent+' · −'+seconds(clip.end-game.ticks);
      const cd=Math.max(game.player.dashTimer,game.player.dashCooldown);
      dash.textContent=cd>0?'↯ '+fmt.format(Math.ceil(cd*10)/10)+' s':'Esquiver';
    }
    function finish(){
      game.stop();
      pad.hidden=true;
      const result=game.compare();
      pilot.textContent=details(result.pilot,result.pilotHurt);
      you.textContent=details(result.hp,result.hurt);
      clock.textContent=seconds(game.ticks);
      const n=round(result.delta);
      el('strong').textContent=n===0?'Même réserve de PV':pv(Math.abs(n))+(n>0?' de plus':' de moins');
      const hit=result.hit,h=clip.hit;
      message.textContent=hit?'Toi · '+hit.enemy+' · '+hit.kind+' à '+seconds(hit.tick)+' (−'+pv(hit.before-hit.after)+')':'Aucune blessure sur cet essai.';
      help.textContent='Pilote · '+h.enemy+' · '+h.kind+' à '+seconds(h.tick)+' (−'+pv(h.before-h.after)+')';
      if(game.ended)message.textContent=game.outcome+' · '+message.textContent;
      again.focus({preventScroll:true});
    }
    function loop(now){
      if(!panel.isConnected||game.paused||game.done)return;
      credit+=Math.min(.1,(now-(last||now))/1000)*60*speed;
      last=now;
      while(credit>=1&&!game.done){game.advance();credit--;}
      draw();
      if(game.done)finish();
      else frame=requestAnimationFrame(loop);
    }
    function pause(){
      if(!game.manual||game.done||game.paused)return;
      cancelAnimationFrame(frame);
      game.setPaused(true);
      wait.textContent='Reprendre';
      message.textContent='Pause · Reprends quand tu veux.';
    }
    function play(){
      if(!game.manual||game.done||!game.paused)return;
      game.setPaused(false);
      last=0;
      wait.textContent='Pause';
      message.textContent=guides?'◯ Toi · ◌ Pilote · PV restants et dégâts reçus':'PV restants et dégâts reçus';
      frame=requestAnimationFrame(loop);
    }
    function prepare(){
      if(!panel.isConnected)return;
      const deadline=performance.now()+7;
      try{
        do {game.prepare();}while(!game.manual&&performance.now()<deadline);
      }catch{
        message.textContent='Situation indisponible. Le relevé initial reste intact.';
        return;
      }
      if(!game.manual){frame=requestAnimationFrame(prepare);return;}
      game.setPaused(true);
      game.hud.mobile=pad;
      game.setupTouchControls();
      game.bind(window,'blur',pause);
      game.bind(card,'keyup',event=>game.keys.delete(event.code));
      pad.hidden=false;
      again.disabled=false;
      wait.textContent='Démarrer';
      message.textContent='Bouge ou esquive pour commencer.';
      draw();
      dash.focus({preventScroll:true});
    }
    function cancel(){
      cancelAnimationFrame(frame);
      game?.stop();
    }
    function restart(){
      cancel();
      credit=0;
      game=new Dodge(clip,start,canvas);
      el('strong').textContent='À toi d’esquiver';
      clock.textContent=pilot.textContent=you.textContent='';
      pad.hidden=true;
      again.disabled=true;
      help.textContent=hint;
      message.textContent='Reconstitution de la vague…';
      el('.bench-rewind').focus({preventScroll:true});
      card.scrollTop=0;
      frame=requestAnimationFrame(prepare);
    }
    function exit(){
      cancel();
      panel.replaceWith(reader);
      back();
    }
    function keydown(event){
      if(!game.manual||game.done||event.altKey||event.metaKey||event.ctrlKey)return;
      const space=event.code==='Space';
      if(space&&event.target!==dash)return;
      if(!space&&!/^(Arrow(Up|Down|Left|Right)|Key[AWQZSD])$/.test(event.code))return;
      event.preventDefault();
      if(event.repeat)return;
      dash.focus({preventScroll:true});
      play();
      if(space)game.dash();
      else game.keys.add(event.code);
    }
    pad.addEventListener('pointerdown',event=>{
      if(event.target.closest('.touch-stick,.bench-dash')){play();dash.focus({preventScroll:true});}
    },true);
    dash.onclick=event=>{if(!event.detail){play();game.dash();}};
    wait.onclick=()=>{if(game.paused){play();dash.focus({preventScroll:true});}else pause();};
    el('.bench-rewind').onclick=exit;
    again.onclick=restart;
    restart();
    return {pause,exit,keydown,cancel};
  }

  function review(app,child,letter,rules,result,release) {
    const clip=new Replay(child,rules,result),hit=clip.hit;
    const card=document.createElement('section');
    card.className='modal-card bench-review';
    const el=s=>card.querySelector(s);
    card.innerHTML=`
      <header><div><div class="eyebrow">DERNIER COUP · VAGUE ${rules.wave} · ${U.escapeHtml(rules.seed)}</div>
        <h3>${U.escapeHtml(letter)} · ${U.escapeHtml(child.name)}</h3></div>
        <button class="ghost-button bench-close" autofocus>Fermer</button></header>
      <div class="bench-inspector">
        <div class="bench-film">
          <canvas width="960" height="540" aria-hidden="true"></canvas>
          <div class="bench-loading">Reconstitution du combat…</div>
        </div>
        <div class="bench-readout">
          <div class="bench-blow">${U.escapeHtml(hit.enemy)} · ${hit.kind} à ${seconds(hit.tick)}</div>
          <div class="bench-loss">${fmt.format(hit.before)} → ${fmt.format(hit.after)} PV · −${fmt.format(hit.before-hit.after)} PV</div>
          <div class="bench-verdict" role="status">${result.outcome} · ${fmt.format(result.time)} s</div>
          <div class="bench-coordinates"><strong></strong><span></span></div>
          <input type="range" class="bench-seek" aria-label="Position dans le ralenti" min="${clip.start}" max="${clip.end}" step="1" value="${clip.start}" disabled>
          <div class="bench-transport">
            <button class="ghost-button bench-prev" aria-label="Image précédente" disabled>−1</button>
            <button class="primary-button bench-play" disabled>Lire</button>
            <button class="ghost-button bench-next" aria-label="Image suivante" disabled>+1</button>
            <select class="bench-rate" aria-label="Vitesse du ralenti" disabled>
              <option value="0.125">× ⅛</option><option value="0.25" selected>× ¼</option>
              <option value="0.5">× ½</option><option value="1">× 1</option>
            </select>
          </div>
          <div class="bench-key">
            <label><input type="checkbox" class="bench-guides" checked> Repères</label>
            <span>◯ Héros</span><span>◌ Adversaire</span>${hit.shotId?'<span>◎ Tir reçu</span>':''}
          </div>
          <button class="secondary-button bench-take" disabled>Tenter l’esquive</button>
        </div>
      </div>`;
    const canvas=el('canvas'),seek=el('.bench-seek'),play=el('.bench-play'),rate=el('.bench-rate');
    const prev=el('.bench-prev'),next=el('.bench-next'),verdict=el('.bench-verdict');
    const loading=el('.bench-loading');
    const guides=el('.bench-guides'),take=el('.bench-take');
    let frame=0,tick=clip.start,playing=false,previous=0,budget=0,training=null;
    function stop() {
      cancelAnimationFrame(frame);
      playing=false;
      previous=budget=frame=0;
      play.textContent=tick===clip.end?'Revoir':'Lire';
      take.textContent='Tenter l’esquive · '+(tick===clip.end?'depuis le début':'depuis '+seconds(tick));
    }
    function close() {
      training?.cancel();
      stop();
      release();
      app.closeModal();
    }
    function paint(target) {
      tick=U.clamp(target,clip.start,clip.end);
      clip.draw(tick,canvas,guides.checked);
      const current=clip.at(tick);
      const left=tick===clip.end?'Impact':'−'+seconds(clip.end-tick);
      const pv=fmt.format(tick===clip.end?hit.after:current.player.hp)+' PV';
      el('.bench-coordinates strong').textContent=left+' · '+pv;
      el('.bench-coordinates span').textContent=seconds(tick)+' · '+tick+'/'+clip.end;
      seek.value=String(tick);
      seek.setAttribute('aria-valuetext',seconds(tick)+' · '+pv+' · '+left);
      prev.disabled=tick===clip.start;
      next.disabled=tick===clip.end;
      take.textContent='Tenter l’esquive · '+(tick===clip.end||playing?'depuis le début':'depuis '+seconds(tick));
      if(tick===clip.end)stop();
      else if(!playing)play.textContent='Lire';
    }
    function loop(now) {
      if(!card.isConnected||!playing)return;
      budget+=Math.min(.1,(now-(previous||now))/1000)*60*Number(rate.value);
      previous=now;
      const steps=Math.floor(budget);
      budget-=steps;
      if(steps)paint(tick+steps);
      if(playing)frame=requestAnimationFrame(loop);
    }
    function toggleClip() {
      if(playing)return stop();
      if(tick===clip.end)paint(clip.start);
      playing=true;
      take.textContent='Tenter l’esquive · depuis le début';
      play.textContent='Pause';
      frame=requestAnimationFrame(loop);
    }
    function move(target) {
      const active=document.activeElement;
      stop();
      paint(target);
      if(active?.disabled)seek.focus({preventScroll:true});
    }
    function prepare() {
      if(!card.isConnected)return;
      const deadline=performance.now()+7;
      try {
        do {clip.advance();} while(!clip.ready&&performance.now()<deadline);
      } catch {
        loading.textContent='Impossible de reproduire ce combat.';
        verdict.textContent='Le relevé initial reste intact.';
        return;
      }
      if(!clip.ready){
        frame=requestAnimationFrame(prepare);
        return;
      }
      loading.remove();
      seek.disabled=play.disabled=rate.disabled=take.disabled=false;
      verdict.textContent+=' · Relevé vérifié';
      paint(clip.start);
      if(!document.hidden&&!clip.game.reducedMotion)toggleClip();
    }
    seek.oninput=()=>move(Number(seek.value));
    seek.onpointerdown=()=>stop();
    guides.onchange=()=>{if(clip.ready)paint(tick);};
    prev.onclick=()=>move(tick-1);
    next.onclick=()=>move(tick+1);
    play.onclick=toggleClip;
    take.onclick=()=>{
      const start=playing||tick===clip.end?clip.start:tick;
      stop();
      training=exercise(card,clip,canvas,start,rate,guides.checked,()=>{
        training=null;
        paint(tick);
        take.focus({preventScroll:true});
      });
    };
    el('.bench-close').onclick=close;
    card.onkeydown=event=>{
      if(training)return training.keydown(event);
      if(!clip.ready||event.target===rate||event.altKey||event.metaKey||event.ctrlKey)return;
      const jump=event.shiftKey?30:1;
      const targets={Home:clip.start,End:clip.end,ArrowLeft:tick-jump,ArrowRight:tick+jump};
      if(Object.hasOwn(targets,event.key)){
        event.preventDefault();
        move(targets[event.key]);
      }else if(event.code==='Space'&&event.target===seek){
        event.preventDefault();
        if(!event.repeat)toggleClip();
      }
    };
    app.showModal(card,{onEscape:()=>training?training.exit():close()});
    frame=requestAnimationFrame(prepare);
    return ()=>{if(playing)stop();training?.pause();};
  }

  function open(app,selected=null,comparison=null,onBack=null) {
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
        <div class="bench-highlights"></div>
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
        <details class="bench-double-review" hidden><summary>Revoir les coups reçus par les doubles</summary>
          <label>Double du classement<select class="bench-double-choice"></select></label>
          <div class="bench-double-list"></div>
        </details>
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
        <p>Dans le bilan ou le détail par graine, sélectionne le dernier coup d’un sujet. La relecture vérifie son combat avant de ralentir les trois dernières secondes précédant sa blessure. Utilise les flèches pour changer d’image, Maj + flèche pour avancer ou reculer de 0,5 s, Début et Fin pour les bornes, Espace sur le curseur pour lire ou suspendre et Échap pour fermer.</p>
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
      if(comparison?.[i]) {
        const index=heroes.findIndex(h=>h.id===comparison[i].id&&save.dynasty.includes(h));
        if(index!==-1)source.value=String(index);
      } else if((selected||active)&&!i)source.value='0';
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
    let pauseReview=null;
    function impactButton(child,letter,rules,result) {
      const button=document.createElement('button');
      button.className='secondary-button bench-impact';
      const hit=result.lastHit;
      if(hit){
        button.textContent=letter+' · Dernier coup à '+seconds(hit.tick);
        button.setAttribute('aria-label','Revoir le dernier coup du sujet '+letter+' à '+seconds(hit.tick)+' · '+rules.seed);
        button.onclick=()=>{pauseReview=review(app,child,letter,rules,result,()=>{pauseReview=null;});};
      } else {
        button.textContent=letter+' · Indemne';
        button.disabled=true;
      }
      return button;
    }
    function finish() {
      cancel();controls('finished');paint();
      const pair=trials.map(g=>g.result());
      q('.bench-highlights').replaceChildren(...pair.map((r,i)=>impactButton(trials[i].child,i?'B':'A',trials[i].rules,r)));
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
        const row=tableRow(split,play,pair.map(s=>{
          const r=s.results[index];
          return (won(r)?'Victoire':r.outcome)+' · '+fmt.format(r.time)+' s';
        }));
        pair.forEach((s,i)=>row.cells[i+1].append(impactButton(s.child,s.label,{...series.config,seed:key},s.results[index])));
      }
      const extra=q('.bench-double-review'),choice=q('.bench-double-choice'),list=q('.bench-double-list');
      extra.open=false;
      extra.hidden=!series.options.doubles;
      choice.length=0;
      list.replaceChildren();
      const doubles=series.ranking.filter(s=>!pair.includes(s));
      doubles.forEach((s,i)=>choice.add(new Option('N° '+s.rank+' · '+s.label+' · '+s.child.name,i)));
      choice.onchange=()=>{
        const s=doubles[Number(choice.value)];
        list.replaceChildren(...s.results.map((r,i)=>{
          const seed=series.seeds[i];
          const button=impactButton(s.child,s.label,{...series.config,seed},r);
          button.textContent=seed+' · '+(r.lastHit?seconds(r.lastHit.tick):'Indemne');
          return button;
        }));
      };
      if(doubles.length)choice.onchange();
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
    function visibility() {
      if(!document.hidden)return;
      if(mode==='running')toggle();
      pauseReview?.();
    }
    document.addEventListener('visibilitychange',visibility);
    app.onCleanup(()=>{cancel();document.removeEventListener('visibilitychange',visibility);});
    if(onBack)q('.bench-back').textContent='Retour à la comparaison';
    q('.bench-back').onclick=onBack||(()=>selected?app.showReveal():app.showFusion());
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

  LF.bench={build,parameters,encode,decode,Trial,Series,Replay,Dodge,open};
})();
