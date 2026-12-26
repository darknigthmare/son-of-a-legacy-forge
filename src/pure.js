(function () {
  'use strict';
  const LF = window.LF;
  const skills = Object.create(null);
  const windowTime = 3, cost = 5, readyAt = .25;
  const hint = 'Relance la fusion sous 3 s, avant la fin de la recharge. Coût supplémentaire de 5 s de recharge.';
  const tau = Math.PI * 2;
  const point = ({x,y}) => ({x,y});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
  const step = (a,t,r) => ({x:a.x+Math.cos(t)*r,y:a.y+Math.sin(t)*r});
  const inside = (g,p) => ({
    x: LF.utils.clamp(p.x,30,g.width-30), y: LF.utils.clamp(p.y,45,g.height-30)
  });

  // Le pouvoir vient des éléments transmis. Le nom, la mutation et la génération
  // peuvent varier, y compris pour un enfant importé d'une ancienne sauvegarde.
  function forChild(child) {
    const a=child?.abilities?.parentA?.element, b=child?.abilities?.parentB?.element;
    return a===b ? skills[a] || null : null;
  }
  function define(element,name,desc,start,duration=0,update,draw) {
    skills[element]={element,name,desc,start,duration,update,draw};
  }
  function arm(g,damage) {
    const skill=forChild(g.child);
    if(!skill)return;
    const preparing=g.waveTransition>0;
    g.pureCast={
      skill, damage, color:LF.ELEMENTS[skill.element].color, origin:point(g.player),
      available:Math.min(windowTime,g.player.cooldowns.fusion), age:0, spent:false,
      wave:g.wave+Number(preparing), realm:g.realmIndex, secret:g.secret,
      active:g.waveActive, preparing
    };
  }
  function valid(g,s) {
    if(!s||g.ended||s.realm!==g.realmIndex||s.secret!==g.secret)return false;
    if(s.active&&!g.waveActive)return false;
    return s.wave===g.wave || (s.preparing&&g.waveTransition>0&&s.wave===g.wave+1);
  }
  function canRecast(g) {
    const s=g.pureCast;
    return !g.paused&&valid(g,s)&&!s.spent&&s.age+1e-8>=readyAt&&
      s.age+1e-8<s.available&&g.player.cooldowns.fusion>1e-8;
  }
  function recast(g,auto) {
    if(!canRecast(g))return false;
    const s=g.pureCast;
    s.spent=true;
    s.age=0;
    s.at=point(g.player);
    s.aim=inside(g,g.aimPosition(auto));
    s.bearing=angle(s.at,s.aim);
    g.player.cooldowns.fusion+=cost;
    g.player.strikeTime=g.player.strikeLength=.35;
    s.skill.start(g,s);
    (g.audio||LF.audio).play('ability');
    return true;
  }
  function update(g,dt) {
    const s=g.pureCast;
    if(!s||g.paused)return;
    if(!valid(g,s)){ g.pureCast=null; return; }
    if(g.waveActive)s.active=true;
    s.age+=dt;
    if(!s.spent){
      if(s.age+1e-8>=s.available||g.player.cooldowns.fusion<=1e-8)g.pureCast=null;
      return;
    }
    // Les actions différées restent liées à cette vague, même dans un duel
    // secret (même numéro de vague) ou une épreuve du miroir.
    if(s.age-dt<s.skill.duration)s.skill.update?.(g,s,dt);
    if(s.age>=Math.max(s.skill.duration,1.15))g.pureCast=null;
  }

  function nearby(g,p,r,n,filter) {
    return g.enemies.filter(e=>!e.dead&&distance(e,p)<=r&&(!filter||filter(e)))
      .sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,n);
  }
  function hit(g,s,e,factor) {
    g.damageEnemy(e,s.damage*factor,s.skill.element,'pure',false,true);
  }
  function takeShots(g,p,r,max) {
    const taken=[];
    for(let i=g.enemyProjectiles.length-1;i>=0&&taken.length<max;i--){
      const q=g.enemyProjectiles[i];
      if(distance(p,q)>r)continue;
      taken.push(q);
      g.enemyProjectiles.splice(i,1);
    }
    return taken;
  }
  function shoot(g,s,p,t,factor,opts={}) {
    g.spawnPlayerProjectile({...point(p),angle:t,element:s.skill.element,color:s.color,
      damage:s.damage*factor,speed:g.player.projectileSpeed,life:1.55,radius:7,...opts});
    g.stats.shots++;
  }
  function link(g,s,p,q) {
    g.addEffect(g.reducedMotion?'line':'bolt',p.x,p.y,q.x,q.y,s.color,.26);
  }
  function ring(g,s,p,r) {
    g.addEffect('ring',p.x,p.y,8,r,s.color,.44);
  }
  function trace(ctx,p,r,color,part=1) {
    ctx.beginPath();
    ctx.strokeStyle=color;
    ctx.arc(p.x,p.y,r,-tau/4,tau*(part-.25));
    ctx.stroke();
  }
  function draw(g,ctx) {
    const s=g.pureCast;
    if(!valid(g,s))return;
    ctx.save();
    ctx.lineWidth=3;
    ctx.lineCap='round';
    if(!s.spent&&canRecast(g)){
      const radius=g.player.radius+31;
      trace(ctx,g.player,radius,'#23122c');
      trace(ctx,g.player,radius,'#ffde8c',1-s.age/s.available);
      if(s.skill.element==='shadow')trace(ctx,s.origin,23,s.color);
      if(s.skill.element==='time')trace(ctx,g.player,radius+6,s.color);
    }
    if(s.spent&&s.age<s.skill.duration)s.skill.draw?.(g,s,ctx);
    ctx.restore();
  }

  // Le compte à rebours visuel de chaque image ne doit jamais
  // déclencher autant d'annonces dans un lecteur d'écran.
  function setupHud(g) {
    const layer=g.hudRoot.querySelector('.hud-layer');
    if(!layer||!forChild(g.child))return;
    const tag=document.createElement('div');
    tag.hidden=true;
    tag.className='pure-call';
    tag.innerHTML='<span role="status"></span><b aria-hidden="true"></b><i aria-hidden="true"></i>';
    layer.append(tag);
    g.pureHud={tag,text:tag.children[0],counter:tag.children[1],bar:tag.children[2],
      button:g.touchButtons?.fusion,chip:g.abilityChips?.fusion,mode:'off'};
  }
  function updateHud(g) {
    const hud=g.pureHud;
    if(!hud)return;
    const s=g.pureCast;
    const mode=canRecast(g)?'ready':valid(g,s)&&s.spent&&s.age<1.15?'used':'off';
    if(hud.mode!==mode){
      hud.mode=mode;
      const ready=mode==='ready';
      hud.tag.hidden=mode==='off';
      hud.counter.hidden=hud.bar.hidden=!ready;
      hud.chip?.classList.toggle('pure-ready',ready);
      hud.button?.classList.toggle('pure-ready',ready);
      hud.button?.setAttribute('aria-label',ready?'Fusion · '+s.skill.name+' · recharge +5 secondes':'Fusion');
      const touch=window.matchMedia?.('(pointer:coarse),(hover:none)').matches;
      hud.text.textContent=ready?(touch?'F':'R')+' · '+s.skill.name+' · recharge +5 s':
        mode==='used'?s.skill.name+' · activé':'';
    }
    if(mode==='ready'){
      const left=Math.max(0,s.available-s.age);
      const label=(Math.ceil(10*left)/10).toFixed(1).replace('.',',')+' s';
      if(hud.counter.textContent!==label)hud.counter.textContent=label;
      hud.bar.style.transform='scaleX('+left/(s.available-readyAt)+')';
    }
  }

  define('fire','Fournaise blanche','Rallume jusqu’à cinq brûlures près du point visé. Chaque foyer éclate en zone.',(g,s)=>{
    const fires=nearby(g,s.aim,380,5,e=>e.statuses.burn).map(point);
    if(!fires.length)fires.push(s.aim);
    for(const p of fires){
      ring(g,s,p,106);
      g.damageArea(p.x,p.y,106,s.damage*1.6,'fire');
    }
  });

  define('shadow','Fil de nuit','Reviens au point de départ de la fusion et tranche les ennemis traversés.',(g,s)=>{
    const p=g.player;
    link(g,s,s.at,s.origin);
    g.damageLine(p.x,p.y,s.origin.x,s.origin.y,45,s.damage*1.75,'shadow');
    Object.assign(p,s.origin);
    p.dashTimer=0;
    p.invuln=Math.max(.46,p.invuln);
    ring(g,s,p,63);
  });

  define('earth','Citadelle','Dresse un rempart fixe pendant 3 s. Il absorbe huit tirs et repousse les intrus.',(g,s)=>{
    s.blocks=8;
    s.stopped=new Set();
    ring(g,s,s.at,147);
  },3,(g,s)=>{
    for(const shot of takeShots(g,s.at,147,s.blocks)){
      ring(g,s,shot,34);
      s.blocks--;
    }
    for(const e of nearby(g,s.at,147,10,e=>!s.stopped.has(e))){
      s.stopped.add(e);
      hit(g,s,e,.95);
      if(e.behavior!=='boss')g.knockback(e,s.at.x,s.at.y,460);
    }
  },(g,s,ctx)=>{
    trace(ctx,s.at,147,s.color,1-s.age/3);
    for(let i=0;i<s.blocks;i++)trace(ctx,step(s.at,i*tau/8,131),6,'#ffe0a6');
  });

  define('electric','Circuit fermé','Fais rebondir la foudre sur six ennemis. Le circuit revient frapper la première cible.',(g,s)=>{
    const seen=new Set();
    let from=s.at;
    for(let i=0;i<6;i++){
      const target=i?g.nearestEnemy(from.x,from.y,330,e=>!seen.has(e)):
        g.nearestEnemy(s.aim.x,s.aim.y,470);
      if(!target)break;
      seen.add(target);
      link(g,s,from,target);
      hit(g,s,target,1.18);
      from=target;
    }
    const [first]=seen;
    if(first&&!first.dead){
      link(g,s,first===from?s.at:from,first);
      ring(g,s,first,74);
      hit(g,s,first,seen.size===1?1.12:1.6);
    }
  });

  define('ice','Rosace polaire','Brise le givre sur quatre ennemis ralentis. Chacun projette cinq éclats.',(g,s)=>{
    const frozen=nearby(g,s.aim,485,4,e=>e.statuses.slow);
    for(const e of frozen){
      hit(g,s,e,1.5);
      delete e.statuses.slow;
      ring(g,s,e,71);
    }
    for(const p of frozen.length?frozen:[s.aim]){
      for(let i=0;i<5;i++){
        const t=s.bearing+i*tau/5;
        shoot(g,s,step(p,t,(p.radius||0)+10),t,.68,{life:.65,radius:5});
      }
    }
  });

  define('nature','Jardin de vie','Enracine les ennemis dans un jardin. Reste à l’intérieur pour recevoir trois soins.',(g,s)=>{
    s.count=0;
    g.damageArea(s.aim.x,s.aim.y,176,s.damage*.91,'nature',{root:2.6});
  },2.65,(g,s)=>{
    if(s.count>=3||s.age<.5+.95*s.count)return;
    s.count++;
    ring(g,s,s.aim,176);
    if(distance(g.player,s.aim)<=176)g.healPlayer(7,true);
  },(g,s,ctx)=>{
    trace(ctx,s.aim,176,s.color);
    for(let i=0;i<3-s.count;i++)trace(ctx,step(s.aim,i*tau/3,28),12,'#d7ffc9');
  });

  define('water','Lame de fond','Attire les ennemis vers le point visé. Après 1 s, le ressac expulse les survivants.',(g,s)=>{
    ring(g,s,s.aim,254);
  },1,(g,s,dt)=>{
    for(const e of nearby(g,s.aim,254,12,e=>e.behavior!=='boss')){
      Object.assign(e,inside(g,step(e,angle(e,s.aim),Math.min(distance(e,s.aim),dt*185))));
    }
    if(s.age>=1){
      ring(g,s,s.aim,202);
      g.damageArea(s.aim.x,s.aim.y,202,s.damage*2.35,'water',{knockback:365});
    }
  },(g,s,ctx)=>{
    trace(ctx,s.aim,254,s.color);
    trace(ctx,s.aim,g.reducedMotion?104:254-188*s.age,'#a4eeff');
  });

  define('sound','Contrechant','Renvoie jusqu’à huit tirs proches vers leurs auteurs. Sans tir, libère une onde de choc.',(g,s)=>{
    const shots=takeShots(g,s.at,390,8);
    for(const q of shots){
      const target=q.source&&!q.source.dead?q.source:g.nearestEnemy(q.x,q.y)||s.aim;
      shoot(g,s,q,angle(q,target),.89,{homing:.08});
      link(g,s,s.at,q);
    }
    if(!shots.length){
      ring(g,s,s.at,299);
      g.damageArea(s.at.x,s.at.y,299,s.damage*1.38,'sound',{knockback:266});
    }
  });

  define('spirit','Veilleurs','Deux esprits escortent tes pas et tirent chacun trois traits guidés qui rendent des PV.',(g,s)=>{
    s.count=0;
  },2.35,(g,s)=>{
    if(s.count>=3||s.age<.2+.88*s.count)return;
    const target=g.nearestEnemy(g.player.x,g.player.y);
    if(!target)return;
    s.count++;
    for(const side of [-1,1]){
      const p=watcher(g,side);
      shoot(g,s,p,angle(p,target),.66,{homing:.14,lifeSteal:.12});
    }
  },(g,s,ctx)=>{
    for(const side of [-1,1]){
      const p=watcher(g,side);
      trace(ctx,p,14,s.color);
      trace(ctx,p,7,'#fff');
    }
  });
  function watcher(g,side) {
    return inside(g,{x:g.player.x+side*47,y:g.player.y-27});
  }

  define('time','Seconde volée','Annule les recharges de tes deux pouvoirs parentaux et de ton esquive.',(g,s)=>{
    g.player.cooldowns.a=g.player.cooldowns.b=g.player.dashCooldown=0;
    g.addEffect('clock',s.at.x,s.at.y,156,20,s.color,.7);
  });

  define('beast','Curée','Bondis sur la proie la plus blessée à portée. Une élimination rend ton esquive.',(g,s)=>{
    const targets=nearby(g,s.at,485,Infinity);
    const target=targets.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
    const to=target||s.aim;
    const facing=angle(s.at,to);
    const radius=target?Math.max(0,distance(s.at,to)-target.radius-16):Math.min(160,distance(s.at,to));
    const landing=inside(g,step(s.at,facing,radius));
    Object.assign(g.player,landing);
    g.player.dashTimer=0;
    g.player.invuln=Math.max(g.player.invuln,.45);
    link(g,s,s.at,landing);
    g.addEffect('slash',landing.x,landing.y,facing,136,s.color,.38);
    if(!target)return;
    hit(g,s,target,1.68+2.35*(1-target.hp/target.maxHp));
    if(target.dead)g.player.dashCooldown=0;
  });

  define('bio','Incubateur','Fais éclore jusqu’à quatre poisons. Les parasites cherchent un nouvel hôte.',(g,s)=>{
    const hosts=nearby(g,s.aim,584,4,e=>e.statuses.poison);
    for(const e of hosts){
      delete e.statuses.poison;
      const target=g.nearestEnemy(e.x,e.y,588,t=>t!==e);
      const bearing=target?angle(e,target):s.bearing;
      ring(g,s,e,65);
      for(const side of [-1,1]){
        const t=bearing+side*.22;
        shoot(g,s,step(e,t,e.radius+12),t,.83,{homing:.065,poison:5});
      }
    }
    if(!hosts.length)shoot(g,s,s.at,s.bearing,1.4,{pierce:3,poison:6});
  });

  LF.pure={skills,forChild,hint,canRecast,recast,arm,update,draw,setupHud,updateHud};
})();
