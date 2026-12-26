(function () {
  'use strict';
  const LF=window.LF;
  const WINDOW=8;
  const hint='Lance A et B dans l’ordre de ton choix puis la fusion en 8 s. La forme légendaire agit quatre fois en 5,5 s.';
  const forms = {
    fire:     {name:'Phénix vermeil', desc:'Une braise explose sur la cible la plus proche.'},
    shadow:   {name:'Éclipse ailée', desc:'Une lame traque la cible la plus blessée et te rend une part des dégâts.'},
    earth:    {name:'Colosse de géode', desc:'Une secousse repousse et étourdit les ennemis proches.'},
    electric: {name:'Faucon d’orage', desc:'La foudre traverse trois ennemis de proche en proche.'},
    ice:      {name:'Vouivre de givre', desc:'Le gel ralentit les ennemis alentour et brise deux tirs proches.'},
    nature:   {name:'Cerf des sources', desc:'Des racines immobilisent les ennemis proches et te rendent 2 % des PV maximum.'},
    water:    {name:'Prince des marées', desc:'Trois vagues traversent les ennemis et les repoussent.'},
    sound:    {name:'Séraphine du chœur', desc:'Une onde sonore détruit trois tirs alentour et blesse dans un large rayon.'},
    spirit:   {name:'Passeur des âmes', desc:'Deux esprits guidés transpercent les ennemis en te soignant.'},
    time:     {name:'Oracle solaire', desc:'Le temps freine les projectiles hostiles et rend 0,7 s de recharge aux deux pouvoirs.'},
    beast:    {name:'Griffon solaire', desc:'Les griffes lacèrent les cibles au contact et rendent 0,5 s d’esquive.'},
    bio:      {name:'Scarabée royal', desc:'Cinq dards empoisonnés se déploient en éventail.'}
  };

  function init(game){
    // Unlike the dynasty's permanent Légende title, a transformation belongs
    // to the current fight. Checkpoints never grant free powers on restore.
    game.metamorph={a:-Infinity,b:-Infinity,active:false,pulses:0};
  }
  function mark(game,slot){
    if(game.metamorph && (slot==='a'||slot==='b'))game.metamorph[slot]=game.time;
  }
  function consume(game){
    const m=game.metamorph;
    if(!m)return;
    m.active=game.time-Math.min(m.a,m.b)<=WINDOW && !!forms[game.child.element];
    m.a=m.b=-Infinity;
    m.pulses=0;
    if(m.active){
      game.addEffect('clock',game.player.x,game.player.y,22,128,'#ffde91',.72);
      game.addDamageText({x:game.player.x,y:game.player.y-42,value:forms[game.child.element].name,
        color:'#ffedb5',life:1.35,maxLife:1.35,crit:true});
    }
  }

  function pulse(game) {
    const p=game.player, element=game.child.element, color=LF.ELEMENTS[element].color;
    const power=p.damage*p.damageMult;
    const target=game.nearestEnemy(p.x,p.y);
    const angle=target?Math.atan2(target.y-p.y,target.x-p.x):p.aimAngle||0;
    const ring=(x,y,r)=>game.addEffect('ring',x,y,9,r,color,.38);
    const shoot=(a,scale,extra)=>game.spawnPlayerProjectile({x:p.x,y:p.y,angle:a,speed:p.projectileSpeed,
      damage:power*scale,radius:7,color,element,life:1.55,...extra});
    switch(element){
      case 'fire':
        if(target){
          game.addEffect('bolt',p.x,p.y,target.x,target.y,color,.18);
          ring(target.x,target.y,96);
          game.damageArea(target.x,target.y,96,power*.85,element);
        }
        break;
      case 'shadow': {
        let prey=target;
        for(const e of game.enemies)if(!e.dead&&(!prey||e.hp/e.maxHp<prey.hp/prey.maxHp))prey=e;
        if(prey){
          game.addEffect('slash',prey.x,prey.y,angle,90,color,.24);
          game.healPlayer(Math.min(prey.hp,power)*.1,false);
          game.damageEnemy(prey,power,element,'legend');
        }
        break;
      }
      case 'earth':
        ring(p.x,p.y,148);
        game.damageArea(p.x,p.y,148,power*.72,element,{knockback:145,stun:.25});
        break;
      case 'electric': {
        let e=target,prev=p;
        const seen=new Set();
        while(e&&seen.size<3){
          game.addEffect('bolt',prev.x,prev.y,e.x,e.y,color,.26);
          seen.add(e);
          game.damageEnemy(e,power*.6,element,'legend');
          prev=e;
          e=game.nearestEnemy(e.x,e.y,210,other=>!seen.has(other));
        }
        break;
      }
      case 'ice':
      case 'sound': {
        const ice=element==='ice', radius=ice?180:240;
        let blocks=ice?2:3;
        for(const shot of game.enemyProjectiles){
          if(!shot.dispelled&&Math.hypot(shot.x-p.x,shot.y-p.y)<=radius){
            shot.dispelled=true;
            ring(shot.x,shot.y,22);
            if(!--blocks)break;
          }
        }
        ring(p.x,p.y,radius);
        game.damageArea(p.x,p.y,radius,power*(ice?.48:.35),element,ice?{slow:1.25,slowFactor:.34}:{});
        break;
      }
      case 'nature':
        ring(p.x,p.y,134);
        game.damageArea(p.x,p.y,134,power*.32,element,{root:.72});
        game.healPlayer(p.maxHp*.02);
        break;
      case 'water':
        for(const d of [-.25,0,.25])shoot(angle+d,.43,{pierce:2,knockback:90});
        break;
      case 'spirit':
        for(const d of [-.32,.32])shoot(angle+d,.46,{pierce:1,homing:.08,lifeSteal:.07});
        break;
      case 'time':
        game.addEffect('clock',p.x,p.y,42,110,color,.42);
        game.timeSlowTimer=Math.max(game.timeSlowTimer,.52);
        for(const key of ['a','b'])p.cooldowns[key]=Math.max(0,p.cooldowns[key]-.7);
        break;
      case 'beast':
        game.addEffect('slash',p.x,p.y,angle,170,color,.33);
        game.damageArea(p.x,p.y,118,power,element,{bleed:3});
        p.dashCooldown=Math.max(0,p.dashCooldown-.5);
        break;
      case 'bio':
        for(let i=-2;i<=2;i++)shoot(angle+i*.21,.36,{poison:3.2});
        break;
    }
  }
  function update(game){
    const m=game.metamorph;
    if(!m?.active||game.paused||game.ended)return;
    if(game.fusionAura<=0){m.active=false;return;}
    // Count from simulation time, never from animation frames or wall time.
    if(m.pulses<4 && 5.5-game.fusionAura>=1+1.4*m.pulses){
      m.pulses++;
      pulse(game);
    }
  }
  function hud(game){
    const node=game.hud?.legend,m=game.metamorph;
    if(!node||!m)return;
    const a=game.time-m.a<=WINDOW,b=game.time-m.b<=WINDOW;
    const left=Math.max(0,Math.ceil(WINDOW-game.time+(a&&b?Math.min(m.a,m.b):Math.max(m.a,m.b))));
    const key=game.coarsePointer?'F':'R';
    const first=game.coarsePointer?'A':'1',second=game.coarsePointer?'B':'2';
    const text=m.active?'✦ '+Math.ceil(game.fusionAura)+' s · '+m.pulses+'/4':
      a&&b?'✦ '+key+' · '+left+' s':a||b?'✦ '+(a?second:first)+' → '+key+' · '+left+' s':first+' + '+second+' → '+key+' · 8 s';
    if(node.textContent!==text){
      node.textContent=text;
      node.classList.toggle('primed',m.active||a&&b);
    }
  }
  LF.legend={forms,hint,init,mark,consume,update,hud};
})();
