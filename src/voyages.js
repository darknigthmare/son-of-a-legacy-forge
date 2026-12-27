(function(){
  'use strict';
  const LF=window.LF,U=LF.utils;
  const routes={
    root:{
      name:'Les lettres sous le pont', verb:'Porter le courrier', short:'Le courrier', chapter:'LA CLEF', duration:36, target:3, unit:'lettres', voice:'letters',
      intro:'La petite a glissé un billet entre deux racines. Sa sœur attend de l’autre côté. « Ne l’ouvre pas pour moi. Demande-moi demain. »',
      order:'Prends la lettre, rejoins la clef et reste dans son cercle 2 s. Change de rive pour chaque réponse. Livre les trois lettres en 36 s.',
      medal:'Livrer les trois lettres en 23 s', win:'Le jour de son choix',
      letter:'La dernière enveloppe était vide. J’ai levé les yeux. Ma sœur traversait le pont, la clef autour du cou.',
      loss:'La clef ne tourne que dans le cercle. Tu peux en sortir pour esquiver sans perdre la charge.'
    },
    cross:{
      name:'Le fil des fugitifs', verb:'Franchir les péages', short:'Les péages', chapter:'LA CLEF', duration:28, target:5, unit:'portes', voice:'gates',
      intro:'Deux manches nouées deviennent une corde. À chaque nœud, une famille attend le signal pour traverser.',
      order:'Franchis les cinq portes dans l’ordre en passant par les ouvertures mobiles. Hors du passage, la barrière te repousse. Tu as 28 s.',
      medal:'Passer les cinq portes sans toucher la barrière', win:'Les mains libres',
      letter:'Au bout de la corde il y avait le Péager. Il n’avait jamais vu l’autre rive. Nous lui avons tendu une manche.',
      loss:'Aligne-toi avec les deux bornes avant de traverser. Une esquive ne permet pas de franchir la partie fermée.'
    },
    beacon:{
      name:'La mer sans étoiles', verb:'Suivre le signal', short:'La recherche', chapter:'LA LANTERNE', duration:32, target:4, unit:'feux', voice:'signals',
      intro:'Au dernier éclat de la lanterne, le pilote a répondu par quatre notes. Sur le quai noir, chaque dalle retient un peu de sa voix.',
      order:'Suis la flèche de la boussole. La lumière se révèle à proximité. Rejoins les quatre feux en 32 s. Leurs positions changent selon ton héritier.',
      medal:'Rallumer les quatre feux en 18 s', win:'Les yeux fermés',
      letter:'Je pourrais rentrer les yeux fermés. Cette nuit, je laisse la lanterne au prochain qui se perdra.',
      loss:'La flèche indique la direction du feu suivant. Plus tu approches, plus le cercle de lumière grandit.'
    },
    harbor:{
      name:'Les cabines de passage', verb:'Secourir les barques', short:'Le sauvetage', chapter:'LA LANTERNE', duration:39, target:3, unit:'barques', voice:'port',
      intro:'Trois embarcations dérivent sous le pont replié. La coque du pilote ouvre ses flancs. Quelqu’un allume les chambres une à une.',
      order:'Intercepte les trois barques mobiles dans l’ordre de ton choix. Ramène chacune au grand navire avant de repartir. Temps total de 39 s.',
      medal:'Mettre les trois barques à l’abri en 22 s', win:'La chambre sur le port',
      letter:'Nous avons laissé les clefs sur les portes. Au matin, chaque voyageur avait accroché une adresse au trousseau.',
      loss:'Après la prise, retourne au centre. Les autres barques attendront. Une onde dégage chaque accostage.'
    },
    falls:{
      name:'Le Verger des cascades', verb:'Planter sur les falaises', short:'Les cascades', chapter:'LES RETROUVAILLES', duration:35, target:4, unit:'jardins', voice:'falls', reunion:true,
      intro:'« J’ai gardé tes pépins. » Sur l’autre rive, une main s’ouvre sur les mêmes graines. Il faut deux arbres pour retenir la falaise.',
      order:'Ton allié tire et marche en miroir. Placez-vous ensemble sur les deux fleurs et tenez 1,5 s. Faites fleurir quatre jardins en 35 s.',
      medal:'Faire fleurir les quatre jardins en 21 s', win:'L’arc des deux rives',
      letter:'Nos premières racines se sont rejointes sous la chute. Les enfants y ont posé une planche. Ils disent que c’est leur premier pont.',
      loss:'Suis la fleur dorée. La seconde fleur accueille automatiquement le reflet bleu. La charge acquise reste sur place.'
    },
    moon:{
      name:'Le Verger de la lune', verb:'Suivre la comète', short:'La comète', chapter:'LES RETROUVAILLES', duration:33, target:6, unit:'astres', voice:'moon', reunion:true,
      intro:'« Mon père appelait cette étoile le noyau du ciel. » Les deux enfants soulèvent la lanterne. La comète dessine un sillon.',
      order:'La lanterne change de porteur à chaque étoile. Guide le porteur doré sur la boussole. Ton allié tire et marche en miroir. Allume six astres en 33 s.',
      medal:'Allumer la constellation en 19 s', win:'La première nuit blanche',
      letter:'Les arbres ont tourné leurs fleurs vers la lune. Pour la première fois depuis la traversée, les deux équipages dorment à la même adresse.',
      loss:'Quand le reflet porte la lanterne, inverse la gauche et la droite. Le trait doré relie le porteur à son étoile.'
    }
  };
  const ids=Object.keys(routes);
  const completed=(progression,id)=>progression.unlockedFeatures.includes('voyage_'+id);
  const seals=p=>ids.filter(id=>!routes[id].reunion).reduce((n,id)=>n+Number(completed(p,id))+Number(completed(p,id+'_gold')),0);
  const destinations=p=>ids.filter(id=>routes[id].reunion&&completed(p,id)).length;
  function canSail(data,id,hero){
    if(!Object.hasOwn(routes,id))return false;
    if(routes[id].reunion)return LF.quay.count(data.progression)===4;
    return Boolean(hero&&LF.story.decision(hero.chronicles)?.choice.id===id);
  }
  // Une branche peut avoir disparu après la victoire. Les deux sceaux d'or conservent
  // l'accès aux enfants des deux bateaux, avec une copie de substitution par équipage.
  function crew(data){
    return ['orchard','convoy'].map((route,i)=>{
      const owner=data.dynasty.find(hero=>LF.quay.routeOf(hero)===route);
      if(owner)return owner;
      const echo=LF.fusion.generateChild(LF.ORIGINS[i?6:5],LF.ORIGINS[i?3:0],{},'DORMEURS-'+route);
      echo.name=i?'Écho du large':'Écho du quai';
      return echo;
    });
  }
  const GOLD='#ffdc82',MINT='#63fff4',ROSE='#ff8296',TAU=Math.PI*2;
  function line(ctx,a,b,color,width=4,dash=[]){
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();
  }
  function marker(ctx,p,r,color,part=1){
    ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fillStyle='#06102ca8';ctx.fill();
    ctx.strokeStyle='#e2edff99';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(p.x,p.y,r,-Math.PI/2,TAU*part-Math.PI/2);
    ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();ctx.restore();
  }
  function relic(ctx,p,index,size){
    if(!LF.art?.relic(ctx,index,p.x,p.y,size))LF.quay.star(ctx,p.x,p.y,size*.48,GOLD);
  }
  class Voyage extends LF.ArenaGame {
    constructor(canvas,hero,root,id,callbacks={}){
      if(!canSail(LF.storage.data,id,hero))throw Error('La décision ou les sceaux manquent pour ce voyage.');
      super(canvas,U.deepClone(hero),root,{
        quay:true,quality:LF.storage.data.settings.quality,random:U.seeded('voyage/'+id),
        onPause:callbacks.onPause,onEnd:callbacks.onEnd
      });
      this.route=id;
      const route=routes[id];
      this.duration=route.duration;
      this.night=['beacon','harbor','moon'].includes(id);
      this.total=this.charge=this.faults=this.packs=0;
      this.nextPack=.4;
      this.waypoints=[];
      this.cargo=null;
      this.gauges={};
      for(const field of ['wave','realm','objective']){
        this.gauges[field]=this.hud[field];this.hud[field]=null;
      }
      if(route.reunion){
        this.partner=U.deepClone(crew(LF.storage.data)[1]);
        this.partnerShot=0;
      }
      this.port=this.point(.5,.53);
      if(id==='beacon'){
        const roll=U.seeded('boussole/'+hero.id);
        for(let i=0;i<4;i++)this.waypoints.push(this.point((i%2?.12:.66)+roll()*.2,.25+roll()*.5));
      }else if(id==='harbor'){
        this.boats=[0,1,2].map(i=>({i}));
        this.drift();
      }else if(id==='falls'||id==='moon'){
        const steps=id==='falls'?[[.18,.32],[.36,.74],[.15,.59],[.38,.29]]:
          [[.2,.26],[.38,.65],[.63,.32],[.82,.73],[.32,.56],[.17,.38]];
        this.waypoints=steps.map(([x,y])=>this.point(x,y));
      }
    }
    point(x,y){return {x:x*this.width,y:y*this.height};}
    mirror(p){return {x:this.width-p.x,y:p.y};}
    enterRealm(){
      const start=this.point(this.route==='cross'?.08:this.partner?.26:.5,.55);
      Object.assign(this.player,start);
      this.waveActive=true;
      this.hud.bossHud?.classList.remove('hidden');
      if(this.gauges.realm)this.gauges.realm.textContent=routes[this.route].chapter;
      this.audio.startMusic(this.night?4:0);
      this.audio.voice?.(routes[this.route].voice);
      this.updateHud();
    }
    gainXp(){}
    get reflected(){return this.route==='moon'&&this.total%2===1;}
    get carrier(){return this.reflected?this.mirror(this.player):this.player;}
    get gate(){
      const i=this.total;
      return this.point(.22+i*.145,.51+(i%2?.16:-.16)+Math.sin(this.time*1.6+i)*.095);
    }
    get goal(){
      if(this.route==='cross')return this.gate;
      if(this.route==='root'){
        const side=this.total%2===1;
        if(!this.cargo)return this.point(side?.76:.24,[.71,.32,.5][this.total]);
        return this.point(side?.2:.8,[.4,.63,.36][this.total]);
      }
      if(this.route==='harbor')return this.cargo?this.port:this.boats[0];
      return this.waypoints[this.total];
    }
    near(pos,distance,player=this.player){
      return U.distance(player.x,player.y,pos.x,pos.y)<=distance;
    }
    drift(){
      for(const boat of this.boats){
        const angle=boat.i*TAU/3+.26*this.time;
        Object.assign(boat,this.point(.5+.32*Math.cos(angle),.515+.26*Math.sin(angle)));
      }
    }
    attack(){
      if(this.time<this.nextPack||this.enemies.length>=15)return;
      this.nextPack=this.time+2.6;
      this.spawnEnemy(this.packs%3===2?'shooter':'crawler');
      this.spawnEnemy(this.packs%3===1?'brute':'crawler');
      if(this.packs>=3)this.spawnEnemy('crawler');
      this.packs++;
    }
    support(dt){
      this.partnerShot=Math.max(0,this.partnerShot-dt);
      if(this.partnerShot>0)return;
      const ally=this.mirror(this.player);
      const enemy=this.nearestEnemy(ally.x,ally.y,435);
      if(!enemy)return;
      this.partnerShot=.65;
      const element=this.partner.element;
      this.spawnPlayerProjectile({...ally,angle:Math.atan2(enemy.y-ally.y,enemy.x-ally.x),
        color:LF.ELEMENTS[element].color,element,damage:6+this.partner.stats.power,radius:7,speed:525,life:.95});
      this.stats.shots++;
    }
    update(dt){
      if(this.ended||this.paused)return;
      if(this.boats)this.drift();
      this.attack();
      this.step=Math.min(dt,this.duration-this.time);
      if(this.partner)this.support(this.step);
      super.update(this.step);
    }
    // Vérification après le mouvement du héros. Une téléportation ne saute pas un péage.
    checkWaveClear(){
      const p=this.player,g=this.goal;
      let done=false;
      switch(this.route){
        case 'root':
          if(!this.cargo&&this.near(g,56)){this.cargo=true;this.audio.play('level');}
          else if(this.cargo&&this.near(g,72))this.charge+=this.step/2;
          done=this.charge>=1-1e-8;
          break;
        case 'cross':
          if(p.x>=g.x){
            if(Math.abs(p.y-g.y)<=this.height*.115)done=true;
            else{
              p.x=g.x-58;
              this.faults++;
              this.addEffect('ring',g.x,p.y,16,76,ROSE,.38);
              this.damagePlayer(9,g);
              if(this.ended)return;
            }
          }
          break;
        case 'beacon':done=this.near(g,59);break;
        case 'harbor':
          if(this.cargo)done=this.near(this.port,86);
          else{
            const index=this.boats.findIndex(boat=>this.near(boat,60));
            if(index!==-1){
              this.cargo=this.boats.splice(index,1)[0];
              this.audio.play('level');
            }
          }
          break;
        case 'falls':
          if(this.near(g,68))this.charge+=this.step/1.5;
          done=this.charge>=1-1e-8;
          break;
        case 'moon':done=this.near(g,59,this.carrier);break;
      }
      if(done){
        this.total++;
        this.charge=0;
        this.cargo=null;
        const center=this.route==='harbor'?this.port:g;
        this.addEffect('shockwave',center.x,center.y,30,225,GOLD,.48);
        this.damageArea(center.x,center.y,225,45,this.child.element,{knockback:190});
        this.healPlayer(7);
        this.audio.play('heal');
        if(this.total===routes[this.route].target)return this.end(true);
      }
      if(this.time>=this.duration)this.end(false);
    }
    end(victory){
      if(this.ended)return;
      this.ended=true;this.setPaused(true,'end');
      this.audio.stopMusic();this.audio.play(victory?'victory':'defeat');
      const limit={root:23,beacon:18,harbor:22,falls:21,moon:19}[this.route];
      const gold=!!victory&&(this.route==='cross'?this.faults===0:this.time<=limit+1e-8);
      const report={victory,gold,hp:Math.ceil(this.player.hp),time:this.time,kills:this.stats.kills,total:this.total,
        faults:this.faults,reason:!this.player.hp?'Héritier à terre':'Le temps est écoulé'};
      this.endTimer=window.setTimeout(()=>{this.endTimer=0;this.callbacks.onEnd?.(report);},650);
    }
    hint(){
      switch(this.route){
        case 'root':return this.cargo?'TIENS LA CLEF · '+Math.floor(100*this.charge)+' %':'PRENDS LA LETTRE';
        case 'cross':return 'VISE L’OUVERTURE · '+this.faults+' HEURT'+(this.faults===1?'':'S');
        case 'beacon':return 'SUIS LA FLÈCHE';
        case 'harbor':return this.cargo?'REVIENS AU PORT':'REJOINS UNE BARQUE';
        case 'falls':return 'TIENS LES FLEURS · '+Math.floor(100*this.charge)+' %';
        case 'moon':return this.reflected?'AU REFLET DE JOUER':'À TOI DE JOUER';
      }
    }
    progress(){
      const r=routes[this.route];
      return this.total+' / '+r.target+' '+r.unit;
    }
    updateHud(){
      super.updateHud();
      const label=Math.max(0,Math.ceil(this.duration-this.time))+' s · '+this.progress();
      if(this.gauges.wave&&this.gauges.wave.textContent!==label)this.gauges.wave.textContent=label;
      const hint=this.hint();
      if(this.hud.bossName&&this.hud.bossName.textContent!==hint)this.hud.bossName.textContent=hint;
      if(this.hud.bossBar)this.hud.bossBar.style.width=(100*(this.total+this.charge)/routes[this.route].target)+'%';
    }
    drawEnemies(ctx){
      if(this.partner){
        const p=this.player,ally=this.mirror(p);
        LF.render.drawTopDown(ctx,this.partner,ally.x,ally.y,p.radius,Math.PI-p.aimAngle,this.time,{
          glow:true,moving:p.moving&&!this.reducedMotion,motion:!this.reducedMotion,
          striking:this.partnerShot>.48&&!this.reducedMotion,attackPhase:Math.min(1,(.65-this.partnerShot)/.17)
        });
        LF.quay.ring(ctx,ally.x,ally.y,38,MINT,true);
      }
      super.drawEnemies(ctx);
    }
    drawBackground(ctx){
      const p=this.player,w=this.width,h=this.height;
      ctx.fillStyle='#0a1631';ctx.fillRect(0,0,w,h);
      if(!LF.storage.data.settings.highContrast)LF.art?.road(ctx,this.night,w,h);
      if(this.total===routes[this.route].target)return;
      const g=this.goal;
      if(this.partner)line(ctx,p,this.mirror(p),'#89e8ff91',2,[5,9]);
      switch(this.route){
        case 'root':
          line(ctx,p,g,'#fce5a2a3',3,[7,12]);
          marker(ctx,g,this.cargo?72:56,GOLD,this.cargo?this.charge:1);
          relic(ctx,g,this.cargo?0:2,90);
          if(this.cargo)relic(ctx,{x:p.x,y:p.y-60},2,52);
          break;
        case 'cross':{
          const gap=h*.115;
          for(const [side,y] of [[-1,0],[1,h]]){
            const edge={x:g.x,y:g.y+side*gap};
            line(ctx,{x:g.x,y},edge,'#460a31',18);
            line(ctx,{x:g.x,y},edge,ROSE,9,[16,6]);
            marker(ctx,edge,15,GOLD);
          }
          line(ctx,{x:g.x,y:g.y-gap+19},{x:g.x,y:g.y+gap-19},MINT,4,[6,8]);
          relic(ctx,g,0,66);
          break;
        }
        case 'beacon':{
          const dist=U.distance(p.x,p.y,g.x,g.y);
          const angle=Math.atan2(g.y-p.y,g.x-p.x);
          const light=145+Math.max(0,300-dist)*.5;
          if(!LF.storage.data.settings.highContrast){
            const fog=ctx.createRadialGradient(p.x,p.y,light*.55,p.x,p.y,light);
            fog.addColorStop(0,'#00001800');fog.addColorStop(1,'#000720a8');
            ctx.fillStyle=fog;ctx.fillRect(0,0,w,h);
          }
          if(dist<=light){marker(ctx,g,59,GOLD);relic(ctx,g,1,92);}
          LF.quay.ring(ctx,p.x,p.y,79,GOLD,true);
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
          ctx.beginPath();ctx.moveTo(105,0);ctx.lineTo(66,-21);ctx.lineTo(75,0);ctx.lineTo(66,21);ctx.closePath();
          ctx.fillStyle=GOLD;ctx.fill();ctx.strokeStyle='#130d2d';ctx.lineWidth=3;ctx.stroke();ctx.restore();
          break;
        }
        case 'harbor':
          marker(ctx,this.port,86,this.cargo?GOLD:MINT);
          LF.art?.ark(ctx,false,false,this.port.x,this.port.y,145);
          if(this.cargo){
            line(ctx,p,this.port,GOLD,3,[9,14]);LF.art?.ark(ctx,true,false,p.x,p.y-68,66);
          }
          for(const boat of this.boats){
            marker(ctx,boat,60,this.cargo?MINT:GOLD);
            LF.art?.ark(ctx,true,false,boat.x,boat.y,92);
          }
          break;
        case 'falls':{
          const other=this.mirror(g);
          for(const flower of [g,other]){
            marker(ctx,flower,68,flower===g?GOLD:MINT,this.charge);
            LF.quay.blossom(ctx,flower.x,flower.y);
          }
          line(ctx,p,g,GOLD,3,[5,12]);
          break;
        }
        case 'moon':{
          const c=this.carrier;
          marker(ctx,g,59,GOLD);
          relic(ctx,g,3,95);
          line(ctx,c,g,GOLD,4,[9,13]);
          LF.quay.ring(ctx,c.x,c.y,44,GOLD);
          relic(ctx,{x:c.x,y:c.y-65},1,54);
          break;
        }
      }
    }
  }
  LF.voyages={routes,seals,destinations,crew,canSail,Voyage};
})();
