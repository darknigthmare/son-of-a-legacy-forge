(function(){
  'use strict';
  const LF=window.LF, U=LF.utils;
  const routes={
    orchard:{
      name:'Les racines du ciel', verb:'Défendre la coque', short:'Défense', voice:'anchor',
      intro:'Trois bourgeons percent le dallage. Les dormeurs ont dessiné un soleil sur chaque hublot pour que tu retrouves le chemin.',
      order:'Tiens 26 s. Touche les trois fleurs dorées avant leur fermeture pour réparer la coque et repousser les assaillants.',
      medal:'Cueillir les trois fleurs et survivre', win:'Le premier fruit',
      letter:'Je me suis réveillée à quai. Sur la table, il y avait une pomme et un mot de ta main. J’en ai gardé les pépins.',
      loss:'Intercepte les assaillants avant la coque. Chaque fleur rend 22 PV et frappe autour du navire.'
    },
    convoy:{
      name:'Le passage des phares', verb:'Escorter le navire', short:'Escorte', voice:'sail',
      intro:'La racine a cédé. Une veilleuse clignote sur le pont. Trois phares répondent dans la brume.',
      order:'Reste dans le cercle pour avancer. Guide le navire aux trois phares en 38 s. Chaque phare répare et dégage la voie.',
      medal:'Accoster en 23 s ou moins', win:'La première terre',
      letter:'Cette nuit, la mer m’a réveillée. Elle faisait le bruit des feuilles de chez nous. J’ai planté la première graine au pied du phare.',
      loss:'Rejoins le cercle avant de tirer. Maintiens J ou ● pour viser automatiquement en suivant le navire.'
    }
  };
  const flags=route=>{
    const flag=(Object.hasOwn(routes,route)?'quay_':'voyage_')+route;
    return [flag,flag+'_gold'];
  };
  const seals=(progression,id)=>flags(id).filter(f=>progression.unlockedFeatures.includes(f)).length;
  const count=progression=>seals(progression,'orchard')+seals(progression,'convoy');
  function routeOf(hero){
    const id=LF.story.decision(hero?.chronicles)?.choice.id;
    return Object.hasOwn(routes,id)||Object.hasOwn(LF.voyages.routes,id)?id:null;
  }

  // Les sceaux appartiennent à la dynastie. Le schéma 6 sait déjà conserver ces découvertes.
  function record(heroId,id,gold){
    const storage=LF.storage;
    const owner=storage.data.dynasty.find(hero=>hero.id===heroId);
    if(!id||!(Object.hasOwn(routes,id)?routeOf(owner)===id:LF.voyages.canSail(storage.data,id,owner)))return false;
    const missing=flags(id).slice(0,gold?2:1).filter(f=>!storage.data.progression.unlockedFeatures.includes(f));
    if(!missing.length)return true;
    return storage._transaction(data=>{
      if(data.progression.unlockedFeatures.length+missing.length>100)throw Error('Registre des découvertes complet.');
      data.progression.unlockedFeatures.push(...missing);
    },'quay').ok;
  }

  const TAU=Math.PI*2, GOLD='#ffe298', MINT='#66ffdb', ROSE='#ff817b';
  const SAIL=19, RADIUS=137;
  function ring(ctx,x,y,r,color,dashed=false,share=1){
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=3.5;
    if(dashed)ctx.setLineDash([12,8]);
    ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,TAU*share-Math.PI/2);ctx.stroke();ctx.restore();
  }
  function star(ctx,x,y,r,color){
    ctx.save();ctx.translate(x,y);ctx.strokeStyle='#100c29';ctx.lineWidth=3;ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<16;i++){
      const radius=i%2?r*.35:r;
      ctx.lineTo(Math.cos(i*TAU/16)*radius,Math.sin(i*TAU/16)*radius);
    }
    ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
  }
  function blossom(ctx,x,y){
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle='#ffdc87';ctx.lineWidth=2;
    const glow=ctx.createRadialGradient(0,0,2,0,0,48);
    glow.addColorStop(0,'#ffb32da8');glow.addColorStop(1,'#ffbb0000');
    ctx.fillStyle=glow;ctx.fillRect(-48,-48,96,96);
    for(let i=0;i<8;i++){
      ctx.rotate(TAU/8);
      ctx.beginPath();ctx.moveTo(0,-6);ctx.quadraticCurveTo(-15,-18,0,-36);
      ctx.quadraticCurveTo(15,-18,0,-6);
      ctx.fillStyle=i%2?'#e7872b':'#ffd453';ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,-28);ctx.stroke();
    }
    star(ctx,0,0,15,'#fffbb0');ctx.restore();
  }
  function beacon(ctx,x,y,lit){
    const tint=lit?MINT:GOLD;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=lit?'#1e8581':'#865037';ctx.strokeStyle=tint;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-5,-1);ctx.lineTo(-11,19);ctx.lineTo(11,19);
    ctx.lineTo(5,-1);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=tint;ctx.fillRect(-8,5,16,5);
    ctx.beginPath();ctx.moveTo(-36,-16);ctx.lineTo(36,-8);
    ctx.lineTo(36,-16);ctx.lineTo(-36,-8);ctx.closePath();ctx.fill();
    star(ctx,0,-12,16,lit?MINT:'#ffffcb');ctx.restore();
  }
  class QuayGame extends LF.ArenaGame {
    constructor(canvas,child,root,callbacks={}){
      const id=routeOf(child);
      if(!Object.hasOwn(routes,id))throw Error('Il manque la décision du Dernier quai.');
      super(canvas,U.deepClone(child),root,{
        quay:true,quality:LF.storage.data.settings.quality,random:U.seeded('quay/'+id),
        onPause:callbacks.onPause,onEnd:callbacks.onEnd
      });
      this.route=id;
      this.convoy=id==='convoy';
      this.duration=this.convoy?38:26;
      this.sailed=this.reached=this.blooms=this.fruit=this.packs=0;
      this.docks=[[.16,.52],[.39,.36],[.61,.64],[.84,.49]].map(([x,y])=>({x:x*this.width,y:y*this.height}));
      this.ship={...(this.convoy?this.docks[0]:{x:this.width/2,y:this.height*.51}),hp:100};
      this.gauges={};
      // Ces trois indicateurs portent les objectifs du quai pendant toute la mission.
      for(const field of ['wave','realm','objective']){
        this.gauges[field]=this.hud[field];this.hud[field]=null;
      }
    }
    enterRealm(){
      this.player.x=this.ship.x;
      this.player.y=this.ship.y+94;
      this.waveActive=true;
      this.hud.bossHud?.classList.remove('hidden');
      if(this.gauges.realm)this.gauges.realm.textContent='LE DERNIER QUAI';
      this.audio.startMusic(this.convoy?4:0);
      this.audio.voice?.(routes[this.route].voice);
      this.updateHud();
    }
    gainXp(){} // Pas de cartes ni de niveau à transmettre dans cette épreuve.
    inside(){return U.distance(this.player.x,this.player.y,this.ship.x,this.ship.y)<=RADIUS;}
    pulse(){
      const {x,y}=this.ship;
      this.ship.hp=Math.min(100,this.ship.hp+(this.convoy?12:22));
      this.addEffect('shockwave',x,y,35,235,GOLD,.52);
      this.damageArea(x,y,235,60,this.child.element,{knockback:365});
      this.audio.play('heal');
    }
    escort(dt){
      if(!this.inside())return;
      this.sailed=Math.min(SAIL,this.sailed+dt);
      const position=this.sailed/SAIL*3;
      const i=Math.min(2,Math.floor(position));
      const from=this.docks[i],to=this.docks[i+1];
      for(const axis of ['x','y'])this.ship[axis]=from[axis]+(to[axis]-from[axis])*(position-i);
      if(position>=this.reached+1){
        this.reached++;
        this.pulse();
      }
    }
    garden(){
      if(this.blooms<3&&this.time>=3+this.blooms*8){
        const [x,y]=[[.34,.4],[.66,.58],[.49,.25]][this.blooms++];
        this.flower={x:x*this.width,y:y*this.height,until:this.time+6};
        this.audio.play('level');
      }
      const flower=this.flower;
      if(!flower)return;
      if(this.time>=flower.until)this.flower=null;
      else if(U.distance(this.player.x,this.player.y,flower.x,flower.y)<=40+this.player.radius){
        this.flower=null;
        this.fruit++;
        this.pulse();
      }
    }
    attack(){
      if(this.time<this.packs*2.7+.6||this.time>this.duration-2)return;
      const count=this.packs<3?2:3;
      for(let i=0;i<count;i++){
        const angle=(this.convoy?.45:.1)+this.packs*2.4+i*TAU/count;
        const heavy=i===0&&this.packs%3===2;
        const enemy=this.spawnEnemy(heavy?'brute':'crawler');
        const x=this.ship.x+Math.cos(angle)*this.height*.48;
        // Réfléchir une apparition hors du terrain pour éviter les chocs à bout portant.
        enemy.x=x<26||x>this.width-26?2*this.ship.x-x:x;
        enemy.y=U.clamp(this.ship.y+Math.sin(angle)*this.height*.48,85,this.height-45);
        enemy.hp=enemy.maxHp=heavy?74:31;
        enemy.speed=heavy?63:86;
        enemy.angle=Math.atan2(this.ship.y-enemy.y,this.ship.x-enemy.x);
        enemy.ready=this.time+.62;
        enemy.contactTimer=.62;
        this.addEffect('ring',enemy.x,enemy.y,50,enemy.radius+4,ROSE,.62);
      }
      this.packs++;
    }
    updateEnemyAI(enemy,dt,factor){
      if(this.ended||enemy.dead||enemy.ready>this.time)return;
      const ship=this.ship;
      enemy.angle=Math.atan2(ship.y-enemy.y,ship.x-enemy.x);
      enemy.x+=Math.cos(enemy.angle)*enemy.speed*factor*dt;
      enemy.y+=Math.sin(enemy.angle)*enemy.speed*factor*dt;
      if(U.distance(ship.x,ship.y,enemy.x,enemy.y)>enemy.radius+41)return;
      enemy.dead=true;
      enemy.contactTimer=1;
      const damage=enemy.type==='brute'?24:13;
      ship.hp=Math.max(0,ship.hp-damage);
      this.addEffect('shockwave',ship.x,ship.y,40,90,ROSE,.35);
      this.addDamageText({x:ship.x,y:ship.y-66,value:'−'+damage,color:ROSE,life:.8,maxLife:.8,crit:true});
      this.audio.play('hurt');
      if(!ship.hp)this.end(false);
    }
    update(dt){
      if(this.paused||this.ended)return;
      dt=Math.min(dt,this.duration-this.time);
      if(this.convoy)this.escort(dt);
      else this.garden();
      this.attack();
      super.update(dt);
    }
    checkWaveClear(){
      if(this.reached===3)return this.end(true);
      if(this.time>=this.duration)return this.end(!this.convoy);
    }
    end(victory){
      if(this.ended)return;
      this.ended=true;this.setPaused(true,'end');
      this.audio.stopMusic();this.audio.play(victory?'victory':'defeat');
      const reason=!this.ship.hp?'Coque brisée':!this.player.hp?'Héritier à terre':'Le dernier phare s’est éteint';
      const report={victory,reason,gold:victory&&(this.convoy?this.time<=23+1e-8:this.fruit===3),
        hp:this.ship.hp,time:this.time,kills:this.stats.kills,total:this.convoy?this.reached:this.fruit};
      this.endTimer=window.setTimeout(()=>{this.endTimer=0;this.callbacks.onEnd?.(report);},650);
    }
    updateHud(){
      super.updateHud();
      const h=this.hud;
      const info=this.convoy?(this.inside()?'EN ROUTE':'REJOINS LE CERCLE'):(this.flower?'CUEILLE LA FLEUR':'DÉFENDS LA COQUE');
      const progress=this.convoy?this.reached+' / 3 phares':this.fruit+' / 3 fleurs';
      const text=(node,label)=>{if(node&&node.textContent!==label)node.textContent=label;};
      text(this.gauges.wave,Math.max(0,Math.ceil(this.duration-this.time))+' s · '+progress);
      text(h.bossName,'Coque '+this.ship.hp+' % · '+info);
      if(h.bossBar)h.bossBar.style.width=this.ship.hp+'%';
    }
    drawBackground(ctx){
      const {width:w,height:h,ship:{x,y,hp}}=this;
      ctx.fillStyle='#0a1631';ctx.fillRect(0,0,w,h);
      if(!LF.storage.data.settings.highContrast)LF.art?.harbour(ctx,this.convoy,w,h);
      if(this.convoy){
        ctx.save();ctx.strokeStyle='#fff4c9bb';ctx.lineWidth=3;ctx.setLineDash([6,12]);
        ctx.beginPath();ctx.moveTo(x,y);
        for(const goal of this.docks.slice(this.reached+1))ctx.lineTo(goal.x,goal.y);
        ctx.stroke();ctx.restore();
        this.docks.slice(1).forEach((goal,index)=>{
          const color=index<this.reached?MINT:GOLD;
          ring(ctx,goal.x,goal.y,28,color,index>this.reached);
          beacon(ctx,goal.x,goal.y,index<this.reached);
        });
        const inside=this.inside();
        ctx.beginPath();ctx.arc(x,y,RADIUS,0,TAU);ctx.fillStyle=inside?'#59eadc1f':'#e5bf641f';ctx.fill();
        ring(ctx,x,y,RADIUS,inside?MINT:GOLD,!inside);
      }else if(this.flower){
        const f=this.flower,remaining=(f.until-this.time)/6;
        ring(ctx,f.x,f.y,43,'#09162e');
        ring(ctx,f.x,f.y,43,GOLD,false,remaining);
        blossom(ctx,f.x,f.y);
      }
      if(!this.reducedMotion&&this.quality!=='low'){
        for(let i=0;i<11;i++){
          const t=(this.time*.68+i/11)%1;
          const angle=i*2.4+t*.6;
          const px=this.convoy?x-55-93*t:x+Math.cos(angle)*(36+t*46);
          const py=this.convoy?y+24+11*Math.sin(angle*2.7+t*4):y-38-t*66;
          ctx.save();ctx.globalAlpha=Math.sin(t*Math.PI)*.82;
          ctx.fillStyle=this.convoy?MINT:'#ffb2da';
          ctx.beginPath();ctx.ellipse(px,py,4,1.8,this.convoy?0:angle,0,TAU);ctx.fill();ctx.restore();
        }
      }
      const drift=this.reducedMotion?0:Math.sin(this.time*2.2)*3;
      if(!LF.art?.ark(ctx,this.convoy,hp<=50,x,y+drift,146))star(ctx,x,y,45,MINT);
      ring(ctx,x,y,81,hp<=35?ROSE:MINT,false,hp/100);
    }
  }

  function button(label,css,fn){
    const b=document.createElement('button');
    b.className=css;b.textContent=label;b.onclick=fn;
    return b;
  }
  function routeData(id){return routes[id]||LF.voyages.routes[id];}
  function chapter(id){return routeData(id).chapter||'LE DERNIER QUAI';}
  function link(app,root,hero){
    const id=routeOf(hero);
    if(id)root.appendChild(button(routeData(id).verb+' →','secondary-button quay-link',()=>brief(app,hero,id)));
  }
  function heading(block,tag,name,desc){
    const head=document.createElement('div');
    head.className='journal-sub';
    head.innerHTML='<p class="eyebrow">'+tag+'</p><h3>'+name+'</h3><p>'+desc+'</p>';
    block.appendChild(head);
  }
  function shelf(app,node){
    const {dynasty,progression:p}=LF.storage.data;
    const block=document.createElement('section');
    block.className='quay-shelf';
    const headers=[
      ['LE DERNIER QUAI · '+count(p)+' / 4 SCEAUX','Le serment des dormeurs','Unis le Refuge et l’Aube dispersée. Après Null, choisis le sort des dormeurs puis termine la campagne, même en défaite. Chaque réponse ouvre une mission.'],
      ['REFUGE × CONCORDE','La clef sous la langue','Les sœurs ont besoin d’un passeur. Cache la clef ou ouvre le pont après Null pour débloquer le défi correspondant.'],
      ['AUBE DISPERSÉE × CONCORDE','Le prix du retour','Après Null, envoie la lanterne au dernier pilote ou replie le pont vers lui. Retrouve ici sa réponse une fois ton héritier archivé.']
    ];
    for(const [index,scene] of LF.story.crossroads.entries()){
      heading(block,...headers[index]);
      for(const choice of scene.choices){
        const id=choice.id,route=routeData(id),n=seals(p,id);
        const heroes=dynasty.filter(hero=>routeOf(hero)===id);
        const item=post(block,id,choice.name+' · '+n+'/2',n);
        if(heroes.length){
          const select=document.createElement('select');
          select.setAttribute('aria-label','Héritier · '+route.name);
          heroes.forEach((hero,i)=>select.add(new Option(hero.name+' · G'+hero.generation,i)));
          item.append(select,button(route.verb,'secondary-button quay-'+id,()=>brief(app,heroes[select.selectedIndex],id)));
        }else item.insertAdjacentHTML('beforeend','<small>Héritier requis · '+choice.name+'</small>');
      }
      if(!index){
        const open=count(p)===4;
        heading(block,'LES RETROUVAILLES · '+LF.voyages.destinations(p)+' / 2 DESTINATIONS','Deux enfants, un Verger',
          open?'Une coque a pris racine. L’autre a traversé la mer. Au pied du phare, deux enfants comparent leurs cartes. Choisis leur première escale. Tu pourras ensuite jouer l’autre route.':
          'Gagne puis maîtrise les deux missions du quai. Les quatre sceaux réuniront les enfants des deux navires. Il en manque '+(4-count(p))+'.');
        if(open){
          const [hero]=LF.voyages.crew(LF.storage.data);
          for(const id of ['falls','moon']){
            const n=seals(p,id);
            post(block,id,n===2?'✦ Destination maîtrisée':n?'Verger fondé':'Nouvelle destination',n)
              .appendChild(button(routeData(id).verb,'secondary-button quay-'+id,()=>brief(app,hero,id)));
          }
        }
      }
    }
    node.appendChild(block);
  }
  function post(block,id,label,n){
    const route=routeData(id);
    const item=document.createElement('article');
    item.className='quay-post '+id;
    item.innerHTML='<div class="quay-art"></div><div class="quay-copy"><small>'+label+'</small><h3>'+route.name+'</h3>'+
      '<p>'+(n?'« '+route.letter+' »':route.intro)+'</p></div>';
    block.appendChild(item);
    return item.lastElementChild;
  }
  function crewName(hero,id){
    const heroes=routeData(id).reunion?LF.voyages.crew(LF.storage.data):[hero];
    return heroes.map(h=>U.escapeHtml(h.name)).join(' &amp; ');
  }
  function brief(app,hero,id){
    const route=routeData(id);
    const card=document.createElement('section');
    card.className='modal-card quay-brief '+id;
    card.innerHTML='<div class="quay-art"></div><div class="quay-copy"><p class="eyebrow">'+chapter(id)+' · '+route.short+'</p><h3>'+route.name+
      '</h3><p>'+route.intro+'</p><strong>'+route.order+'</strong><p>✦ Sceau d’or · '+route.medal+'</p><p>'+crewName(hero,id)+
      ' · Maintiens J ou ● pour tirer. Une seule séance, sans toucher à tes deux campagnes.</p><div class="modal-actions"></div></div>';
    card.querySelector('.modal-actions').append(button('Partir','primary-button quay-start',()=>start(app,hero,id)),button('Retour','ghost-button',()=>app.closeModal()));
    app.showModal(card);
  }
  function pause(app,game){
    if(game.ended||game!==app.activeGame)return;
    game.setPaused(true,'manual');
    const card=document.createElement('div'),route=routeData(game.route);
    const info=game.ship?'Coque · '+game.ship.hp+' %':game.progress();
    card.className='modal-card';
    card.innerHTML='<p class="eyebrow">'+chapter(game.route)+' · PAUSE</p><h3>'+route.name+'</h3><p>'+route.order+'</p><p>'+info+' · '+Math.ceil(game.duration-game.time)+' s restantes</p><div class="modal-actions"></div>';
    const resume=()=>{app.closeModal();game.setPaused(false);};
    card.lastElementChild.append(button('Reprendre','primary-button quay-resume',resume),button(game.ship?'Quitter le quai':'Quitter le voyage','ghost-button quay-quit',()=>{
      app.confirm('Interrompre la traversée ?','Cette tentative ne sera pas enregistrée. Tes campagnes restent intactes.','Quitter',()=>LF.journal.journal(app),true,()=>pause(app,game));
    }));
    app.showModal(card,{onEscape:resume});
  }
  function start(app,hero,id){
    const root=app.mount(app.template('gameTemplate'),'game',chapter(id));
    root.classList.add('quay-game');
    app.resultHandled=false;
    const canvas=root.querySelector('#gameCanvas');
    const callbacks={
      onPause:()=>pause(app,game),
      onEnd:result=>{
        if(game!==app.activeGame||app.resultHandled)return;
        app.resultHandled=true;
        const route=routeData(id);
        const node=app.mount(document.createElement('section'),'quay-result',chapter(id));
        node.className='quay-report screen-enter '+id+(!result.victory?' wreck':'');
        const info=game.ship?'Coque '+result.hp+' % · '+result.total+'/3 '+(game.convoy?'phares':'fleurs'):
          game.progress()+' · '+result.hp+' PV'+(id==='cross'?' · Heurts '+result.faults:'');
        node.innerHTML='<div class="quay-art"></div><div class="quay-copy"><p class="eyebrow">'+route.name+' · '+crewName(hero,id)+'</p>'+
          '<h2>'+(result.victory?route.win:result.reason)+'</h2><p>'+(result.victory?'« '+route.letter+' »':route.loss)+'</p>'+
          '<strong>'+info+' · '+result.kills+' éliminations · '+result.time.toFixed(2).replace('.',',')+' s</strong>'+
          '<p class="quay-status" role="status"></p><div class="modal-actions"></div></div>';
        const status=node.querySelector('.quay-status'),actions=node.querySelector('.modal-actions');
        const save=()=>{
          if(record(hero.id,id,result.gold)){
            status.textContent=result.gold?'✦ Sceau d’or · Mission et maîtrise inscrites au Codex.':
              seals(LF.storage.data.progression,id)===2?'Mission réussie · Sceau d’or déjà acquis.':'Mission inscrite au Codex. Pour obtenir l’or, '+route.medal.toLowerCase()+'.';
            if(game.ship&&count(LF.storage.data.progression)===4)status.textContent+=' Les deux enfants t’attendent dans les Chroniques.';
            actions.querySelector('.quay-save')?.remove();
          }else{
            status.textContent='Sceaux non enregistrés. Tes campagnes sont intactes.';
            app.saveError(status.textContent);
            if(!actions.querySelector('.quay-save'))actions.appendChild(button('Réessayer l’enregistrement','secondary-button quay-save',save));
          }
        };
        if(result.victory)save();
        else status.textContent='Tes campagnes et tes sceaux restent intacts.';
        actions.append(button('Rejouer','primary-button quay-retry',()=>start(app,hero,id)),
          button('Chroniques','secondary-button quay-book',()=>{LF.journal.journal(app);document.querySelector('.quay-shelf .'+id)?.scrollIntoView({block:'center'});}),
          button('Menu','ghost-button quay-menu',()=>app.showMenu()));
      }
    };
    const game=routes[id]?new QuayGame(canvas,hero,root,callbacks):new LF.voyages.Voyage(canvas,hero,root,id,callbacks);
    app.activeGame=game;
    game.start();
  }
  LF.quay={routes,count,record,routeOf,link,shelf,pause,QuayGame,ring,star,blossom};
})();
