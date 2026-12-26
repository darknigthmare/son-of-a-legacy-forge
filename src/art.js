(function () {
  const LF = window.LF;
  const sheets = {};
  const elements = ['fire','shadow','earth','electric','ice','nature','water','sound','spirit','time','beast','bio'];
  const foes = ['crawler','brute','shooter','splitter','leech','essence','warden','maw','progenitor'];
  const boosts = ['power','vitality','speed','cadence','projectiles','pierce','crit','magnet',
    'regen','ability','fusion','aura','shield','lifesteal','blast','resonance'];

  // Measured cut lines keep neighbouring limbs and crests outside the sprite.
  const cuts = {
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
    origins:'assets/origins.webp', heirs:'assets/heirs.webp', sprites:'assets/sprites.webp',
    ascended:'assets/ascended.webp', stride:'assets/stride.webp', strike:'assets/strike.webp', motion:'assets/motion.webp',
    bosses:'assets/bosses.webp', realms:'assets/realms.webp', upgrades:'assets/upgrades.webp'
  })) {
    const image = new Image();
    image.decoding='async';
    if(['ascended','strike','stride','motion','bosses','realms'].includes(key))image.fetchPriority='low';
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
    cancel(canvas) { pending.delete(canvas); },
    portrait(canvas, model, fallback) {
      paint(canvas,'origins',elements.indexOf(model.element),fallback);
    },
    icon(canvas, id) { paint(canvas,'upgrades',boosts.indexOf(id)); },
    enemy(ctx, type, x, y, r) {
      const size = r * 2.45;
      return cell(ctx,'sprites',foes.indexOf(type),x-size/2,y-size/2,size,size);
    },
    moving(ctx,enemy,hero){
      const type=enemy.type, dx=hero.x-enemy.x, dy=hero.y-enemy.y;
      const hit=enemy.contactTimer>.63, frame=Math.floor(enemy.phase*7)%4;
      const range=enemy.radius+hero.radius+28;
      const contact=hit||dx*dx+dy*dy<range*range;
      const ix=type==='crawler'?(contact?3:[0,1,2,1][frame]):
        type==='brute'?(contact?7:[4,5,6,5][frame]):
        type==='shooter'?(enemy.attackTimer>1.4?9:frame<2?8:-1):
        type==='splitter'?(frame<2?10:11):
        type==='leech'&&enemy.attackTimer>1.7?12:-1;
      if(ix<0)return false;
      const size=enemy.radius*2.7;
      ctx.save();
      ctx.translate(enemy.x,enemy.y);
      if((dx<0)!==((type==='crawler'||type==='brute')&&frame===3))ctx.scale(-1,1);
      const drawn=cell(ctx,'motion',ix,-size/2,-size/2,size,size);
      ctx.restore();
      return drawn;
    },
    boss(ctx, type, pose, x, y, radius) {
      const col=foes.indexOf(type)-6;
      const size=radius*2.7;
      if(pose===3&&col>=0)return cell(ctx,'motion',13+col,x-size/2,y-size/2,size,size);
      return col>=0 && cell(ctx,'bosses',pose*3+col,x-size/2,y-size/2,size,size);
    },
    emblem(canvas, type) { paint(canvas,'sprites',foes.indexOf(type)); },
    floor(ctx, realm, w, h) {
      return cell(ctx,'realms',realm.index,-1,-1,w+2,h+2);
    },
    heir(ctx, model, x, y, size, pose='heirs') {
      const primary = elements.indexOf(model.element);
      const secondary = elements.indexOf(model.secondaryElement);
      if (primary < 0 || !sheets.heirs.complete || !sheets.heirs.naturalWidth) return false;
      const left = x-size/2, top = y-size/2;
      if(!sheets[pose]?.naturalWidth)pose='heirs';
      // The helmets end at the scarf. The dominant element gives the mask,
      // the second one supplies the armour. A double retains its full suit.
      if (primary === secondary || secondary < 0) return cell(ctx,pose,primary,left,top,size,size);
      const seam=pose==='strike'?.53:pose==='stride'?.56:pose==='ascended'?.62:.585;
      cell(ctx,pose,secondary,left,top,size,size,seam,1);
      return cell(ctx,pose,primary,left,top,size,size,0,seam+.005);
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
