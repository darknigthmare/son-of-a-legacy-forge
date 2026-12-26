import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRuntime, intoRuntime } from './runtime.mjs';

function audioRuntime() {
  const {context, LF} = createRuntime();
  const caption={hidden:true};
  const requests=[], started=[], spoken=[], pans=[];
  const param = () => ({ value:1, setTargetAtTime(v){this.value=v;},
    cancelScheduledValues(){},setValueAtTime(){},exponentialRampToValueAtTime(){} });
  const node = () => ({ connect(){},disconnect(){},gain:param(),pan:param(),
    frequency:param(),Q:param(),start(){started.push(this);},stop(){this.stopped=true;} });
  class AudioContext {
    constructor(){this.currentTime=0;this.state='running';}
    createGain(){return node();}
    createBiquadFilter(){return node();}
    createBufferSource(){return node();}
    createOscillator(){return node();}
    createStereoPanner(){const p=node();pans.push(p);return p;}
    decodeAudioData(bytes){return Promise.resolve(bytes);}
  }
  context.document.getElementById=()=>caption;
  Object.assign(context,{AudioContext,fetch:url=>new Promise(resolve=>requests.push({
    url,done:(ok=true)=>resolve({ok,arrayBuffer:async()=>url})
  })),speechSynthesis:{
    cancel(){},getVoices:()=>[{lang:'fr-FR',localService:false},{lang:'fr-CA',localService:true}],
    speak:cue=>spoken.push(cue)
  },SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}});
  vm.runInContext(readFileSync(new URL('../src/audio.js',import.meta.url),'utf8'),context);
  LF.audio.init();
  return { context, sound:LF.audio, caption, requests, started, spoken, pans };
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('le thème tardif du Berceau ne remplace ni le combat ni le boss',async()=>{
  const {sound,requests,started}=audioRuntime();
  sound.unlock();
  sound.startMusic(0);
  assert.equal(requests.length,2);
  requests[1].done();
  await flush();
  requests[0].done();
  await flush();
  assert.equal(sound.active.key,'embers');
  assert.equal(started.length,1);
  sound.tension(true);
  requests.at(-1).done();
  await flush();
  assert.equal(sound.active.key,'siege');
  assert.equal(started[0].stopped,true);
  assert.equal(sound.active.source.loop,true);
  assert.ok(sound.buffers.size<=2);
  sound.setPaused(true);
  assert.ok(sound.master.gain.value<1);
  sound.setEnabled(false);
  assert.equal(sound.active,null);
  assert.equal(sound.master.gain.value,0);
});

test('la coupure pendant le chargement est définitive tant que le son reste désactivé',async()=>{
  const {sound,requests,started}=audioRuntime();
  sound.unlock();
  sound.setEnabled(false);
  requests[0].done();
  await flush();
  assert.equal(started.length,0);
  sound.setEnabled(true);
  await flush();
  sound.startMusic(4);
  requests.at(-1).done(false);
  await flush();
  assert.equal(sound.active.key,'cradle');
  assert.equal(sound.lastFailure,'depths');
  sound.mix({musicVolume:0});
  assert.equal(sound.active,null);
});

test('narration uniquement locale et sous-titres même sans voix ou sans son',()=>{
  const {context,sound,spoken,caption}=audioRuntime();
  sound.voice('orchard');
  assert.equal(spoken[0].voice.lang,'fr-CA');
  assert.equal(spoken[0].text,caption.textContent);
  sound.setEnabled(false);
  sound.voice('foundry');
  assert.ok(!caption.hidden && caption.textContent.includes('forges'));
  assert.equal(spoken.length,1);
  sound.setEnabled(true);
  context.speechSynthesis.getVoices=()=>[{lang:'fr-FR',localService:false}];
  sound.voice('orchid');
  assert.equal(spoken.length,1);
  assert.ok(!caption.hidden);
  sound.mix({subtitles:false});
  assert.ok(caption.hidden);
  sound.voice('silk');
  assert.ok(caption.hidden);
});

test('les effets panoramiques sont bornés et le curseur zéro coupe la création des sources',()=>{
  const {sound,pans,started}=audioRuntime();
  sound.play('shoot',-2);
  sound.play('shoot',.45);
  assert.deepEqual(pans.map(p=>p.pan.value),[-.88,.45]);
  const count=started.length;
  sound.mix({fxVolume:0});
  sound.play('shoot');
  assert.equal(started.length,count);
});

test('le schéma 4 préserve les volumes nuls et le choix des sous-titres',()=>{
  const runtime=createRuntime();
  const {storage}=runtime.LF;
  storage.load();
  const preferences={voiceVolume:0,fxVolume:50,musicVolume:0,subtitles:false};
  Object.assign(storage.data.settings,intoRuntime(runtime,preferences));
  assert.equal(storage.save(),true);
  storage.load();
  for(const [key,value] of Object.entries(preferences))assert.equal(storage.data.settings[key],value);
});
