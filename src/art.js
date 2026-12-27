(function () {
  const LF = window.LF;
  const sheets = {};
  const elements = ['fire','shadow','earth','electric','ice','nature','water','sound','spirit','time','beast','bio'];
  const foes = ['crawler','brute','shooter','splitter','leech','essence','warden','maw','progenitor'];
  const lostBosses = ['silk','tide','orbit','orchid','levy'];
  const guardians = [...foes.slice(6), ...lostBosses];
  const boosts = ['power','vitality','speed','cadence','projectiles','pierce','crit','magnet',
    'regen','ability','fusion','aura','shield','lifesteal','blast','resonance'];

  // Measured cut lines keep neighbouring limbs and crests outside the sprite.
  const cuts = {
    routes:[[0,1254],[0,624,1254]],
    relics:[[0,627,1254],[0,627,1254]],
    harbour:[[0,1254],[0,627,1254]],
    ark:[[0,627,1254],[0,627,1254]],
    swarm:[[0,413,830,1254],[0,409,808,1254]],
    sentinels:[[0,311,625,938,1254],[0,316,625,938,1254]],
    watchers:[[0,510,1024,1536],[0,502,1024]],
    flight:[[0,470,1032,1536],[0,500,1024]],
    guard:[[0,362,724,1086,1448],[0,362,724,1086]],
    legend:[[0,362,724,1086,1448],[0,359,718,1086]],
    dive:[[0,362,722,1086,1448],[0,361,719,1086]],
    dash:[[0,362,724,1085,1447],[0,362,725,1087]],
    awaken:[[0,362,724,1086,1448],[0,361,717,1086]],
    rise:[[0,362,724,1085,1447],[0,362,724,1087]],
    plant:[[0,362,724,1085,1447],[0,362,723,1087]],
    pass:[[0,362,724,1086,1448],[0,361,716,1086]],
    windup:[[0,362,724,1085,1447],[0,362,725,1087]],
    release:[[0,365,724,1086,1448],[0,362,724,1086]],
    lost:[[0,971],[0,539,1079,1619]],
    guardians:[[0,253,495,751,1000,1254],[0,251,489,741,997,1254]],
    ascended: [[0,362,724,1086,1448],[0,354,703,1086]],
    stride: [[0,362,724,1086,1448],[0,361,716,1086]],
    strike: [[0,362,724,1086,1448],[0,365,720,1086]],
    motion: [[0,314,627,928,1254],[0,307,615,938,1254]],
    bosses: [[0,425,815,1254],[0,405,835,1254]],
    sprites: [[0,402,842,1254],[0,384,760,1254]],
    heirs: [[0,362,724,1086,1448],[0,361,715,1086]],
    realms: [[0,971],[0,539,1079,1619]],
    origins: [[0,362,724,1086,1448],[0,362,724,1086]],
    upgrades: [[0,313,627,940,1254],[0,313,626,916,1254]]
  };
  for (const [key,url] of Object.entries({
    routes:'assets/routes.webp', relics:'assets/relics.webp',
    ark:'assets/ark.webp', harbour:'assets/harbour.webp',
    swarm:'assets/swarm.webp',
    sentinels:'assets/sentinels.webp',
    guard:'assets/guard.webp',legend:'assets/legend.webp', dive:'assets/dive.webp',
    dash:'assets/dash.webp', awaken:'assets/awaken.webp', rise:'assets/rise.webp',
    plant:'assets/plant.webp', pass:'assets/pass.webp', windup:'assets/windup.webp', release:'assets/release.webp',
    lost:'assets/lost.webp', guardians:'assets/lost-bosses.webp',
    origins:'assets/origins.webp', heirs:'assets/heirs.webp', sprites:'assets/sprites.webp',
    ascended:'assets/ascended.webp', stride:'assets/stride.webp', strike:'assets/strike.webp', motion:'assets/motion.webp',
    bosses:'assets/bosses.webp', realms:'assets/realms.webp', upgrades:'assets/upgrades.webp'
  })) {
    const image = new Image();
    image.decoding='async';
    if(['routes','relics','ark','harbour','swarm','sentinels','legend','dive','guard','awaken','rise','dash','plant','pass','windup','release','lost','guardians','ascended','strike','stride','motion','bosses','realms'].includes(key))image.fetchPriority='low';
    image.src = url;
    sheets[key] = image;
  }

  function cell(ctx, sheet, index, x, y, w, h, start=0, end=1) {
    const image = sheets[sheet];
    if (!image.complete || !image.naturalWidth || index < 0) return false;
    const [xs,ys] = cuts[sheet];
    const col = index % (xs.length-1), row = Math.floor(index / (xs.length-1));
    if (row >= ys.length-1) return false;
    const height = ys[row+1] - ys[row] - 2;
    ctx.drawImage(image, xs[col]+1, ys[row]+1+height*start, xs[col+1]-xs[col]-2,
      height*(end-start), x, y+h*start, w, h*(end-start));
    return true;
  }

  // Composite once per pose and ancestry. The curved transition follows
  // the scarf so plumes and shoulder plates never end in a straight cut.
  const composites = new Map();
  const armour = document.createElement('canvas');
  armour.width=armour.height=352;
  const seams = {dash:.735,awaken:.68,rise:.54,plant:.71,pass:.54,windup:.575,
    release:.72,strike:.57,stride:.56,ascended:.62};
  function hybrid(pose,primary,secondary) {
    const key=pose+':'+primary+':'+secondary;
    if(composites.has(key)){
      const cached=composites.get(key);
      composites.delete(key);
      composites.set(key,cached);
      return cached;
    }
    const size=352, layer=document.createElement('canvas');
    layer.width=layer.height=size;
    const c=layer.getContext('2d');
    const seam=seams[pose]??.59;
    cell(c,pose,primary,0,0,size,size);
    // Fade both layers independently so a wide crest on the lower suit
    // cannot leave a clipped strip outside the silhouette of the helmet.
    const a=armour.getContext('2d');
    a.globalCompositeOperation='source-over';
    a.clearRect(0,0,size,size);
    cell(a,pose,secondary,0,0,size,size);
    const y=size*(seam-.96);
    for(const layerCtx of [c,a]){
      const radius=layerCtx===c ? .96 : .87;
      const edge=layerCtx.createRadialGradient(size*.5,y,size*radius,size*.5,y,size*(radius+.1));
      edge.addColorStop(0,'rgba(0,0,0,0)');
      edge.addColorStop(1,'#000');
      layerCtx.globalCompositeOperation=layerCtx===c ? 'destination-out' : 'destination-in';
      layerCtx.fillStyle=edge;
      layerCtx.fillRect(0,0,size,size);
    }
    c.globalCompositeOperation='destination-over';
    c.drawImage(armour,0,0);
    composites.set(key,layer);
    if(composites.size>24)composites.delete(composites.keys().next().value);
    return layer;
  }

  const pending = new WeakMap();
  function paint(canvas, key, index, fallback) {
    const image = sheets[key];
    const draw = () => {
      if (pending.get(canvas) !== draw) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if (!cell(ctx,key,index,0,0,canvas.width,canvas.height)) fallback?.();
    };
    pending.set(canvas,draw);
    if (image.complete) draw();
    else {
      fallback?.();
      image.addEventListener('load',draw,{once:true});
    }
  }

  LF.art = {
    road(ctx, night, w, h) { return cell(ctx,'routes',Number(night),0,0,w,h); },
    relic(ctx, index, x, y, size) { return cell(ctx,'relics',index,x-size/2,y-size/2,size,size); },
    harbour(ctx, convoy, w, h) { return cell(ctx,'harbour',Number(convoy),0,0,w,h); },
    ark(ctx, convoy, hurt, x, y, size) {
      return cell(ctx,'ark',Number(convoy)*2+Number(hurt),x-size/2,y-size/2,size,size);
    },
    cancel(canvas) { pending.delete(canvas); },
    portrait(canvas, model, fallback) {
      paint(canvas,'origins',elements.indexOf(model.element),fallback);
    },
    icon(canvas, id) { paint(canvas,'upgrades',boosts.indexOf(id)); },
    enemy(ctx, type, x, y, r) {
      const size = r * 2.45;
      const row = lostBosses.indexOf(type);
      if (row >= 0) return cell(ctx,'guardians',row*5,x-size/2,y-size/2,size,size);
      return cell(ctx,'sprites',foes.indexOf(type),x-size/2,y-size/2,size,size);
    },
    moving(ctx,enemy,hero){
      const type=enemy.type, dx=hero.x-enemy.x, dy=hero.y-enemy.y;
      const hit=enemy.contactTimer>.63, frame=Math.floor(enemy.phase*7)%4;
      const range=enemy.radius+hero.radius+28;
      const contact=hit||dx*dx+dy*dy<range*range;
      // Le temps écoulé depuis le dernier tir reste indépendant de sa recharge aléatoire.
      const shot=enemy.shotAt==null ? Infinity : enemy.phase-enemy.shotAt;
      const ix=type==='crawler'?(contact?3:[0,1,2,1][frame]):
        type==='brute'?(contact?7:[4,5,6,5][frame]):
        type==='shooter'?(shot<.12?9:frame<2?8:-1):
        type==='splitter'?(frame<2?10:11):
        type==='leech'&&shot<.3?12:-1;
      // Un ennemi hors de portée reste en mouvement même lorsque son tir est prêt.
      const charging=enemy.attackTimer<=.32 && dx*dx+dy*dy<520*520;
      const step=Math.floor(enemy.phase*6)%6;
      const alternate=type==='shooter'?(shot<.12?-1:shot<.33?2:charging?1:frame===1?0:-1):
        type==='splitter'?[3,-1,5,4,-1,4][step]:
        type==='leech'?(shot<.3?-1:charging?8:[6,7,-1,7,6,7][step]):-1;
      if(ix<0&&alternate<0)return false;
      const size=enemy.radius*2.7;
      ctx.save();
      ctx.translate(enemy.x,enemy.y);
      if((dx<0)!==((type==='crawler'||type==='brute')&&frame===3))ctx.scale(-1,1);
      const drawn=alternate>=0&&cell(ctx,'swarm',alternate,-size/2,-size/2,size,size)
        || ix>=0&&cell(ctx,'motion',ix,-size/2,-size/2,size,size);
      ctx.restore();
      return drawn;
    },
    guardian(canvas, type, pose) {
      const index=guardians.indexOf(type);
      if(index<0)return;
      paint(canvas,'sentinels',index+(pose==='wound'?8:0),()=>
        this.enemy(canvas.getContext('2d'),type,canvas.width/2,canvas.height/2,canvas.width/2.45));
    },
    // Les deux planches de décor sont décodées à la première apparition en arène.
    watcher(ctx,index,frame,size) {
      for(const key of ['watchers','flight']){
        if(sheets[key])continue;
        const image=sheets[key]=new Image();
        image.decoding='async';
        image.fetchPriority='low';
        image.src=key==='watchers'?'assets/watchers.webp':'assets/flight.webp';
      }
      const key=frame&&sheets.flight.naturalWidth?'flight':'watchers';
      return cell(ctx,key,index,-size/2,-size/2,size,size);
    },
    boss(ctx, type, pose, x, y, radius) {
      const col=foes.indexOf(type)-6;
      const size=radius*2.7;
      if(pose==='fierce'||pose==='wound'){
        const index=guardians.indexOf(type);
        return index>=0&&cell(ctx,'sentinels',index+(pose==='wound'?8:0),x-size/2,y-size/2,size,size);
      }
      const row = lostBosses.indexOf(type);
      if (row >= 0) {
        const cue = [1,2,4,3][pose] ?? 0;
        return cell(ctx,'guardians',row*5+cue,x-size/2,y-size/2,size,size);
      }
      if(pose===3&&col>=0)return cell(ctx,'motion',13+col,x-size/2,y-size/2,size,size);
      return col>=0 && cell(ctx,'bosses',pose*3+col,x-size/2,y-size/2,size,size);
    },
    emblem(canvas, type) {
      const row = lostBosses.indexOf(type);
      if(row>=0) paint(canvas,'guardians',row*5);
      else paint(canvas,'sprites',foes.indexOf(type));
    },
    floor(ctx, realm, w, h) {
      if(realm.index>=3) return cell(ctx,'lost',realm.index-3,-1,-1,w+2,h+2);
      return cell(ctx,'realms',realm.index,-1,-1,w+2,h+2);
    },
    heir(ctx, model, x, y, size, pose='heirs') {
      const primary = elements.indexOf(model.element);
      const secondary = elements.indexOf(model.secondaryElement);
      if (primary < 0 || !sheets.heirs.complete || !sheets.heirs.naturalWidth) return false;
      const left = x-size/2, top = y-size/2;
      if(!sheets[pose]?.naturalWidth)pose=['guard','dive'].includes(pose)&&sheets.legend.naturalWidth?'legend':'heirs';
      // The helmets end at the scarf. The dominant element gives the mask,
      // the second one supplies the armour. A double retains its full suit.
      if (['legend','dive','guard'].includes(pose) || primary === secondary || secondary < 0) return cell(ctx,pose,primary,left,top,size,size);
      ctx.drawImage(hybrid(pose,primary,secondary),left,top,size,size);
      return true;
    },
    poseReady(pose,draw) {
      if(!sheets[pose].complete)sheets[pose].addEventListener('load',draw,{once:true});
    },
    whenReady(canvas, draw) {
      if (!sheets.heirs.complete) {
        pending.set(canvas,draw);
        sheets.heirs.addEventListener('load',()=>{ if (pending.get(canvas)===draw) draw(); },{once:true});
      }
    },
    reduced() {
      return Boolean(LF.storage?.data?.settings?.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    }
  };
})();
