(function () {
  const LF = window.LF;
  const sheets = {};
  const elements = ['fire','shadow','earth','electric','ice','nature','water','sound','spirit','time','beast','bio'];
  const foes = ['crawler','brute','shooter','splitter','leech','essence','warden','maw','progenitor'];
  const boosts = ['power','vitality','speed','cadence','projectiles','pierce','crit','magnet',
    'regen','ability','fusion','aura','shield','lifesteal','blast','resonance'];

  // Measured cut lines keep neighbouring limbs and crests outside the sprite.
  const cuts = {
    bosses: [[0,425,815,1254],[0,405,835,1254]],
    sprites: [[0,402,842,1254],[0,384,760,1254]],
    heirs: [[0,362,724,1086,1448],[0,361,715,1086]],
    realms: [[0,971],[0,539,1079,1619]],
    origins: [[0,362,724,1086,1448],[0,362,724,1086]],
    upgrades: [[0,313,627,940,1254],[0,313,626,916,1254]]
  };
  for (const [key,url] of Object.entries({
    origins:'assets/origins.webp', heirs:'assets/heirs.webp', sprites:'assets/sprites.webp',
    bosses:'assets/bosses.webp', realms:'assets/realms.webp', upgrades:'assets/upgrades.webp'
  })) {
    const image = new Image();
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
    boss(ctx, type, pose, x, y, radius) {
      const col=foes.indexOf(type)-6;
      const size=radius*2.7;
      return col>=0 && cell(ctx,'bosses',pose*3+col,x-size/2,y-size/2,size,size);
    },
    emblem(canvas, type) { paint(canvas,'sprites',foes.indexOf(type)); },
    floor(ctx, realm, w, h) {
      return cell(ctx,'realms',realm.index,-1,-1,w+2,h+2);
    },
    heir(ctx, model, x, y, size) {
      const primary = elements.indexOf(model.element);
      const secondary = elements.indexOf(model.secondaryElement);
      if (primary < 0 || !sheets.heirs.complete || !sheets.heirs.naturalWidth) return false;
      const left = x-size/2, top = y-size/2;
      // The helmets end at the scarf. The dominant element gives the mask,
      // the second one supplies the armour. A double retains its full suit.
      if (primary === secondary || secondary < 0) return cell(ctx,'heirs',primary,left,top,size,size);
      cell(ctx,'heirs',secondary,left,top,size,size,.585,1);
      return cell(ctx,'heirs',primary,left,top,size,size,0,.59);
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
