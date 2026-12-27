(function () {
  const LF = window.LF = window.LF || {};

  const themes = {
    cradle:'assets/cradle.mp3', embers:'assets/embers.mp3',
    depths:'assets/depths.mp3', siege:'assets/siege.mp3'
  };
  const lines = {
    forge:'Deux lignées. Un seul cœur.',
    nursery:'Les capsules se réveillent. Protège ton héritage.',
    warden:'Le gardien referme le cercle. Traverse la salve.',
    waste:'Ne respire pas les spores. Cherche le cœur mycélien.',
    maw:'La Gueule approche. Sors de sa portée.',
    crown:'La couronne ne reconnaît qu’un héritier.',
    progenitor:'Le Progéniteur te défie. Brise son règne.',
    orchard:'Les enfants oubliés ont poussé ici.',
    foundry:'Les forges respirent encore, sous les vagues.',
    observatory:'Une étoile échappe aux calculs de l’Astrolabe.',
    silk:'Les fils se tendent. Écarte-toi.',
    orchid:'Ne laisse pas les fleurs éclore à tes pieds.',
    tide:'Le Léviathan charge. Sors de son sillage.',
    levy:'Évite le harpon du Péager.',
    orbit:'Glisse entre les rayons de l’éclipse.',
    refuge:'Le Verger se souviendra de ton nom.',
    dawn:'Chaque étoile abrite une lignée libre.',
    concord:'Le pont relie enfin les deux rives.',
    victory:'Ta lignée entre dans la légende.',
    defeat:'Le Berceau se souvient. Un autre prendra la relève.',
    mirror:'Ton reflet connaît déjà ton geste.',
    clone:'Reste auprès du clone. Il a besoin de toi.',
    prototype:'Offre ton geste au dernier prototype.',
    anchor:'Défends les dormeurs. Les fleurs jaunes réparent la coque.',
    sail:'Entre dans le sillage et guide le convoi jusqu’au phare.',
    letters:'Porte la lettre de l’autre côté du pont. Suis la clef.',
    gates:'Passe entre les bornes. Le Péager arrive.',
    signals:'Suis la boussole et approche la lumière.',
    port:'Ramène les barques au navire. Surveille ton sillage.',
    falls:'Nous bougeons en miroir. Restons sur les deux fleurs.',
    moon:'Prends la lanterne et passe le relais à ton reflet.'
  };
  const volume = (raw, fallback) => Math.min(1,Math.max(0,Number.isFinite(raw)?raw/100:fallback));
  class AudioSystem {
    constructor() {
      this.context = null;
      this.enabled = true;
      this.paused = false;
      this.unlocked = false;
      this.realm = -1;
      this.intense = false;
      this.buffers = new Map();
      this.counter = 0;
      this.mix({});
    }

    init(enabled = true) {
      this.enabled = enabled;
      const unlock = () => {
        if(this.enabled && (!this.unlocked || ['suspended','interrupted'].includes(this.context?.state))) this.unlock();
      };
      window.addEventListener('pointerdown',unlock,{capture:true});
      window.addEventListener('keydown',unlock,{capture:true});
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden)this.silenceVoice();
        this.balance();
      });
    }

    unlock() {
      if(!this.enabled)return;
      if(!this.context){
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if(!Ctx)return;
        try {
          const c = this.context = new Ctx();
          this.master = c.createGain();
          this.master.gain.value = 0;
          this.master.connect(c.destination);
          this.fx = c.createGain();
          this.fx.connect(this.master);
          this.score = c.createGain();
          this.color = c.createBiquadFilter();
          this.color.type='lowpass';
          this.color.Q.value=.45;
          this.score.connect(this.color);
          this.color.connect(this.master);
        } catch {this.context=null;return;}
      }
      if(['suspended','interrupted'].includes(this.context.state))this.context.resume().catch(()=>{});
      if(!this.unlocked){
        this.unlocked = true;
        this.balance();
        this.transition();
      }
    }

    mix(settings) {
      this.musicVolume=volume(settings.musicVolume,.5);
      this.voiceVolume=volume(settings.voiceVolume,.8);
      this.fxVolume=volume(settings.fxVolume,.75);
      this.subtitles=settings.subtitles!==false;
      if(this.voiceVolume===0&&this.speaking)this.silenceVoice();
      if(!this.subtitles){
        const strip=document.getElementById('voiceCaption');
        if(strip)strip.hidden=true;
      }
      this.balance();
      if(this.unlocked)this.transition();
    }

    setEnabled(value) {
      this.enabled=Boolean(value);
      if(!this.enabled){
        this.silenceVoice();
        this.fadeOut();
      } else {
        this.unlock();
        this.transition();
      }
      this.balance();
    }

    setPaused(value) {
      this.paused=Boolean(value);
      if(this.paused)this.silenceVoice();
      this.balance();
    }

    balance(){
      if(!this.context)return;
      const t=this.context.currentTime;
      const adjust=(param,value,speed=.045)=>param.setTargetAtTime(value,t,speed);
      adjust(this.master.gain,(!this.enabled||document.hidden)?0:this.paused?.26:1);
      adjust(this.fx.gain,this.fxVolume*.22);
      adjust(this.score.gain,this.musicVolume*(this.speaking?.18:.47),.13);
      const cutoff=[9800,6700,14700,13000,5600,15800][this.realm]||12500;
      adjust(this.color.frequency,this.paused?1100:this.intense?18000:cutoff,.28);
    }

    // One source per theme. The old loop is retired only after the new
    // audio has decoded. A late fetch cannot reopen a finished fight.
    theme(){
      return this.intense?'siege':this.realm<0?'cradle':this.realm<3?'embers':'depths';
    }
    load(key){
      if(!this.buffers.has(key)){
        const url=themes[key];
        const job=fetch(url).then(response=>{
          if(!response.ok)throw Error('Piste indisponible');
          return response.arrayBuffer();
        }).then(bytes=>this.context.decodeAudioData(bytes));
        this.buffers.set(key,job);
        // Keep only the crossfade pair decoded on memory-constrained devices.
        if(this.buffers.size>2)this.buffers.delete(this.buffers.keys().next().value);
        job.catch(()=>{if(this.buffers.get(key)===job)this.buffers.delete(key);});
      }
      return this.buffers.get(key);
    }
    fadeOut(duration=.18){
      this.counter++;
      this.pending=null;
      if(!this.active)return;
      const {gain,source}=this.active;
      const now=this.context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,duration/4);
      source.stop(now+duration+.08);
      this.active=null;
    }
    async transition(){
      if(!this.context || !this.enabled || !this.musicVolume){
        this.fadeOut();
        return;
      }
      const key=this.theme();
      if(this.pending===key)return;
      const ticket=++this.counter;
      this.pending=null;
      if(this.active?.key===key)return;
      this.pending=key;
      try{
        const buffer=await this.load(key);
        if(this.counter!==ticket)return;
        const c=this.context, t=c.currentTime;
        const source=c.createBufferSource(), gain=c.createGain();
        source.buffer=buffer;
        source.loop=true;
        source.connect(gain);gain.connect(this.score);
        source.onended=()=>{source.disconnect();gain.disconnect();};
        const duration=this.intense?.55:1.15;
        gain.gain.value=0;
        gain.gain.setTargetAtTime(1,t,duration/3);
        source.start(t);
        this.fadeOut(duration);
        this.active={key,source,gain};
        this.lastFailure=null;
      }catch{
        if(this.counter===ticket){
          this.pending=null;
          this.lastFailure=key;
        }
      }
    }
    startMusic(index=0){
      this.realm=index;
      this.tension(false);
    }
    stopMusic(){
      this.silenceVoice();
      this.startMusic(-1);
    }
    tension(value){
      this.intense=Boolean(value);
      this.balance();
      this.transition();
    }

    // Only device-local French voices are eligible. No player or save
    // data is ever passed to the synthesizer.
    frenchVoice(){
      return window.speechSynthesis?.getVoices?.().find(v=>v.localService&&/^fr([-_]|$)/i.test(v.lang));
    }
    silenceVoice(){
      clearTimeout(this.captionTimer);
      clearTimeout(this.speechTimer);
      if(this.speaking)window.speechSynthesis?.cancel();
      this.speaking=null;
      const strip=document.getElementById('voiceCaption');
      if(strip){strip.hidden=true;strip.textContent='';}
      this.balance();
    }
    voice(id){
      const text=lines[id];
      if(!text||document.hidden)return;
      this.silenceVoice();
      const strip=document.getElementById('voiceCaption');
      if(this.subtitles&&strip){
        strip.textContent=text;
        strip.hidden=false;
        this.captionTimer=setTimeout(()=>{strip.hidden=true;strip.textContent='';},Math.max(2850,text.length*73));
      }
      if(!this.enabled||!this.voiceVolume||this.paused)return;
      const voice=this.frenchVoice();
      if(!voice||!window.SpeechSynthesisUtterance)return;
      const cue=new SpeechSynthesisUtterance(text);
      cue.lang=voice.lang;cue.voice=voice;cue.volume=this.voiceVolume;
      cue.rate=1.02;cue.pitch=.92;
      cue.onend=cue.onerror=()=>{if(this.speaking===cue){this.speaking=null;this.balance();}};
      clearTimeout(this.speechTimer);
      this.speechTimer=setTimeout(()=>{if(this.speaking===cue)this.silenceVoice();},7500);
      this.speaking=cue;
      this.balance();
      try{window.speechSynthesis.speak(cue);}catch{cue.onerror();}
    }

    route(node){
      if(!this.pan||!this.context.createStereoPanner){
        node.connect(this.fx);
        return;
      }
      const panner=this.context.createStereoPanner();
      panner.pan.value=Math.min(.88,Math.max(-.88,this.pan));
      node.connect(panner);panner.connect(this.fx);
    }
    tone(frequency, duration = .08, type = 'sine', volume = .3, slide = 0, delay = 0) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.context || !this.master) return;
      const now = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(30, frequency), now);
      if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0001, volume), now + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
      oscillator.connect(gain);
      this.route(gain);
      oscillator.start(now);
      oscillator.stop(now + duration + .02);
    }

    noise(duration = .08, volume = .1, delay = 0) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.context || !this.master) return;
      const rate = this.context.sampleRate;
      const buffer = this.context.createBuffer(1, Math.max(1, Math.floor(rate * duration)), rate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain);
      this.route(gain);
      source.start(this.context.currentTime + delay);
    }

    play(name, pan=0) {
      if(name==='boss')this.tension(true);
      if(name==='forge')this.voice('forge');
      if(!this.enabled || !this.fxVolume || document.hidden || (!this.unlocked&&name==='hover'))return;
      this.pan=pan;
      if (name==='hit'||name==='crit'||name==='kill') {
        const now=performance.now();
        if (now < (this.nextImpact || 0)) return;
        this.nextImpact=now+45;
      }
      switch (name) {
        case 'pulse': this.tone(185,.16,'triangle',.15,-100); break;
        case 'hover': this.tone(520, .035, 'sine', .08, 90); break;
        case 'select': this.tone(330, .07, 'triangle', .14, 190); this.tone(660, .08, 'sine', .08, 80, .03); break;
        case 'back': this.tone(300, .09, 'triangle', .1, -100); break;
        case 'forge':
          this.tone(100, .7, 'sawtooth', .16, 340);
          this.tone(220, .5, 'triangle', .13, 660, .15);
          this.noise(.45, .08, .2);
          break;
        case 'shoot': this.tone(240, .035, 'square', .055, 110); break;
        case 'hit': this.tone(120, .045, 'sawtooth', .07, -40); break;
        case 'crit': this.tone(760, .08, 'square', .1, 450); this.noise(.04, .05); break;
        case 'hurt': this.tone(90, .12, 'sawtooth', .16, -35); this.noise(.1, .11); break;
        case 'heal': this.tone(520, .12, 'sine', .1, 260); this.tone(780, .1, 'sine', .08, 160, .07); break;
        case 'dash': this.noise(.08, .08); this.tone(190, .08, 'triangle', .07, 400); break;
        case 'ability': this.tone(180, .2, 'sawtooth', .12, 480); break;
        case 'fusion':
          [110,165,220,330].forEach((f,i) => this.tone(f, .45, 'sawtooth', .12, f * 2.2, i * .035));
          this.noise(.45, .15, .12);
          break;
        case 'kill': this.tone(420, .045, 'triangle', .055, 160); break;
        case 'level': [330,440,660,880].forEach((f,i)=>this.tone(f,.14,'sine',.11,80,i*.07)); break;
        case 'boss': this.tone(65, .8, 'sawtooth', .2, 30); this.noise(.7, .1); break;
        case 'victory': [262,330,392,523,659].forEach((f,i)=>this.tone(f,.42,'triangle',.12,40,i*.11)); break;
        case 'defeat': [220,185,147,110].forEach((f,i)=>this.tone(f,.35,'sawtooth',.11,-30,i*.12)); break;
      }
    }

  }

  LF.audio = new AudioSystem();
})();
