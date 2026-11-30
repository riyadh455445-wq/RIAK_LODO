(()=>{
const $=s=>document.querySelector(s);
const colors=['red','green','yellow','blue'], names=['اللاعب الأول','اللاعب الثاني','اللاعب الثالث','اللاعب الرابع'];
const TRACK_LEN=104,LANE_LEN=7,FINISH_POS=TRACK_LEN+LANE_LEN;
const starts=[0,26,52,78], safe=[0,13,26,39,52,65,78,91], public=[19,45,71,97];
const homes=[[[1,1],[1,4],[4,1],[4,4]],[[1,10],[1,13],[4,10],[4,13]],[[10,10],[10,13],[13,10],[13,13]],[[10,1],[10,4],[13,1],[13,4]]];
const colorLabels={red:'الأحمر',green:'الأخضر',yellow:'الأصفر',blue:'الأزرق'};
const finishCoords=[[22,22],[78,22],[78,78],[22,78]];
const finishClusterOffsets=[[-5.5,-5.5],[5.5,-5.5],[-5.5,5.5],[5.5,5.5]];
const arenaPalaceCenters=[[10.0,10.0],[90.0,10.0],[90.0,90.0],[10.0,90.0]];
const arenaSlotOffsets=[[-3.3,-3.3],[3.3,-3.3],[-3.3,3.3],[3.3,3.3]];
const arenaPathXY=(()=>{
  // RIAK TECHNOLOGICAL MAZE — Orthogonal Parallel Serpentine Circuit (26 nodes/quadrant, 104 total, 90° symmetry)
  const q0=[
    [21.4,16.6],[22.4,10.4],[22.4,4.5],[28.2,4.5],[34.0,4.5],[39.8,4.5],[45.6,4.5],
    [45.6,10.5],[39.5,10.5],[33.4,10.5],[33.4,16.5],[33.4,22.5],[39.2,22.5],[45.0,22.5],
    [45.0,28.4],[51.1,28.4],[57.2,28.4],[57.2,22.4],[57.2,16.4],[57.2,10.4],[57.2,4.5],
    [63.0,4.5],[68.8,4.5],[74.6,4.5],[77.6,9.8],[78.6,16.6]
  ];
  const rot90=([x,y])=>[Math.round((100-y)*100)/100,Math.round(x*100)/100];
  const s1=q0.map(rot90),s2=s1.map(rot90),s3=s2.map(rot90);
  return [...q0,...s1,...s2,...s3];
})();
const arenaLaneXY=(()=>{
  const base=[[22.0,22.0],[25.1,25.1],[28.2,28.2],[31.3,31.3],[34.4,34.4],[37.5,37.5],[40.6,40.6]];
  const rot90=([x,y])=>[Math.round((100-y)*100)/100,Math.round(x*100)/100];
  const l0=base,l1=l0.map(rot90),l2=l1.map(rot90),l3=l2.map(rot90);
  return [l0,l1,l2,l3];
})();
const path=arenaPathXY.map(p=>p.slice());
const lanes=arenaLaneXY.map(l=>l.map(p=>p.slice()));
const rankMedals=['🥇','🥈','🥉','🏅'];
const rankTitles=['المركز الأول','المركز الثاني','المركز الثالث','المركز الرابع'];

let players=[],turn=0,die=null,currentRoll=null,lastResolvedRoll=null,rolling=false,diceRolling=false,finished=[];
let sound=true,volume=0.8,music=true,musicVolume=0.45,musicOrder='sequential',vibration=true;
let gameMode='vs-ai',humanCount=1,passPlayerCount=4,botDifficulty='hard';
let sixStreak=[0,0,0,0],autoReleasedFirstSix=[false,false,false,false],royalCell=[null,null,null,null],royalPiece=[null,null,null,null],pendingRoyal=null,skipRoyalSixCount=false;
let pathCellEls=[],laneCellEls=[[],[],[],[]];
let matchTurns=0,matchGen=0,matchId='m0',matchResultRecorded=false,lastEmoji=['👋','👋','👋','👋'];
let currentScreen='home',paused=false,pauseConfirmAction=null,activeDiceAnim=null,lastDiceFlight=null;
let pendingMove=null,achievementToastTimer=null,resolvingWait=false;
let renderedPieceEls=[];
let profileEditorMode=null,profileEditorTargetId=null,profileEditorAvatarId='crown-king';
const recordedMatchIds=new Set();
const pausableTimers=[];

/* --- Polyphonic Audio & Independent Music System --- */
const SFX={
  win:'./assets/audio/win.m4a',
  finish:'./assets/audio/finish.m4a',
  returnBase:'./assets/audio/return-base.m4a',
  capture:'./assets/audio/capture.m4a',
  release:'./assets/audio/release.m4a',
  bonus1:'./assets/audio/bonus/bonus-01.m4a',
  bonus2:'./assets/audio/bonus/bonus-02.m4a',
  bonus3:'./assets/audio/bonus/bonus-03.m4a'
};
const SFX_META={
  release:{file:'assets/audio/release.m4a',role:'إخراج حجر من القاعدة'},
  capture:{file:'assets/audio/capture.m4a',role:'أكل خصم وإسقاطه'},
  returnBase:{file:'assets/audio/return-base.m4a',role:'إرجاع حجر للقاعدة (أكل أو مخالفة 6)'},
  finish:{file:'assets/audio/finish.m4a',role:'وصول حجر إلى بر الأمان'},
  win:{file:'assets/audio/win.m4a',role:'احتفال الفوز بالمركز الأول'},
  bonus1:{file:'assets/audio/bonus/bonus-01.m4a',role:'نغمة مكافأة/امتياز قصيرة 1'},
  bonus2:{file:'assets/audio/bonus/bonus-02.m4a',role:'نغمة مكافأة/حماية ملكية قصيرة 2'},
  bonus3:{file:'assets/audio/bonus/bonus-03.m4a',role:'احتفال تكميلي وإنهاء المسار 3'}
};
const SFX_EVENT_POOLS={
  release:['release','bonus1','bonus2'],
  capture:['capture','returnBase'],
  penaltyReturn:['returnBase'],
  finish:['finish','bonus2','bonus1'],
  winFirst:['win','bonus3'],
  winFinish:['bonus3','finish'],
  royalGrant:['bonus1','bonus2'],
  royalAction:['bonus2','bonus1']
};
const SYNTH_EVENT_POOLS={
  step:[494,554,622,659],
  freeze:['crystalA','crystalB','crystalC'],
  diceStart:['rollA','rollB','rollC'],
  diceTick:[295,328,358,386,415],
  diceResult:['sine','triangle','bell'],
  uiClick:[590,635,680]
};
const sfxStatus={};
const rawSfxBytes={};
const sfxBuffers={};
const activeHtmlSfx=new Set();
const activeBufferSources=new Set();
const pendingSfxTimers=new Set();
let audioCtx=null,sfxGainNode=null,audioUnlocked=false;
let splashTimer=null;
let sfxRollSeq=0;

const SfxDirector={
  bags:{},
  lastPicked:{},
  counts:{},
  history:[],
  bagHistory:{},
  recentTokens:[],
  recentTokenSet:new Set(),
  lastEventAt:{},
  lastClipAt:{},
  stats:{
    totalRequests:0,
    totalPlayed:0,
    dedupedCount:0,
    overlapClearedCount:0,
    maxConcurrentM4a:0,
    bagRefills:0
  }
};

function shuffleBagCopy(items){
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const tmp=copy[i];copy[i]=copy[j];copy[j]=tmp;
  }
  return copy;
}

function pickFromSfxBag(bagId,pool){
  if(!Array.isArray(pool)||!pool.length)return null;
  if(pool.length===1){
    const solo=pool[0];
    SfxDirector.lastPicked[bagId]=solo;
    if(!SfxDirector.counts[bagId])SfxDirector.counts[bagId]={};
    SfxDirector.counts[bagId][solo]=(SfxDirector.counts[bagId][solo]||0)+1;
    if(!SfxDirector.bagHistory[bagId])SfxDirector.bagHistory[bagId]=[];
    SfxDirector.bagHistory[bagId].push(solo);
    if(SfxDirector.bagHistory[bagId].length>80)SfxDirector.bagHistory[bagId].shift();
    return solo;
  }
  let bag=SfxDirector.bags[bagId];
  const last=SfxDirector.lastPicked[bagId];
  if(!bag||bag.length===0){
    bag=shuffleBagCopy(pool);
    SfxDirector.stats.bagRefills++;
    if(last!==undefined&&bag[0]===last){
      const swapCandidates=[];
      for(let i=1;i<bag.length;i++){if(bag[i]!==last)swapCandidates.push(i);}
      if(swapCandidates.length){
        const swapIdx=swapCandidates[Math.floor(Math.random()*swapCandidates.length)];
        const tmp=bag[0];bag[0]=bag[swapIdx];bag[swapIdx]=tmp;
      }
    }
    SfxDirector.bags[bagId]=bag;
  }
  let chosen=bag.shift();
  if(last!==undefined&&chosen===last&&bag.length>0){
    const altIdx=bag.findIndex(item=>item!==last);
    if(altIdx>=0){
      const tmp=chosen;chosen=bag[altIdx];bag[altIdx]=tmp;
    }
  }
  SfxDirector.lastPicked[bagId]=chosen;
  if(!SfxDirector.counts[bagId])SfxDirector.counts[bagId]={};
  SfxDirector.counts[bagId][chosen]=(SfxDirector.counts[bagId][chosen]||0)+1;
  if(!SfxDirector.bagHistory[bagId])SfxDirector.bagHistory[bagId]=[];
  SfxDirector.bagHistory[bagId].push(chosen);
  if(SfxDirector.bagHistory[bagId].length>80)SfxDirector.bagHistory[bagId].shift();
  return chosen;
}

function recordSfxEventPlay(eventName,clipKey){
  SfxDirector.stats.totalPlayed++;
  SfxDirector.history.push({event:eventName,clip:clipKey,t:Date.now()});
  if(SfxDirector.history.length>150)SfxDirector.history.shift();
}

function shouldDedupeSfx(eventName,opts={}){
  const now=Date.now();
  if(opts.eventId){
    const token=`${eventName}|${opts.eventId}`;
    if(SfxDirector.recentTokenSet.has(token)){
      SfxDirector.stats.dedupedCount++;
      return 'duplicate_event_id';
    }
    SfxDirector.recentTokenSet.add(token);
    SfxDirector.recentTokens.push(token);
    if(SfxDirector.recentTokens.length>96){
      const oldest=SfxDirector.recentTokens.shift();
      SfxDirector.recentTokenSet.delete(oldest);
    }
    SfxDirector.lastEventAt[eventName]=now;
    return null;
  }
  const winMs=Number(opts.dedupWindowMs)||0;
  if(winMs>0){
    const prevAt=SfxDirector.lastEventAt[eventName]||0;
    if(now-prevAt<winMs){
      SfxDirector.stats.dedupedCount++;
      return 'cooldown_dedup';
    }
  }
  SfxDirector.lastEventAt[eventName]=now;
  return null;
}

function getSfxDiversityReport(){
  const m4aUsedKeys=new Set();
  Object.keys(SFX_EVENT_POOLS).forEach(ev=>{
    const counts=SfxDirector.counts[ev]||{};
    Object.keys(counts).forEach(k=>{if(counts[k]>0)m4aUsedKeys.add(k);});
  });
  return {
    pools:Object.fromEntries(Object.entries(SFX_EVENT_POOLS).map(([k,v])=>[k,v.slice()])),
    synthPools:Object.fromEntries(Object.entries(SYNTH_EVENT_POOLS).map(([k,v])=>[k,v.slice()])),
    meta:Object.fromEntries(Object.entries(SFX_META).map(([k,v])=>[k,{...v}])),
    counts:JSON.parse(JSON.stringify(SfxDirector.counts)),
    bagHistory:JSON.parse(JSON.stringify(SfxDirector.bagHistory)),
    recentHistory:SfxDirector.history.slice(-30),
    m4aUsedKeys:Array.from(m4aUsedKeys),
    stats:{...SfxDirector.stats,currentConcurrentM4a:activeBufferSources.size+activeHtmlSfx.size}
  };
}

function hasVibrationSupport(){return typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';}
function triggerVibrate(pattern){if(vibration&&hasVibrationSupport()){try{navigator.vibrate(pattern);}catch(e){}}}

function ensureAudioCtx(){
  try{
    const Ctx=typeof AudioContext!=='undefined'?AudioContext:(typeof webkitAudioContext!=='undefined'?webkitAudioContext:null);
    if(!Ctx)return null;
    if(!audioCtx){
      audioCtx=new Ctx();
      if(typeof audioCtx.createGain==='function'){
        sfxGainNode=audioCtx.createGain();
        sfxGainNode.gain.value=sound?Math.max(0,Math.min(1,volume)):0;
        sfxGainNode.connect(audioCtx.destination);
      }
    }
    if(audioCtx.state==='suspended'&&typeof audioCtx.resume==='function'){
      audioCtx.resume().catch(()=>{});
    }
    return audioCtx;
  }catch(e){return null;}
}

function syncAudioGains(){
  const ctx=audioCtx;
  if(ctx&&sfxGainNode&&sfxGainNode.gain){
    const now=ctx.currentTime||0;
    const sg=sound?Math.max(0,Math.min(1,volume)):0;
    if(typeof sfxGainNode.gain.setTargetAtTime==='function')sfxGainNode.gain.setTargetAtTime(sg,now,0.02);
    else sfxGainNode.gain.value=sg;
  }
  if(typeof MusicManager!=='undefined')MusicManager.syncVolume();
}

function decodeBufferCompat(ctx,arrBuf){
  return new Promise((resolve,reject)=>{
    try{
      const copy=arrBuf.slice(0);
      const p=ctx.decodeAudioData(copy,resolve,reject);
      if(p&&typeof p.then==='function')p.then(resolve,reject);
    }catch(err){reject(err);}
  });
}

async function decodeSfxKey(key){
  const ctx=ensureAudioCtx();
  if(sfxBuffers[key]){
    sfxStatus[key]={...(sfxStatus[key]||{}),decoded:true,duration:sfxBuffers[key].duration,error:null};
    return sfxBuffers[key];
  }
  if(!ctx||!rawSfxBytes[key])return null;
  try{
    const decoded=await decodeBufferCompat(ctx,rawSfxBytes[key]);
    sfxBuffers[key]=decoded;
    sfxStatus[key]={...(sfxStatus[key]||{}),decoded:true,duration:decoded.duration,error:null};
    return decoded;
  }catch(err){
    sfxStatus[key]={...(sfxStatus[key]||{}),decoded:false,error:String(err)};
    return null;
  }
}

function preloadAllSfx(){
  if(typeof fetch!=='function')return Promise.resolve();
  return Promise.all(Object.entries(SFX).map(async([key,url])=>{
    const prev=sfxStatus[key]||{};
    sfxStatus[key]={url,fetched:!!rawSfxBytes[key],decoded:!!sfxBuffers[key],duration:sfxBuffers[key]?sfxBuffers[key].duration:(prev.duration||0),bytes:rawSfxBytes[key]?rawSfxBytes[key].byteLength:(prev.bytes||0),error:null};
    try{
      if(!rawSfxBytes[key]){
        const res=await fetch(url);
        if(!res||!res.ok)throw new Error(`HTTP ${res?res.status:'ERR'}`);
        const buf=await res.arrayBuffer();
        rawSfxBytes[key]=buf;
        sfxStatus[key].fetched=true;
        sfxStatus[key].bytes=buf.byteLength;
      }
      if(audioUnlocked||audioCtx){
        await decodeSfxKey(key);
      }
    }catch(err){
      sfxStatus[key].error=String(err);
    }
  }));
}

function unlockAudioOnGesture(){
  audioUnlocked=true;
  const ctx=ensureAudioCtx();
  if(ctx){
    Object.keys(rawSfxBytes).forEach(k=>{if(!sfxBuffers[k])decodeSfxKey(k);});
  }
  syncAudioGains();
  MusicManager.onUserGesture();
}

function playSynthTone(freq,dur,gainVal=0.06,type='triangle',delaySec=0,endFreq=null){
  if(!sound||volume<=0)return;
  const ctx=ensureAudioCtx();if(!ctx||!sfxGainNode)return;
  try{
    const now=(ctx.currentTime||0)+Math.max(0,delaySec);
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    const peak=Math.max(0.001,gainVal);
    osc.type=type;
    osc.frequency.setValueAtTime(freq,now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60,endFreq||freq*0.65),now+dur);
    gain.gain.setValueAtTime(0.0001,now);
    gain.gain.linearRampToValueAtTime(peak,now+0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+dur);
    osc.connect(gain);gain.connect(sfxGainNode);
    osc.start(now);osc.stop(now+dur+0.02);
  }catch(e){}
}

function playDiceRollStart(opts={}){
  SfxDirector.stats.totalRequests++;
  if(shouldDedupeSfx('diceStart',opts))return null;
  const variant=pickFromSfxBag('diceStart',SYNTH_EVENT_POOLS.diceStart);
  if(variant==='rollA'){playSynthTone(240,0.06,0.07,'triangle',0,150);playSynthTone(360,0.055,0.05,'sine',0.05,230);}
  else if(variant==='rollB'){playSynthTone(265,0.055,0.068,'sine',0,175);playSynthTone(410,0.05,0.048,'triangle',0.045,255);}
  else{playSynthTone(220,0.065,0.07,'triangle',0,145);playSynthTone(330,0.055,0.05,'sine',0.05,215);}
  recordSfxEventPlay('diceStart',variant);
  return variant;
}
function playDiceTick(){
  const freq=pickFromSfxBag('diceTick',SYNTH_EVENT_POOLS.diceTick);
  playSynthTone(freq||340,0.045,0.062,'triangle');
  recordSfxEventPlay('diceTick',freq);
  return freq;
}
function playDiceResult(n,opts={}){
  SfxDirector.stats.totalRequests++;
  if(shouldDedupeSfx('diceResult',opts))return null;
  const variant=pickFromSfxBag('diceResult',SYNTH_EVENT_POOLS.diceResult);
  const base=370+(Number(n)||1)*38;
  if(variant==='sine'){
    playSynthTone(base,0.11,0.09,'sine',0,base*1.12);
    if(n===6)playSynthTone(base*1.5,0.16,0.08,'triangle',0.07,base*1.6);
  }else if(variant==='triangle'){
    playSynthTone(base*1.03,0.10,0.085,'triangle',0,base*1.16);
    if(n===6)playSynthTone(base*1.5,0.15,0.08,'sine',0.065,base*1.64);
  }else{
    playSynthTone(base*0.97,0.12,0.082,'sine',0,base*1.14);
    playSynthTone(base*1.25,0.09,0.04,'triangle',0.03,base*1.32);
    if(n===6)playSynthTone(base*1.5,0.16,0.085,'sine',0.075,base*1.65);
  }
  recordSfxEventPlay('diceResult',variant);
  return variant;
}
function playStepTick(opts={}){
  SfxDirector.stats.totalRequests++;
  if(shouldDedupeSfx('step',opts))return null;
  const freq=pickFromSfxBag('step',SYNTH_EVENT_POOLS.step);
  playSynthTone(freq||530,0.045,0.052,'sine',0,Math.round((freq||530)*0.74));
  recordSfxEventPlay('step',freq);
  return freq;
}
function playFreezeSfx(opts={}){
  SfxDirector.stats.totalRequests++;
  if(shouldDedupeSfx('freeze',{dedupWindowMs:70,...opts}))return null;
  const variant=pickFromSfxBag('freeze',SYNTH_EVENT_POOLS.freeze);
  if(variant==='crystalA'){
    playSynthTone(880,0.14,0.07,'sine',0,440);
    playSynthTone(660,0.18,0.06,'triangle',0.06,290);
  }else if(variant==='crystalB'){
    playSynthTone(988,0.13,0.068,'sine',0,520);
    playSynthTone(740,0.17,0.058,'triangle',0.055,330);
  }else{
    playSynthTone(830,0.15,0.07,'sine',0,410);
    playSynthTone(587,0.18,0.06,'triangle',0.065,270);
  }
  recordSfxEventPlay('freeze',variant);
  return variant;
}
function playUiClick(opts={}){
  SfxDirector.stats.totalRequests++;
  if(shouldDedupeSfx('uiClick',{dedupWindowMs:40,...opts}))return null;
  const freq=pickFromSfxBag('uiClick',SYNTH_EVENT_POOLS.uiClick);
  playSynthTone(freq||620,0.04,0.045,'sine',0,Math.round((freq||620)*0.74));
  recordSfxEventPlay('uiClick',freq);
  return freq;
}

function clearPendingSfxTimers(){
  pendingSfxTimers.forEach(id=>clearTimeout(id));
  pendingSfxTimers.clear();
}
function stopEventM4aSfx(){
  const hadActive=activeBufferSources.size+activeHtmlSfx.size+pendingSfxTimers.size;
  if(hadActive>0)SfxDirector.stats.overlapClearedCount++;
  clearPendingSfxTimers();
  activeBufferSources.forEach(src=>{try{src.stop();}catch(e){}});
  activeBufferSources.clear();
  activeHtmlSfx.forEach(a=>{try{a.pause();a.currentTime=0;}catch(e){}});
  activeHtmlSfx.clear();
}
function stopSfx(){
  stopEventM4aSfx();
}
function pauseSfx(){
  activeHtmlSfx.forEach(a=>{try{if(!a.paused)a.pause();}catch(e){}});
  syncAudioGains();
}
function resumeSfx(){
  if(!sound)return;
  activeHtmlSfx.forEach(a=>{try{if(a.paused){const p=a.play();if(p&&p.catch)p.catch(()=>{});}}catch(e){}});
  syncAudioGains();
}

function trackM4aConcurrency(){
  const count=activeBufferSources.size+activeHtmlSfx.size;
  if(count>SfxDirector.stats.maxConcurrentM4a)SfxDirector.stats.maxConcurrentM4a=count;
}

function playHtmlSfxClip(src){
  if(!sound||volume<=0||typeof Audio==='undefined')return;
  try{
    const audio=new Audio(src);
    audio.preload='auto';
    audio.volume=Math.max(0,Math.min(1,volume));
    activeHtmlSfx.add(audio);
    trackM4aConcurrency();
    const cleanup=()=>{
      audio.onended=null;audio.onerror=null;
      activeHtmlSfx.delete(audio);
    };
    audio.onended=cleanup;audio.onerror=cleanup;
    if(!paused){
      const p=audio.play();
      if(p&&typeof p.catch==='function')p.catch(cleanup);
    }
  }catch(e){}
}

function playSfx(key,delaySec=0){
  if(!sound||volume<=0||!SFX[key])return;
  const ctx=ensureAudioCtx();
  const buf=sfxBuffers[key];
  if(ctx&&buf&&sfxGainNode){
    try{
      syncAudioGains();
      const src=ctx.createBufferSource();
      src.buffer=buf;
      src.connect(sfxGainNode);
      activeBufferSources.add(src);
      trackM4aConcurrency();
      src.onended=()=>activeBufferSources.delete(src);
      src.start((ctx.currentTime||0)+Math.max(0,delaySec));
      return;
    }catch(e){}
  }
  if(rawSfxBytes[key]&&ctx&&!buf){
    decodeSfxKey(key).catch(()=>{});
  }
  if(delaySec>0){
    const tid=setTimeout(()=>{
      pendingSfxTimers.delete(tid);
      if(sound&&!paused)playHtmlSfxClip(SFX[key]);
    },Math.round(delaySec*1000));
    pendingSfxTimers.add(tid);
  }else{
    playHtmlSfxClip(SFX[key]);
  }
}

function playEventSfx(eventName,opts={}){
  const pool=SFX_EVENT_POOLS[eventName];
  if(!pool||!pool.length)return {played:false,clip:null,reason:'unknown_event'};
  SfxDirector.stats.totalRequests++;
  const dedupReason=shouldDedupeSfx(eventName,opts);
  if(dedupReason)return {played:false,clip:null,reason:dedupReason};
  const clipKey=pickFromSfxBag(eventName,pool);
  if(!clipKey||!SFX[clipKey])return {played:false,clip:null,reason:'missing_clip'};
  if(opts.exclusive!==false)stopEventM4aSfx();
  playSfx(clipKey,opts.delaySec||0);
  recordSfxEventPlay(eventName,clipKey);
  return {played:true,clip:clipKey,event:eventName,reason:null};
}

/* --- Unified App-Wide 23-Track Offline Algerian Music Manager --- */
const MUSIC_LIBRARY=[
  {id:'5edd58b6',title:'Amine TGV - Daga Daga',format:'m4a',duration:175.71,src:'./public/assets/aistudio/AMINE_TGV_DAGA_DAGA_CAN2019_M4A_128K__5edd58b6.m4a'},
  {id:'d4ead452',title:'Algeria Mamamia',format:'m4a',duration:204.94,src:'./public/assets/aistudio/Algeria_Mamamia___Lylyne_-_Arwa_-_Ghizlene_-_Tasnime____________________M4A_128K__d4ead452.m4a'},
  {id:'aafbce2d',title:'Bilal Milano - Chey Kbir Ya Omri',format:'m4a',duration:254.19,src:'./public/assets/aistudio/Bilal_Milano_2017_-_Chey_kbir_ya_omri_______________-_________________M4A_128K__aafbce2d.m4a'},
  {id:'6393dcc7',title:'Cheb Malik',format:'m4a',duration:288.97,src:'./public/assets/aistudio/Cheb_Malik_________________________________________________________________M4A_128K__6393dcc7.m4a'},
  {id:'762c3350',title:'Cheb Sofiane Asla - Coupe D Afrique Wella Makanch',format:'m4a',duration:336.23,src:'./public/assets/aistudio/Cheb_Sofiane_Asla_-_Coupe_D_Afrique_Wella_Makanch_avec_Mehdi_Lil-G___Dahman_Raval_Officiel_Studio_31_M4A_128K__762c3350.m4a'},
  {id:'2242d1c0',title:'Cheba Dalia ft. Houari El Galb - Rana Jayine Bresil',format:'m4a',duration:340.15,src:'./public/assets/aistudio/Cheba_Dalia_Feat_Houari_El_Galb___Rio_de_Janeiro___Rana_Jayine_Br_sil_2014_M4A_128K__2242d1c0.m4a'},
  {id:'c8936aa4',title:'DJAM - El Baloun Ydour El Khadraoui',format:'m4a',duration:232.29,src:'./public/assets/aistudio/DJAM_-_El_Baloun_Ydour_-_ElKhadraoui___Sofican_M4A_128K__c8936aa4.m4a'},
  {id:'44dd1c47',title:'El Matador - Les Zhommes',format:'m4a',duration:170.78,src:'./public/assets/aistudio/El_Matador_-_Les_Zhommes__Clip_Officiel__M4A_128K__44dd1c47.m4a'},
  {id:'75adef06',title:'Fethi Manar & Amine La Colombe - CAN 2019',format:'m4a',duration:236.94,src:'./public/assets/aistudio/FETHI_MANAR_ET_AMINE_LA_COLOMBE__quipe_nationale____CAN_2019_______________-___________M4A_128K__75adef06.m4a'},
  {id:'429d27fd',title:'Fouzi Torino - Ouled Chouhada',format:'m4a',duration:221.26,src:'./public/assets/aistudio/FOUZI_TORINO_-_Ouled_Chouhada__________________Chabaka_Net_Prod__M4A_128K__429d27fd.m4a'},
  {id:'67f2df63',title:'Faycel Sghir ft. Djalil Palermo - Zyada Fina Ya Lkhadra',format:'m4a',duration:261.64,src:'./public/assets/aistudio/Faycel_Sghir_Ft._Djalil_Palermo_-_Zyada_fina_Ya_Lkhadra__Music_Video___2019_________________________M4A_128K__67f2df63.m4a'},
  {id:'f63e2bd1',title:'Houari Dauphin - Manech Mlah Ya Bounedjah',format:'m4a',duration:211.86,src:'./public/assets/aistudio/HOUARI_DAUPHIN_-_MANECH_MLAH_YA_BOUNEDJAH____________________________________M4A_128K__f63e2bd1.m4a'},
  {id:'14a0227f',title:'Houari El Galb - Kahloucha Rahi Jatte',format:'m4a',duration:256.81,src:'./public/assets/aistudio/HOUARI_EL_GALB____KAHLOUCHA_RAHI_JATTE-______________________________nouvelle_version__M4A_128K__14a0227f.m4a'},
  {id:'1acbb5bf',title:'Hichem Smati ft. Cheb Wahid & Bilal Milano - Lkhedra Waara',format:'m4a',duration:151.42,src:'./public/assets/aistudio/Hichem_Smati_Ft_Cheb_Wahid___Bilal_Milano_-_Lkhedra_Waara__vid_o_officiel_2019_____________M4A_128K__1acbb5bf.m4a'},
  {id:'8140de26',title:'Meriem Halim - M3ana Rabi',format:'m4a',duration:173.85,src:'./public/assets/aistudio/MERIEM_HALIM___M3ana_Rabi_-__quipe_nationale___________________________________M4A_128K__8140de26.m4a'},
  {id:'aed56fbb',title:'Mazi - Yaatikoum Essaha',format:'m4a',duration:235.06,src:'./public/assets/aistudio/Mazi_-_Yaatikoum_Essaha__Can_2019_______2019______-____________________________M4A_128K__aed56fbb.m4a'},
  {id:'61c141fc',title:'Tarek El Kolei - Tiki Taka',format:'m4a',duration:238.38,src:'./public/assets/aistudio/TIKI_TAKA___Clip_Officiel___-_TAREK_EL_KOLEI_-________________-_________________-_______________M4A_128K__61c141fc.m4a'},
  {id:'7176dbcc',title:'Wled Haja Maghnia - Njibouha Njibouha',format:'m4a',duration:226.26,src:'./public/assets/aistudio/Wled_Haja_Maghnia_-_Njibouha_Njibouha____________________-_______________M4A_128K__7176dbcc.m4a'},
  {id:'9be63ac5',title:'شامبيوني',format:'m4a',duration:246.58,src:'./public/assets/aistudio/_________M4A_128K__9be63ac5.m4a'},
  {id:'488b3755',title:'حنا ديما فور',format:'m4a',duration:189.50,src:'./public/assets/aistudio/______________________________2022________________7na_dima_fort_____________________________M4A_1_488b3755.m4a'},
  {id:'b0823006',title:'زوج بزوج دخلو',format:'m4a',duration:252.89,src:'./public/assets/aistudio/_____________________________________M4A_128K__b0823006.m4a'},
  {id:'7249a08d',title:'نسمع قسما الدمعة في عينيا',format:'m4a',duration:234.10,src:'./public/assets/aistudio/___________________________________________________________________can_2019_M4A_128K__7249a08d.m4a'},
  {id:'6c564b24',title:'Fouaz La Class - المنتخب الوطني',format:'m4a',duration:374.68,src:'./public/assets/aistudio/_________________________________________fouaz_la_class_-_clip_oficial_____M4A_128K__6c564b24.m4a'}
];

const MusicManager=(()=>{
  let audio=null;
  let currentIndex=0;
  let loadedIndex=-1;
  let shuffleBag=[];
  let waitingForGesture=false;
  let consecutiveErrors=0;
  let playSeq=0;
  let hasStartedInitial=false;
  const errors=[];
  const playedIndices=[];

  function clampVol(v){return Math.max(0,Math.min(1,Number(v)||0));}

  function mediaErrorLabel(a){
    const code=a&&a.error?a.error.code:0;
    const map={1:'MEDIA_ERR_ABORTED',2:'MEDIA_ERR_NETWORK',3:'MEDIA_ERR_DECODE',4:'MEDIA_ERR_SRC_NOT_SUPPORTED'};
    return map[code]||(a&&a.error&&a.error.message)||'MEDIA_ERROR';
  }

  function recordError(idx,reason){
    const tr=MUSIC_LIBRARY[idx];
    if(!tr)return;
    errors.push({index:idx,id:tr.id,title:tr.title,src:tr.src,reason:String(reason||'Unknown error')});
    if(errors.length>56)errors.shift();
  }

  function refillShuffleBag(excludeIdx){
    const pool=[];
    for(let i=0;i<MUSIC_LIBRARY.length;i++){
      if(i!==excludeIdx)pool.push(i);
    }
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    shuffleBag=pool;
  }

  function pickNextIndex(){
    const total=MUSIC_LIBRARY.length;
    if(total<=1)return 0;
    if(musicOrder==='shuffle'){
      if(!shuffleBag.length)refillShuffleBag(currentIndex);
      let nextIdx=shuffleBag.pop();
      if(nextIdx===currentIndex){
        if(!shuffleBag.length)refillShuffleBag(currentIndex);
        nextIdx=shuffleBag.pop();
      }
      return Number.isInteger(nextIdx)?nextIdx:((currentIndex+1)%total);
    }
    return (currentIndex+1)%total;
  }

  function ensureAudio(){
    if(audio)return audio;
    if(typeof Audio==='undefined')return null;
    audio=new Audio();
    audio.preload='metadata';
    audio.loop=false;
    audio.volume=music?clampVol(musicVolume):0;
    audio.addEventListener('ended',()=>{
      if(!music||(typeof document!=='undefined'&&document.hidden))return;
      next(true);
    });
    audio.addEventListener('playing',()=>{
      consecutiveErrors=0;
      waitingForGesture=false;
      if(!playedIndices.includes(currentIndex))playedIndices.push(currentIndex);
    });
    audio.addEventListener('error',()=>{
      if(loadedIndex!==currentIndex)return;
      recordError(currentIndex,mediaErrorLabel(audio));
      consecutiveErrors++;
      if(music&&consecutiveErrors<MUSIC_LIBRARY.length){
        next(true);
      }
    });
    return audio;
  }

  function syncVolume(){
    if(!audio)return;
    audio.volume=music?clampVol(musicVolume):0;
  }

  function attemptPlay(seq){
    const a=ensureAudio();
    if(!a||!music||(typeof document!=='undefined'&&document.hidden))return Promise.resolve(false);
    syncVolume();
    try{
      const p=a.play();
      if(p&&typeof p.then==='function'){
        return p.then(()=>{
          if(seq!==playSeq)return false;
          waitingForGesture=false;
          consecutiveErrors=0;
          return true;
        }).catch(err=>{
          if(seq!==playSeq)return false;
          const name=err&&err.name?err.name:'';
          const msgTxt=err&&err.message?err.message:'';
          if(name==='NotAllowedError'||/user didn't interact|autoplay|gesture/i.test(msgTxt)){
            waitingForGesture=true;
            return false;
          }
          if(name==='AbortError')return false;
          recordError(currentIndex,msgTxt||name||'PLAY_REJECTED');
          consecutiveErrors++;
          if(music&&consecutiveErrors<MUSIC_LIBRARY.length){
            next(true);
          }
          return false;
        });
      }
      waitingForGesture=false;
      return Promise.resolve(true);
    }catch(err){
      recordError(currentIndex,err&&err.message?err.message:String(err));
      return Promise.resolve(false);
    }
  }

  function loadAndPlay(idx,forceReload=false){
    const total=MUSIC_LIBRARY.length;
    if(!total)return Promise.resolve(false);
    const targetIdx=((idx%total)+total)%total;
    const a=ensureAudio();
    currentIndex=targetIdx;
    if(!a)return Promise.resolve(false);
    if(forceReload||loadedIndex!==targetIdx){
      playSeq++;
      const seq=playSeq;
      try{if(!a.paused)a.pause();}catch(e){}
      loadedIndex=targetIdx;
      a.src=MUSIC_LIBRARY[targetIdx].src;
      if(typeof a.load==='function')a.load();
      return music?attemptPlay(seq):Promise.resolve(false);
    }
    syncVolume();
    if(music&&a.paused){
      playSeq++;
      return attemptPlay(playSeq);
    }
    return Promise.resolve(!a.paused);
  }

  function start(){
    if(!music)return Promise.resolve(false);
    if(!hasStartedInitial){
      hasStartedInitial=true;
      const initialIdx=musicOrder==='shuffle'?Math.floor(Math.random()*MUSIC_LIBRARY.length):0;
      return loadAndPlay(initialIdx,true);
    }
    return ensureActive();
  }

  function ensureActive(){
    if(!music)return Promise.resolve(false);
    if(typeof document!=='undefined'&&document.hidden)return Promise.resolve(false);
    const a=ensureAudio();
    if(!a)return Promise.resolve(false);
    syncVolume();
    if(loadedIndex<0)return start();
    // Do NOT restart or reset currentTime when navigating across screens!
    if(!a.paused)return Promise.resolve(true);
    if(waitingForGesture)return Promise.resolve(false);
    playSeq++;
    return attemptPlay(playSeq);
  }

  function pausePlayback(){
    waitingForGesture=false;
    if(audio&&!audio.paused){
      try{audio.pause();}catch(e){}
    }
  }

  function next(force=false){
    if(!force&&!music)return Promise.resolve(false);
    const nextIdx=pickNextIndex();
    return loadAndPlay(nextIdx,true);
  }

  function onUserGesture(){
    if(!music)return;
    if(typeof document!=='undefined'&&document.hidden)return;
    const a=ensureAudio();
    if(!a)return;
    if(loadedIndex<0){
      start();
      return;
    }
    if(a.paused||waitingForGesture){
      waitingForGesture=false;
      playSeq++;
      attemptPlay(playSeq);
    }
  }

  function setEnabled(enabled){
    music=!!enabled;
    syncVolume();
    if(!music){
      pausePlayback();
    }else{
      waitingForGesture=false;
      ensureActive();
    }
  }

  function setVolume(v){
    musicVolume=clampVol(v);
    syncVolume();
  }

  function setOrder(order){
    const nextOrder=order==='shuffle'?'shuffle':'sequential';
    if(musicOrder===nextOrder)return;
    musicOrder=nextOrder;
    if(nextOrder==='shuffle')refillShuffleBag(currentIndex);
    else shuffleBag=[];
  }

  function onVisibilityChange(isHidden){
    if(isHidden){
      if(audio&&!audio.paused){
        try{audio.pause();}catch(e){}
      }
    }else if(music){
      ensureActive();
    }
  }

  function getReport(){
    const tr=MUSIC_LIBRARY[currentIndex]||null;
    const a=audio;
    return {
      totalTracks:MUSIC_LIBRARY.length,
      enabled:music,
      volume:musicVolume,
      order:musicOrder,
      currentIndex,
      loadedIndex,
      currentTrack:tr?{...tr}:null,
      currentTime:a?Number(a.currentTime||0):0,
      duration:a&&Number.isFinite(a.duration)?a.duration:(tr?tr.duration:0),
      paused:a?!a.paused?false:true:true,
      playing:!!(a&&!a.paused&&!a.ended),
      waitingForGesture,
      errors:errors.slice(),
      playedIndices:playedIndices.slice(),
      tracks:MUSIC_LIBRARY.map((t,i)=>({index:i,...t}))
    };
  }

  return {start,ensureActive,pausePlayback,next,playTrackAt:loadAndPlay,onUserGesture,setEnabled,setVolume,setOrder,syncVolume,onVisibilityChange,getReport};
})();

function switchMusic(){
  MusicManager.ensureActive();
}

function syncMusicForScreen(){
  MusicManager.ensureActive();
}

function syncSoundButton(){
  const b=$('#sound');
  if(b){b.disabled=false;if(b.setAttribute)b.setAttribute('aria-pressed',String(sound));}
  const mb=$('#musicBtn');
  if(mb){mb.disabled=false;if(mb.setAttribute)mb.setAttribute('aria-pressed',String(music));}
}

function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function clearPausableTimers(){while(pausableTimers.length){const t=pausableTimers.pop();if(t&&t.pause)t.pause();}}
function waitPausable(ms,gen,cb){
  if(gen!==matchGen)return;
  if(!paused){
    let timer=null,started=Date.now(),done=false;
    const entry={
      rem:ms,
      pause(){if(done)return;clearTimeout(timer);timer=null;entry.rem=Math.max(0,entry.rem-(Date.now()-started));},
      resume(){if(done||gen!==matchGen)return;started=Date.now();timer=setTimeout(finish,entry.rem);}
    };
    function finish(){if(done)return;done=true;const idx=pausableTimers.indexOf(entry);if(idx>=0)pausableTimers.splice(idx,1);if(gen===matchGen&&!paused)cb();}
    pausableTimers.push(entry);
    timer=setTimeout(finish,ms);
    return;
  }
  pausableTimers.push({rem:ms,pause(){},resume(){waitPausable(ms,gen,cb);}});
}

/* --- Royal Player Profiles, Stats & Achievements (Offline Schema v1) --- */
const PROFILES_KEY='riak-ludo-profiles-v1';
const PROFILE_AVATARS=[
  {id:'crown-king',label:'تاج الملك',color:'#f4d26b',inner:'#ffeaa8',glyph:'crown'},
  {id:'emerald-lion',label:'أسد القصر',color:'#34b882',inner:'#b9ffe0',glyph:'shield'},
  {id:'ruby-falcon',label:'صقر العرش',color:'#e05256',inner:'#ffc7c4',glyph:'star'},
  {id:'sapphire-knight',label:'فارس الياقوت',color:'#4d8fe3',inner:'#cce4ff',glyph:'helm'},
  {id:'golden-crescent',label:'هلال المجد',color:'#dfb555',inner:'#fff3be',glyph:'crescent'},
  {id:'royal-shield',label:'درع الحماية',color:'#2ca58d',inner:'#d2fff5',glyph:'diamond'},
  {id:'imperial-star',label:'نجمة القمة',color:'#e7b938',inner:'#fff6c2',glyph:'sun'},
  {id:'queen-tiara',label:'تاج اللؤلؤ',color:'#d97ab8',inner:'#ffdcf3',glyph:'tiara'}
];
const ACHIEVEMENTS=[
  {id:'first_win',icon:'🥇',title:'أول انتصار',desc:'الفوز بالمركز الأول في مباراة مكتملة.',target:1,metric:s=>s.wins},
  {id:'wins_5',icon:'⚔️',title:'فارس القصر',desc:'تحقيق 5 انتصارات بالمركز الأول.',target:5,metric:s=>s.wins},
  {id:'wins_10',icon:'👑',title:'سلطان النرد',desc:'تحقيق 10 انتصارات بالمركز الأول.',target:10,metric:s=>s.wins},
  {id:'first_capture',icon:'😈',title:'الضربة الأولى',desc:'أكل حجر خصم لأول مرة.',target:1,metric:s=>s.captures},
  {id:'captures_15',icon:'🎯',title:'صياد القصور',desc:'أكل 15 حجراً للخصوم عبر المباريات.',target:15,metric:s=>s.captures},
  {id:'all_pieces_home',icon:'🏁',title:'العودة الكاملة',desc:'إيصال جميع الأحجار الأربعة إلى النهاية.',target:4,metric:(s,ctx)=>Math.max(ctx?.finishedInMatch||0,s.bestPiecesInMatch||0)},
  {id:'matches_10',icon:'🎲',title:'لاعب متمرس',desc:'إكمال 10 مباريات حتى النهاية.',target:10,metric:s=>s.completedMatches},
  {id:'matches_25',icon:'🏛️',title:'بطل القصر',desc:'إكمال 25 مباراة حتى النهاية.',target:25,metric:s=>s.completedMatches},
  {id:'matches_50',icon:'🌟',title:'أسطورة اللودو',desc:'إكمال 50 مباراة حتى النهاية.',target:50,metric:s=>s.completedMatches},
  {id:'win_vs_ai',icon:'🤖',title:'قاهر الروبوتات',desc:'الفوز بالمركز الأول في وضع ضد الروبوت.',target:1,metric:s=>s.vsAiWins},
  {id:'win_pass_play',icon:'🤝',title:'ملك المجلس',desc:'الفوز بالمركز الأول في اللعب الجماعي.',target:1,metric:s=>s.passPlayWins}
];

function makeAvatarSvg(avatarId){
  const av=PROFILE_AVATARS.find(a=>a.id===avatarId)||PROFILE_AVATARS[0];
  let shape='';
  if(av.glyph==='crown')shape=`<polygon points="18,44 22,22 30,32 32,16 34,32 42,22 46,44" fill="${av.color}" stroke="#3e2a08" stroke-width="2" stroke-linejoin="round"/><rect x="18" y="45" width="28" height="5" rx="2" fill="${av.inner}"/>`;
  else if(av.glyph==='shield')shape=`<path d="M32 13 L49 20 V33 C49 43 41 50 32 53 C23 50 15 43 15 33 V20 Z" fill="${av.color}" stroke="${av.inner}" stroke-width="2"/><polygon points="32,21 36,30 45,31 38,37 40,46 32,41 24,46 26,37 19,31 28,30" fill="#091a14"/>`;
  else if(av.glyph==='star')shape=`<polygon points="32,12 38,25 52,27 42,37 44,51 32,44 20,51 22,37 12,27 26,25" fill="${av.color}" stroke="${av.inner}" stroke-width="2" stroke-linejoin="round"/>`;
  else if(av.glyph==='helm')shape=`<path d="M20 46 V28 C20 19 25 14 32 14 C39 14 44 19 44 28 V46 Z" fill="${av.color}" stroke="${av.inner}" stroke-width="2"/><rect x="24" y="29" width="16" height="4" rx="2" fill="#091a14"/><rect x="30" y="24" width="4" height="16" rx="1.5" fill="#091a14"/>`;
  else if(av.glyph==='crescent')shape=`<path d="M38 15 A17 17 0 1 0 48 42 A13 13 0 1 1 38 15 Z" fill="${av.color}" stroke="${av.inner}" stroke-width="1.5"/><polygon points="43,23 45,27 49,28 46,31 47,35 43,33 39,35 40,31 37,28 41,27" fill="${av.inner}"/>`;
  else if(av.glyph==='diamond')shape=`<polygon points="32,12 50,32 32,52 14,32" fill="${av.color}" stroke="${av.inner}" stroke-width="2"/><polygon points="32,21 41,32 32,43 23,32" fill="#091a14"/>`;
  else if(av.glyph==='sun')shape=`<circle cx="32" cy="32" r="12" fill="${av.color}" stroke="${av.inner}" stroke-width="2"/><path d="M32 11 V17 M32 47 V53 M11 32 H17 M47 32 H53 M17 17 L21 21 M43 43 L47 47 M47 17 L43 21 M21 43 L17 47" stroke="${av.inner}" stroke-width="2.5" stroke-linecap="round"/>`;
  else shape=`<path d="M16 42 L20 24 L28 33 L32 19 L36 33 L44 24 L48 42 Z" fill="${av.color}" stroke="${av.inner}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="17" r="3" fill="${av.inner}"/><circle cx="20" cy="21" r="2.2" fill="${av.inner}"/><circle cx="44" cy="21" r="2.2" fill="${av.inner}"/>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#091a14" stroke="${av.color}" stroke-width="2.5"/>${shape}</svg>`;
}

function emptyStats(){
  return {
    completedMatches:0,wins:0,firstPlace:0,secondPlace:0,thirdPlace:0,fourthPlace:0,
    piecesFinished:0,captures:0,bestRank:null,bestRankMode:null,
    vsAiWins:0,passPlayWins:0,bestPiecesInMatch:0,recentMatches:[]
  };
}
function sanitizeProfile(raw,idx=0){
  const statsRaw=(raw&&typeof raw.stats==='object'&&raw.stats)?raw.stats:{};
  const s=emptyStats();
  s.completedMatches=Math.max(0,Number(statsRaw.completedMatches)||0);
  s.wins=Math.max(0,Number(statsRaw.wins)||0);
  s.firstPlace=Math.max(0,Number(statsRaw.firstPlace)||s.wins);
  s.secondPlace=Math.max(0,Number(statsRaw.secondPlace)||0);
  s.thirdPlace=Math.max(0,Number(statsRaw.thirdPlace)||0);
  s.fourthPlace=Math.max(0,Number(statsRaw.fourthPlace)||0);
  s.piecesFinished=Math.max(0,Number(statsRaw.piecesFinished)||0);
  s.captures=Math.max(0,Number(statsRaw.captures)||0);
  s.vsAiWins=Math.max(0,Number(statsRaw.vsAiWins)||0);
  s.passPlayWins=Math.max(0,Number(statsRaw.passPlayWins)||0);
  s.bestPiecesInMatch=Math.max(0,Number(statsRaw.bestPiecesInMatch)||0);
  s.bestRank=Number.isInteger(statsRaw.bestRank)&&statsRaw.bestRank>=1&&statsRaw.bestRank<=4?statsRaw.bestRank:null;
  s.bestRankMode=statsRaw.bestRankMode==='vs-ai'||statsRaw.bestRankMode==='pass-play'?statsRaw.bestRankMode:null;
  s.recentMatches=Array.isArray(statsRaw.recentMatches)?statsRaw.recentMatches.slice(0,12).map(r=>({
    matchId:String(r?.matchId||''),
    timestamp:Number(r?.timestamp)||Date.now(),
    mode:r?.mode==='pass-play'?'pass-play':'vs-ai',
    rank:Math.max(1,Math.min(4,Number(r?.rank)||1)),
    playerCount:Math.max(2,Math.min(4,Number(r?.playerCount)||4)),
    captures:Math.max(0,Number(r?.captures)||0),
    piecesFinished:Math.max(0,Math.min(4,Number(r?.piecesFinished)||0)),
    color:colors.includes(r?.color)?r.color:'red'
  })):[];
  const avatarValid=PROFILE_AVATARS.some(a=>a.id===raw?.avatarId);
  const cleanName=String(raw?.name||'').trim().slice(0,20)||`اللاعب ${idx+1}`;
  const ach={};
  if(raw&&typeof raw.achievements==='object'&&raw.achievements){
    for(const a of ACHIEVEMENTS){
      if(raw.achievements[a.id])ach[a.id]=Number(raw.achievements[a.id])||Date.now();
    }
  }
  return {
    id:String(raw?.id||`prof-${idx}-${Date.now()}`),
    name:cleanName,
    avatarId:avatarValid?raw.avatarId:PROFILE_AVATARS[idx%PROFILE_AVATARS.length].id,
    createdAt:Number(raw?.createdAt)||Date.now(),
    updatedAt:Number(raw?.updatedAt)||Date.now(),
    stats:s,
    achievements:ach
  };
}
function defaultProfilesStore(){
  const p=sanitizeProfile({id:'default-royal',name:'اللاعب الملكي',avatarId:'crown-king'},0);
  return {schemaVersion:1,activeProfileId:p.id,seatAssignments:[p.id,null,null,null],profiles:[p]};
}
let profilesStore=defaultProfilesStore();

function saveProfiles(){
  try{localStorage.setItem(PROFILES_KEY,JSON.stringify(profilesStore));}catch(e){}
}
function loadProfiles(){
  try{
    const raw=JSON.parse(localStorage.getItem(PROFILES_KEY));
    if(raw&&Array.isArray(raw.profiles)&&raw.profiles.length){
      const cleanProfiles=raw.profiles.map((p,i)=>sanitizeProfile(p,i));
      const ids=new Set(cleanProfiles.map(p=>p.id));
      const activeId=ids.has(raw.activeProfileId)?raw.activeProfileId:cleanProfiles[0].id;
      const seats=Array.isArray(raw.seatAssignments)&&raw.seatAssignments.length===4
        ?raw.seatAssignments.map((sid,idx)=>sid==='__guest__'?'__guest__':(ids.has(sid)?sid:(idx===0?activeId:null)))
        :[activeId,null,null,null];
      profilesStore={schemaVersion:1,activeProfileId:activeId,seatAssignments:seats,profiles:cleanProfiles};
      return;
    }
  }catch(e){}
  profilesStore=defaultProfilesStore();
  saveProfiles();
}
function getProfileById(id){return id&&id!=='__guest__'?profilesStore.profiles.find(p=>p.id===id)||null:null;}
function getActiveProfile(){return getProfileById(profilesStore.activeProfileId)||profilesStore.profiles[0];}
function getWinRate(profile){
  const s=profile?.stats;if(!s||!s.completedMatches)return 0;
  return Math.round((s.wins/s.completedMatches)*100);
}
function setActiveProfile(id){
  if(!getProfileById(id))return false;
  profilesStore.activeProfileId=id;
  if(!profilesStore.seatAssignments[0]||profilesStore.seatAssignments[0]==='__guest__'||!getProfileById(profilesStore.seatAssignments[0])){
    profilesStore.seatAssignments[0]=id;
  }
  saveProfiles();renderProfilesScreen();syncSetupUI();return true;
}
function setSeatProfileAssignment(seatIdx,profileId){
  if(seatIdx<0||seatIdx>3)return false;
  if(profileId==='__guest__'||profileId===null){
    profilesStore.seatAssignments[seatIdx]='__guest__';
  }else if(getProfileById(profileId)){
    for(let i=0;i<4;i++){
      if(i!==seatIdx&&profilesStore.seatAssignments[i]===profileId){
        profilesStore.seatAssignments[i]='__guest__';
      }
    }
    profilesStore.seatAssignments[seatIdx]=profileId;
  }else return false;
  saveProfiles();syncSetupUI();return true;
}
function createProfile(name,avatarId='crown-king'){
  const clean=String(name||'').trim().slice(0,20);
  if(!clean)return {ok:false,error:'يرجى إدخال اسم مستعار صالح.'};
  const chosenAv=PROFILE_AVATARS.some(a=>a.id===avatarId)?avatarId:PROFILE_AVATARS[profilesStore.profiles.length%PROFILE_AVATARS.length].id;
  const id='p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);
  const prof=sanitizeProfile({id,name:clean,avatarId:chosenAv},profilesStore.profiles.length);
  profilesStore.profiles.push(prof);
  profilesStore.activeProfileId=prof.id;
  if(!profilesStore.seatAssignments[0]||profilesStore.seatAssignments[0]==='__guest__'){
    profilesStore.seatAssignments[0]=prof.id;
  }
  saveProfiles();renderProfilesScreen();syncSetupUI();
  return {ok:true,profile:prof};
}
function updateProfile(id,name,avatarId){
  const prof=getProfileById(id);if(!prof)return {ok:false,error:'الملف غير موجود.'};
  const clean=String(name||'').trim().slice(0,20);
  if(!clean)return {ok:false,error:'يرجى إدخال اسم مستعار صالح.'};
  prof.name=clean;
  if(PROFILE_AVATARS.some(a=>a.id===avatarId))prof.avatarId=avatarId;
  prof.updatedAt=Date.now();
  players.forEach(pl=>{if(pl&&pl.profileId===id){pl.name=prof.name;pl.avatarId=prof.avatarId;}});
  saveProfiles();save();renderProfilesScreen();syncSetupUI();
  return {ok:true,profile:prof};
}
function deleteProfile(id){
  if(profilesStore.profiles.length<=1)return false;
  const idx=profilesStore.profiles.findIndex(p=>p.id===id);
  if(idx<0)return false;
  profilesStore.profiles.splice(idx,1);
  if(profilesStore.activeProfileId===id)profilesStore.activeProfileId=profilesStore.profiles[0].id;
  profilesStore.seatAssignments=profilesStore.seatAssignments.map((sid,i)=>sid===id?(i===0?profilesStore.activeProfileId:'__guest__'):sid);
  players.forEach((pl,i)=>{if(pl&&pl.profileId===id){pl.profileId=null;pl.name=names[i];pl.avatarId=null;}});
  saveProfiles();renderProfilesScreen();syncSetupUI();return true;
}

function showAchievementToast(ach){
  const box=$('#achievementToast'),ic=$('#achievementToastIcon'),ti=$('#achievementToastTitle'),de=$('#achievementToastDesc');
  if(!box||!ti||!de)return;
  if(ic)ic.textContent=ach.icon||'🏆';
  ti.textContent=`تم فتح إنجاز: ${ach.title}`;
  de.textContent=ach.desc||'';
  setHidden(box,false);
  if(box.classList)box.classList.add('visible');
  if(achievementToastTimer)clearTimeout(achievementToastTimer);
  achievementToastTimer=setTimeout(()=>{
    if(box.classList)box.classList.remove('visible');
    setTimeout(()=>setHidden(box,true),260);
  },2800);
}
function evaluateProfileAchievements(prof,ctx={}){
  if(!prof)return [];
  const unlocked=[];
  for(const ach of ACHIEVEMENTS){
    if(prof.achievements[ach.id])continue;
    const val=Number(ach.metric(prof.stats,ctx))||0;
    if(val>=ach.target){
      prof.achievements[ach.id]=Date.now();
      unlocked.push(ach);
    }
  }
  return unlocked;
}
function checkLiveAchievementCapture(pi){
  const pl=players[pi];
  if(!pl||pl.isBot||!pl.profileId)return;
  const prof=getProfileById(pl.profileId);
  if(!prof||prof.achievements.first_capture)return;
  prof.achievements.first_capture=Date.now();
  saveProfiles();
  if(currentScreen==='game')showAchievementToast(ACHIEVEMENTS.find(a=>a.id==='first_capture'));
}
function checkLiveAchievementAllPieces(pi){
  const pl=players[pi];
  if(!pl||pl.isBot||!pl.profileId)return;
  const prof=getProfileById(pl.profileId);
  if(!prof||prof.achievements.all_pieces_home)return;
  if(pl.pieces.every(v=>v===FINISH_POS)){
    prof.achievements.all_pieces_home=Date.now();
    saveProfiles();
    if(currentScreen==='game')showAchievementToast(ACHIEVEMENTS.find(a=>a.id==='all_pieces_home'));
  }
}
function finalizeMatchStats(){
  if(matchResultRecorded||recordedMatchIds.has(matchId))return false;
  const total=activeTotal();
  if(finished.length<total)return false;
  matchResultRecorded=true;
  recordedMatchIds.add(matchId);
  const newlyUnlocked=[];
  const seenProfileIds=new Set();
  players.forEach((pl,pi)=>{
    if(!pl||pl.active===false||pl.isBot||!pl.profileId)return;
    if(seenProfileIds.has(pl.profileId))return;
    seenProfileIds.add(pl.profileId);
    const prof=getProfileById(pl.profileId);
    if(!prof)return;
    const rankPos=finished.indexOf(pi);
    const rank=rankPos>=0?(rankPos+1):total;
    const s=prof.stats;
    const finishedInMatch=pl.pieces.filter(v=>v===FINISH_POS).length;
    const capturesInMatch=Math.max(0,Number(pl.matchCaptures)||0);
    s.completedMatches++;
    if(rank===1){
      s.wins++;
      s.firstPlace++;
      if(gameMode==='vs-ai')s.vsAiWins++;
      else s.passPlayWins++;
    }else if(rank===2)s.secondPlace++;
    else if(rank===3)s.thirdPlace++;
    else s.fourthPlace++;
    s.piecesFinished+=finishedInMatch;
    s.captures+=capturesInMatch;
    s.bestPiecesInMatch=Math.max(s.bestPiecesInMatch||0,finishedInMatch);
    if(s.bestRank===null||rank<s.bestRank){s.bestRank=rank;s.bestRankMode=gameMode;}
    s.recentMatches.unshift({
      matchId,timestamp:Date.now(),mode:gameMode,rank,playerCount:total,
      captures:capturesInMatch,piecesFinished:finishedInMatch,color:pl.color
    });
    if(s.recentMatches.length>12)s.recentMatches.length=12;
    prof.updatedAt=Date.now();
    const got=evaluateProfileAchievements(prof,{finishedInMatch});
    newlyUnlocked.push(...got);
  });
  saveProfiles();
  save();
  if(newlyUnlocked.length&&currentScreen==='game'){
    showAchievementToast(newlyUnlocked[0]);
  }
  renderProfilesScreen();
  return true;
}

function renderProfilesScreen(){
  const list=$('#profilesList');
  if(!list)return;
  const active=getActiveProfile();
  list.innerHTML='';
  profilesStore.profiles.forEach(p=>{
    const btn=document.createElement('button');
    btn.type='button';btn.className='profile-tab-btn';
    btn.setAttribute('aria-pressed',String(p.id===active.id));
    btn.innerHTML=makeAvatarSvg(p.avatarId);
    const span=document.createElement('span');span.textContent=p.name;
    btn.appendChild(span);
    btn.addEventListener('click',()=>{playUiClick();setHidden($('#profileEditorBox'),true);setHidden($('#profileDeleteConfirm'),true);setActiveProfile(p.id);});
    list.appendChild(btn);
  });
  const avEl=$('#profileActiveAvatar'),nameEl=$('#profileActiveName'),subEl=$('#profileActiveSub'),delBtn=$('#btnDeleteProfile');
  if(avEl)avEl.innerHTML=makeAvatarSvg(active.avatarId);
  if(nameEl)nameEl.textContent=active.name;
  const rate=getWinRate(active);
  const bestLabel=active.stats.bestRank?rankTitles[active.stats.bestRank-1]:'—';
  if(subEl)subEl.textContent=`نسبة الفوز ${rate}% · أفضل نتيجة: ${bestLabel}`;
  setHidden(delBtn,profilesStore.profiles.length<=1);

  const statsGrid=$('#profileStatsGrid');
  if(statsGrid){
    statsGrid.innerHTML='';
    const s=active.stats;
    const cells=[
      [s.completedMatches,'المباريات المكتملة'],
      [s.wins,'الانتصارات'],
      [`${rate}%`,'نسبة الفوز'],
      [s.firstPlace,'المركز الأول'],
      [s.secondPlace,'المركز الثاني'],
      [`${s.thirdPlace} / ${s.fourthPlace}`,'الثالث / الرابع'],
      [s.piecesFinished,'أحجار وصلت للنهاية'],
      [s.captures,'مرات الأكل'],
      [bestLabel,'أفضل نتيجة']
    ];
    cells.forEach(([v,lbl])=>{
      const card=document.createElement('div');card.className='stat-cell';
      const val=document.createElement('span');val.className='stat-val';val.textContent=String(v);
      const l=document.createElement('span');l.className='stat-lbl';l.textContent=lbl;
      card.appendChild(val);card.appendChild(l);
      statsGrid.appendChild(card);
    });
  }

  const achGrid=$('#profileAchievementsGrid'),achCount=$('#profileAchCount');
  let unlockedCount=0;
  if(achGrid){
    achGrid.innerHTML='';
    ACHIEVEMENTS.forEach(a=>{
      const isUnlocked=!!active.achievements[a.id];
      if(isUnlocked)unlockedCount++;
      const prog=Math.min(a.target,Math.max(0,Number(a.metric(active.stats))||0));
      const card=document.createElement('div');
      card.className='ach-card'+(isUnlocked?' unlocked':'');
      const ic=document.createElement('div');ic.className='ach-icon';ic.textContent=a.icon;
      const body=document.createElement('div');
      const t=document.createElement('h4');t.className='ach-title';t.textContent=a.title;
      const d=document.createElement('p');d.className='ach-desc';d.textContent=a.desc;
      const pTxt=document.createElement('p');pTxt.className='ach-progress';
      pTxt.textContent=isUnlocked?'مكتمل ✓':`${prog} / ${a.target}`;
      body.appendChild(t);body.appendChild(d);body.appendChild(pTxt);
      card.appendChild(ic);card.appendChild(body);
      achGrid.appendChild(card);
    });
  }
  if(achCount)achCount.textContent=`${unlockedCount} / ${ACHIEVEMENTS.length}`;

  const recList=$('#profileRecentMatches');
  if(recList){
    recList.innerHTML='';
    if(!active.stats.recentMatches.length){
      const empty=document.createElement('p');empty.className='muted-note';empty.textContent='لا توجد مباريات مكتملة بعد لهذا الملف.';
      recList.appendChild(empty);
    }else{
      active.stats.recentMatches.forEach(m=>{
        const row=document.createElement('div');row.className='recent-row';
        const left=document.createElement('span');
        left.textContent=`${rankMedals[m.rank-1]||'🏅'} ${rankTitles[m.rank-1]||''} · ${m.mode==='vs-ai'?'ضد الروبوت':'جماعي'}`;
        const right=document.createElement('span');
        right.textContent=`أكل ${m.captures} · نهاية ${m.piecesFinished}`;
        row.appendChild(left);row.appendChild(right);
        recList.appendChild(row);
      });
    }
  }
}

function seatRolesForConfig(mode,humans,passCount){
  if(mode==='pass-play'){
    const cnt=Math.max(2,Math.min(4,Number(passCount)||4));
    if(cnt===2)return [{active:true,isBot:false},{active:false,isBot:false},{active:true,isBot:false},{active:false,isBot:false}];
    if(cnt===3)return [{active:true,isBot:false},{active:true,isBot:false},{active:true,isBot:false},{active:false,isBot:false}];
    return [{active:true,isBot:false},{active:true,isBot:false},{active:true,isBot:false},{active:true,isBot:false}];
  }
  const h=Math.max(1,Math.min(3,Number(humans)||1));
  if(h===1)return [{active:true,isBot:false},{active:true,isBot:true},{active:true,isBot:true},{active:true,isBot:true}];
  if(h===2)return [{active:true,isBot:false},{active:true,isBot:true},{active:true,isBot:false},{active:true,isBot:true}];
  return [{active:true,isBot:false},{active:true,isBot:false},{active:true,isBot:false},{active:true,isBot:true}];
}
function activeTotal(){return players.filter(p=>p&&p.active!==false).length||4;}
function humanTotal(){return players.filter(p=>p&&p.active!==false&&!p.isBot).length;}

function resolveSeatAssignmentForRoles(roles){
  const used=new Set();
  return roles.map((role,i)=>{
    if(!role.active||role.isBot)return null;
    const chosen=profilesStore.seatAssignments[i];
    if(chosen==='__guest__')return null;
    if(chosen&&getProfileById(chosen)&&!used.has(chosen)){used.add(chosen);return chosen;}
    if(i===0){
      const act=getActiveProfile();
      if(act&&!used.has(act.id)){used.add(act.id);return act.id;}
    }
    return null;
  });
}

function configureMatch(opts={}){
  if(opts.mode==='vs-ai'||opts.mode==='pass-play')gameMode=opts.mode;
  if(Number.isInteger(opts.humans)&&opts.humans>=1&&opts.humans<=3)humanCount=opts.humans;
  if(Number.isInteger(opts.passCount)&&opts.passCount>=2&&opts.passCount<=4)passPlayerCount=opts.passCount;
  if(opts.difficulty==='easy'||opts.difficulty==='medium'||opts.difficulty==='hard')botDifficulty=opts.difficulty;
  saveSettings();
  syncSetupUI();
}

function fresh(opts){
  if(opts)configureMatch(opts);
  clearPausableTimers();if(activeDiceAnim&&typeof activeDiceAnim.cancel==='function')activeDiceAnim.cancel();activeDiceAnim=null;restoreDiceStageToDock();floatingDice.landedPos=false;paused=false;pendingMove=null;resolvingWait=false;matchGen++;
  matchId='m-'+Date.now().toString(36)+'-'+matchGen;
  matchResultRecorded=false;
  const cs=shuffle([...colors]);
  const roles=seatRolesForConfig(gameMode,humanCount,passPlayerCount);
  const assignedProfiles=resolveSeatAssignmentForRoles(roles);
  players=names.map((name,i)=>{
    const pid=assignedProfiles[i];
    const prof=pid?getProfileById(pid):null;
    const roleName=prof?prof.name:(roles[i].isBot?`${name} (روبوت)`:name);
    return {
      name:roleName,
      color:cs[i],
      pieces:[-1,-1,-1,-1],
      frozen:false,
      active:roles[i].active,
      isBot:roles[i].isBot,
      profileId:prof?prof.id:null,
      avatarId:prof?prof.avatarId:null,
      matchCaptures:0
    };
  });
  const firstActive=players.findIndex(p=>p.active!==false);
  turn=firstActive>=0?firstActive:0;
  die=null;currentRoll=null;lastResolvedRoll=null;rolling=false;diceRolling=false;
  finished=[];sixStreak=[0,0,0,0];autoReleasedFirstSix=[false,false,false,false];
  royalCell=[null,null,null,null];royalPiece=[null,null,null,null];
  pendingRoyal=null;skipRoyalSixCount=false;matchTurns=0;lastEmoji=['👋','👋','👋','👋'];
  save();
}

function saveSettings(){
  try{localStorage.setItem('riak-ludo-settings-v1',JSON.stringify({sound,volume,music,musicVolume,musicOrder,vibration,gameMode,humanCount,passPlayerCount,botDifficulty}));}catch(e){}
}
function loadSettings(){
  try{
    const s=JSON.parse(localStorage.getItem('riak-ludo-settings-v1'));
    if(s){
      if(typeof s.sound==='boolean')sound=s.sound;
      if(typeof s.volume==='number'&&s.volume>=0&&s.volume<=1)volume=s.volume;
      if(typeof s.music==='boolean')music=s.music;
      if(typeof s.musicVolume==='number'&&s.musicVolume>=0&&s.musicVolume<=1)musicVolume=s.musicVolume;
      if(s.musicOrder==='sequential'||s.musicOrder==='shuffle')musicOrder=s.musicOrder;
      if(typeof s.vibration==='boolean')vibration=s.vibration;
      if(s.gameMode==='vs-ai'||s.gameMode==='pass-play')gameMode=s.gameMode;
      if(Number.isInteger(s.humanCount)&&s.humanCount>=1&&s.humanCount<=3)humanCount=s.humanCount;
      if(Number.isInteger(s.passPlayerCount)&&s.passPlayerCount>=2&&s.passPlayerCount<=4)passPlayerCount=s.passPlayerCount;
      if(s.botDifficulty==='easy'||s.botDifficulty==='medium'||s.botDifficulty==='hard')botDifficulty=s.botDifficulty;
    }
  }catch(e){}
}
function save(){try{localStorage.setItem('riak-ludo-v2',JSON.stringify({trackLen:TRACK_LEN,players,turn,finished,sixStreak,autoReleasedFirstSix,royalCell,royalPiece,sound,matchTurns,matchId,matchResultRecorded,lastEmoji,gameMode,humanCount,passPlayerCount,botDifficulty}));}catch(e){}saveSettings();}
function load(){
  loadProfiles();
  loadSettings();
  try{
    let d=JSON.parse(localStorage.getItem('riak-ludo-v2'));
    if(d&&d.trackLen===TRACK_LEN&&d.players?.length===4){
      players=d.players.map((p,i)=>({
        name:p.name||names[i]||'لاعب',
        color:colors.includes(p.color)?p.color:colors[i],
        pieces:Array.isArray(p.pieces)&&p.pieces.length===4
          ?p.pieces.map(v=>Number.isInteger(v)&&v>=-1&&v<=FINISH_POS?v:-1)
          :[-1,-1,-1,-1],
        frozen:!!p.frozen,
        active:typeof p.active==='boolean'?p.active:true,
        isBot:!!p.isBot,
        profileId:p.profileId&&getProfileById(p.profileId)?p.profileId:null,
        avatarId:p.avatarId||null,
        matchCaptures:Math.max(0,Number(p.matchCaptures)||0)
      }));
      const rawFinished=Array.isArray(d.finished)?d.finished:[];
      finished=[];
      for(const idx of rawFinished){
        if(Number.isInteger(idx)&&idx>=0&&idx<4&&players[idx].active!==false&&!finished.includes(idx)&&players[idx].pieces.every(v=>v===FINISH_POS)){
          finished.push(idx);
        }
      }
      players.forEach((pl,idx)=>{
        if(pl.active!==false&&pl.pieces.every(v=>v===FINISH_POS)&&!finished.includes(idx))finished.push(idx);
      });
      turn=Number.isInteger(d.turn)&&d.turn>=0&&d.turn<4?d.turn:0;
      if(!players[turn]||players[turn].active===false||(finished.length<activeTotal()&&finished.includes(turn))){
        const fa=players.findIndex((p,idx)=>p.active!==false&&!finished.includes(idx));
        turn=fa>=0?fa:Math.max(0,players.findIndex(p=>p.active!==false));
      }
      sixStreak=Array.isArray(d.sixStreak)&&d.sixStreak.length===4?d.sixStreak.map(v=>Number.isInteger(v)&&v>=0&&v<3?v:0):[0,0,0,0];
      autoReleasedFirstSix=Array.isArray(d.autoReleasedFirstSix)&&d.autoReleasedFirstSix.length===4?d.autoReleasedFirstSix.map(Boolean):[false,false,false,false];
      royalCell=Array.isArray(d.royalCell)&&d.royalCell.length===4?d.royalCell.map(v=>Number.isInteger(v)&&v>=0&&v<TRACK_LEN?v:null):[null,null,null,null];
      royalPiece=Array.isArray(d.royalPiece)&&d.royalPiece.length===4?d.royalPiece.map((v,pi)=>royalCell[pi]!==null&&Number.isInteger(v)&&v>=0&&v<4?v:null):[null,null,null,null];
      for(let pi=0;pi<4;pi++)syncRoyalProtection(pi);
      if(typeof d.sound==='boolean'&&localStorage.getItem('riak-ludo-settings-v1')===null)sound=d.sound;
      if(d.gameMode==='vs-ai'||d.gameMode==='pass-play')gameMode=d.gameMode;
      if(Number.isInteger(d.humanCount)&&d.humanCount>=1&&d.humanCount<=3)humanCount=d.humanCount;
      if(Number.isInteger(d.passPlayerCount)&&d.passPlayerCount>=2&&d.passPlayerCount<=4)passPlayerCount=d.passPlayerCount;
      if(d.botDifficulty==='easy'||d.botDifficulty==='medium'||d.botDifficulty==='hard')botDifficulty=d.botDifficulty;
      matchTurns=d.matchTurns||0;
      matchId=String(d.matchId||`m-restored-${Date.now().toString(36)}`);
      matchResultRecorded=!!d.matchResultRecorded;
      if(matchResultRecorded)recordedMatchIds.add(matchId);
      lastEmoji=Array.isArray(d.lastEmoji)&&d.lastEmoji.length===4?d.lastEmoji:['👋','👋','👋','👋'];
      return true;
    }
  }catch(e){}
  return false;
}

function absIndex(pi,progress){return (starts[pi]+progress)%TRACK_LEN;}
function posCoord(pi,pos){if(pos<0)return null;if(pos<TRACK_LEN)return path[absIndex(pi,pos)];if(pos<FINISH_POS)return lanes[pi][pos-TRACK_LEN];return null;}

function makeArenaArchitectureSvg(){
  if(typeof document.createElementNS!=='function')return null;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','arena-architecture');
  svg.setAttribute('viewBox','0 0 1000 1000');
  svg.setAttribute('aria-hidden','true');

  const rotPt=([x,y],q)=>{
    let px=x,py=y;
    for(let k=0;k<q;k++){const nx=1000-py;py=px;px=nx;}
    return [px,py];
  };
  const roadPts=arenaPathXY.map(([x,y])=>`${(x*10).toFixed(1)},${(y*10).toFixed(1)}`).join(' ');

  // Non-playable sub-surface motherboard bus traces (thin precision traces in open gaps only — zero circular nodes!)
  const sectorCircuitTraces=[0,1,2,3].map(q=>{
    const traces=[
      [[264,142],[298,142],[298,256],[394,256]],
      [[494,45],[494,144],[532,144],[532,248]],
      [[614,104],[728,104],[728,166]],
      [[380,318],[500,318],[620,318]]
    ];
    return traces.map((seg,idx)=>{
      const pts=seg.map(p=>rotPt(p,q).map(v=>v.toFixed(1)).join(',')).join(' ');
      const [sx,sy]=rotPt(seg[0],q);
      const [ex,ey]=rotPt(seg[seg.length-1],q);
      const stroke=idx%2===0?'#1f9e6b':'#8ea1b2';
      return `<polyline points="${pts}" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter" opacity=".36"/><rect x="${(sx-3.5).toFixed(1)}" y="${(sy-3.5).toFixed(1)}" width="7" height="7" rx="1.5" fill="#d8b052" opacity=".48"/><rect x="${(ex-3.5).toFixed(1)}" y="${(ey-3.5).toFixed(1)}" width="7" height="7" rx="1.5" fill="#22d68d" opacity=".48"/>`;
    }).join('');
  }).join('');

  // Technical junction nodes & architectural cooling vents inside non-track pockets
  const sectorTechNodes=[0,1,2,3].map(q=>{
    const nodes=[[514,158,13],[280,148,10],[634,112,10],[404,334,10],[596,334,10]];
    return nodes.map(([tx,ty,tr])=>{
      const [cx,cy]=rotPt([tx,ty],q);
      return `<g opacity=".86"><polygon points="${cx},${cy-tr} ${cx+tr},${cy} ${cx},${cy+tr} ${cx-tr},${cy}" fill="#071117" stroke="#b8c7d6" stroke-width="1.5"/><polygon points="${cx},${cy-tr*0.58} ${cx+tr*0.58},${cy} ${cx},${cy+tr*0.58} ${cx-tr*0.58},${cy}" fill="#0f3d2b" stroke="url(#arenaGold)" stroke-width="1.3"/></g>`;
    }).join('');
  }).join('');

  // High-precision technological gatehouses at Star Relays (q*26+13) and Public Gates (q*26+19)
  const cardinalGatehouses=[0,1,2,3].map(q=>{
    const items=[
      {idx:q*26+13,w:58,h:40,accent:'#22d68d'},
      {idx:q*26+19,w:58,h:40,accent:'#e2b857'}
    ];
    return items.map(({idx,w,h,accent})=>{
      const [gx,gy]=arenaPathXY[idx];
      const x=(gx*10).toFixed(1),y=(gy*10).toFixed(1);
      return `<g transform="translate(${x},${y}) rotate(${q*90})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="7" fill="#050b10" stroke="url(#arenaGold)" stroke-width="2.1"/><rect x="${-w/2+5}" y="${-h/2+5}" width="${w-10}" height="${h-10}" rx="4" fill="none" stroke="${accent}" stroke-width="1.2" opacity=".72"/></g>`;
    }).join('');
  }).join('');

  // Radial Titanium & Gold Reactor Calibration Spokes around RIAK CORE
  const coreColonnade=Array.from({length:8},(_,k)=>{
    const ang=(k*45+22.5)*Math.PI/180;
    const x1=(500+Math.cos(ang)*146).toFixed(1),y1=(500+Math.sin(ang)*146).toFixed(1);
    const x2=(500+Math.cos(ang)*192).toFixed(1),y2=(500+Math.sin(ang)*192).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#arenaGold)" stroke-width="3.4" stroke-linecap="butt" opacity=".78"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#22d68d" stroke-width="1.1" opacity=".82"/><polygon points="${x2},${(Number(y2)-5).toFixed(1)} ${(Number(x2)+5).toFixed(1)},${y2} ${x2},${(Number(y2)+5).toFixed(1)} ${(Number(x2)-5).toFixed(1)},${y2}" fill="#0a2018" stroke="#e2b857" stroke-width="1.3"/>`;
  }).join('');

  // Precision Titanium-Gold Bridge Couplers across sector corners & tight switchbacks
  const techBridges=[0,1,2,3].map(q=>{
    const pairs=[[0,1],[6,7],[13,14],[16,17],[20,21],[25,26]];
    return pairs.map(([a,b])=>{
      const [ax,ay]=arenaPathXY[(q*26+a)%TRACK_LEN];
      const [bx,by]=arenaPathXY[(q*26+b)%TRACK_LEN];
      const x1=(ax*10).toFixed(1),y1=(ay*10).toFixed(1),x2=(bx*10).toFixed(1),y2=(by*10).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#020508" stroke-width="46" stroke-linecap="butt" opacity=".95"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5c6c7c" stroke-width="38" stroke-linecap="butt"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#arenaGold)" stroke-width="30" stroke-linecap="butt"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#07131a" stroke-width="21" stroke-linecap="butt"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#22d68d" stroke-width="3.5" stroke-dasharray="6 6" opacity=".85"/>`;
    }).join('');
  }).join('');

  // 4 Kingdom Plasma Launch Bridges from corner Citadel to Start Gate
  const kingdomDrawbridges=starts.map((sq,pi)=>{
    const [px,py]=arenaPalaceCenters[pi];
    const [sx,sy]=arenaPathXY[sq];
    const col=colorHex(players[pi]?.color||colors[pi]);
    const x1=(px*10).toFixed(1),y1=(py*10).toFixed(1),x2=(sx*10).toFixed(1),y2=(sy*10).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#020508" stroke-width="44" stroke-linecap="round" opacity=".92"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6c7d8e" stroke-width="35" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#arenaGold)" stroke-width="27" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#070e14" stroke-width="19" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="11" stroke-linecap="round" opacity=".92"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff4c4" stroke-width="1.8" stroke-dasharray="8 6" opacity=".85"/>`;
  }).join('');

  // 4 Victory Hyper-Causeways leading directly from gate 103 to RIAK CORE
  const victoryCauseways=[0,1,2,3].map(pi=>{
    const gateSq=(starts[pi]+TRACK_LEN-1)%TRACK_LEN;
    const [gx,gy]=arenaPathXY[gateSq];
    const [lx,ly]=arenaLaneXY[pi][0];
    const [ex,ey]=arenaLaneXY[pi][LANE_LEN-1];
    const col=colorHex(players[pi]?.color||colors[pi]);
    const pts=`${(gx*10).toFixed(1)},${(gy*10).toFixed(1)} ${(lx*10).toFixed(1)},${(ly*10).toFixed(1)} ${(ex*10).toFixed(1)},${(ey*10).toFixed(1)} 500,500`;
    return `<polyline points="${pts}" fill="none" stroke="#020508" stroke-width="44" stroke-linecap="round" stroke-linejoin="round" opacity=".94"/><polyline points="${pts}" fill="none" stroke="#647586" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="url(#arenaGold)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="#060d12" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/><line x1="${(lx*10).toFixed(1)}" y1="${(ly*10).toFixed(1)}" x2="500" y2="500" stroke="#fff4c4" stroke-width="1.7" stroke-dasharray="8 6" opacity=".78"/>`;
  }).join('');

  svg.innerHTML=`
    <defs>
      <radialGradient id="arenaCarbonHalo" cx="50%" cy="50%" r="58%">
        <stop offset="0%" stop-color="#176e4c" stop-opacity=".42"/>
        <stop offset="38%" stop-color="#091820" stop-opacity=".86"/>
        <stop offset="76%" stop-color="#04080d" stop-opacity=".97"/>
        <stop offset="100%" stop-color="#020305" stop-opacity="1"/>
      </radialGradient>
      <pattern id="pcbMicroGrid" width="50" height="50" patternUnits="userSpaceOnUse">
        <path d="M50 0 H0 V50" fill="none" stroke="#7d90a1" stroke-width=".6" opacity=".18"/>
        <path d="M0 0 L12 12 M50 50 L38 38" fill="none" stroke="#22d68d" stroke-width=".7" opacity=".18"/>
      </pattern>
      <linearGradient id="arenaGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff4c4"/>
        <stop offset="50%" stop-color="#e2b857"/>
        <stop offset="100%" stop-color="#7c5613"/>
      </linearGradient>
      <linearGradient id="arenaSilver" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2f7fc"/>
        <stop offset="50%" stop-color="#98aab9"/>
        <stop offset="100%" stop-color="#404d59"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="1000" height="1000" fill="url(#arenaCarbonHalo)"/>
    <rect x="0" y="0" width="1000" height="1000" fill="url(#pcbMicroGrid)"/>
    <!-- Concentric Titanium & Gold Orbital Bus Rings -->
    <circle cx="500" cy="500" r="466" fill="none" stroke="#3c4b58" stroke-width="2.5" opacity=".78"/>
    <circle cx="500" cy="500" r="420" fill="none" stroke="url(#arenaGold)" stroke-width="1.6" stroke-dasharray="16 8" opacity=".52"/>
    <circle cx="500" cy="500" r="348" fill="#050b10" fill-opacity=".55" stroke="#536576" stroke-width="2" opacity=".82"/>
    <circle cx="500" cy="500" r="282" fill="none" stroke="url(#arenaGold)" stroke-width="1.6" opacity=".56"/>
    <circle cx="500" cy="500" r="218" fill="#061216" fill-opacity=".68" stroke="#22d68d" stroke-width="1.4" stroke-dasharray="10 6" opacity=".62"/>
    <circle cx="500" cy="500" r="158" fill="#081a18" fill-opacity=".85" stroke="url(#arenaGold)" stroke-width="2.2" opacity=".92"/>
    <g opacity=".34" stroke="url(#arenaSilver)" fill="none" stroke-width="1.2">
      <polygon points="500,40 825,175 960,500 825,825 500,960 175,825 40,500 175,175"/>
      <polygon points="500,155 744,256 845,500 744,744 500,845 256,744 155,500 256,256" stroke="url(#arenaGold)" stroke-dasharray="12 7"/>
      <line x1="150" y1="150" x2="850" y2="850"/>
      <line x1="850" y1="150" x2="150" y2="850"/>
      <line x1="500" y1="30" x2="500" y2="970"/>
      <line x1="30" y1="500" x2="970" y2="500"/>
    </g>
    ${coreColonnade}
    ${sectorCircuitTraces}
    ${sectorTechNodes}
    <!-- Primary Playable Serpentine Circuit Conduit -->
    <polygon points="${roadPts}" fill="none" stroke="#020406" stroke-width="58" stroke-linejoin="round" opacity=".97"/>
    <polygon points="${roadPts}" fill="none" stroke="#596978" stroke-width="48" stroke-linejoin="round"/>
    <polygon points="${roadPts}" fill="none" stroke="url(#arenaGold)" stroke-width="40" stroke-linejoin="round"/>
    <polygon points="${roadPts}" fill="none" stroke="#081017" stroke-width="32" stroke-linejoin="round"/>
    <polygon points="${roadPts}" fill="none" stroke="#22d68d" stroke-width="2.4" stroke-dasharray="10 6" stroke-linejoin="round" opacity=".76"/>
    ${techBridges}
    ${cardinalGatehouses}
    ${kingdomDrawbridges}
    ${victoryCauseways}
  `;
  return svg;
}

function palacePalette(color){
  return ({
    red:{hi:'#f25760',wall:'#a31c24',dark:'#2d080c',court:'#13070a'},
    green:{hi:'#2ad890',wall:'#0e6d47',dark:'#042619',court:'#061410'},
    yellow:{hi:'#ffcf5c',wall:'#b88514',dark:'#382504',court:'#141005'},
    blue:{hi:'#549af2',wall:'#1a4f96',dark:'#071933',court:'#07101d'}
  })[color]||{hi:'#e2b857',wall:'#7c5b19',dark:'#1b1407',court:'#0a0d12'};
}

function makePalaceSvg(color){
  if(typeof document.createElementNS!=='function')return null;
  const ns='http://www.w3.org/2000/svg',p=palacePalette(color);
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','palace-svg');
  svg.setAttribute('viewBox','0 0 240 240');
  svg.setAttribute('aria-hidden','true');

  let styleShape='';
  if(color==='red'){
    styleShape=`
      <polygon points="34,10 206,10 230,34 230,206 206,230 34,230 10,206 10,34" fill="#04070b" stroke="url(#gold-${color})" stroke-width="4.5"/>
      <polygon points="40,22 200,22 218,40 218,200 200,218 40,218 22,200 22,40" fill="url(#pg-${color})" stroke="url(#silver-${color})" stroke-width="1.6"/>
      <rect x="38" y="38" width="164" height="164" rx="14" fill="${p.court}" stroke="url(#gold-${color})" stroke-width="2.4"/>
      <path d="M120 26 L132 38 L120 50 L108 38 Z M120 190 L132 202 L120 214 L108 202 Z M26 120 L38 108 L50 120 L38 132 Z M190 120 L202 108 L214 120 L202 132 Z" fill="url(#gold-${color})"/>
    `;
  }else if(color==='green'){
    styleShape=`
      <polygon points="62,8 178,8 232,62 232,178 178,232 62,232 8,178 8,62" fill="#04070b" stroke="url(#gold-${color})" stroke-width="4.5"/>
      <polygon points="68,20 172,20 220,68 220,172 172,220 68,220 20,172 20,68" fill="url(#pg-${color})" stroke="url(#silver-${color})" stroke-width="1.6"/>
      <circle cx="120" cy="120" r="82" fill="${p.court}" stroke="url(#gold-${color})" stroke-width="2.6"/>
      <circle cx="120" cy="120" r="68" fill="none" stroke="#22d68d" stroke-width="1.3" stroke-dasharray="8 5" opacity=".75"/>
      <circle cx="120" cy="20" r="6.5" fill="url(#gold-${color})"/><circle cx="120" cy="220" r="6.5" fill="url(#gold-${color})"/>
      <circle cx="20" cy="120" r="6.5" fill="url(#gold-${color})"/><circle cx="220" cy="120" r="6.5" fill="url(#gold-${color})"/>
    `;
  }else if(color==='yellow'){
    styleShape=`
      <polygon points="120,6 184,18 222,56 234,120 222,184 184,222 120,234 56,222 18,184 6,120 18,56 56,18" fill="#04070b" stroke="url(#gold-${color})" stroke-width="4.5"/>
      <polygon points="66,22 174,22 218,66 218,174 174,218 66,218 22,174 22,66" fill="url(#pg-${color})" stroke="url(#silver-${color})" stroke-width="1.6"/>
      <polygon points="74,36 166,36 204,74 204,166 166,204 74,204 36,166 36,74" fill="${p.court}" stroke="url(#gold-${color})" stroke-width="2.6"/>
    `;
  }else{
    styleShape=`
      <polygon points="120,6 154,32 208,32 208,86 234,120 208,154 208,208 154,208 120,234 86,208 32,208 32,154 6,120 32,86 32,32 86,32" fill="#04070b" stroke="url(#gold-${color})" stroke-width="4.5"/>
      <polygon points="120,18 148,44 196,44 196,92 222,120 196,148 196,196 148,196 120,222 92,196 44,196 44,148 18,120 44,92 44,44 92,44" fill="url(#pg-${color})" stroke="url(#silver-${color})" stroke-width="1.6"/>
      <circle cx="120" cy="120" r="78" fill="${p.court}" stroke="url(#gold-${color})" stroke-width="2.6"/>
    `;
  }

  svg.innerHTML=`
    <defs>
      <linearGradient id="pg-${color}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.hi}"/>
        <stop offset="52%" stop-color="${p.wall}"/>
        <stop offset="100%" stop-color="${p.dark}"/>
      </linearGradient>
      <linearGradient id="gold-${color}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff4c4"/>
        <stop offset="50%" stop-color="#e2b857"/>
        <stop offset="100%" stop-color="#7c5613"/>
      </linearGradient>
      <linearGradient id="silver-${color}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f2f7fc"/>
        <stop offset="100%" stop-color="#607282"/>
      </linearGradient>
    </defs>
    ${styleShape}
    <line x1="120" y1="36" x2="120" y2="204" stroke="${p.hi}" stroke-width="1.5" opacity=".45"/>
    <line x1="36" y1="120" x2="204" y2="120" stroke="${p.hi}" stroke-width="1.5" opacity=".45"/>
    <polygon points="120,96 144,120 120,144 96,120" fill="#050b10" stroke="url(#gold-${color})" stroke-width="2.2"/>
    <circle cx="120" cy="120" r="6" fill="#22d68d"/>
  `;
  return svg;
}

function makeCenterSvg(){
  if(typeof document.createElementNS!=='function')return null;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','center-svg');
  svg.setAttribute('viewBox','0 0 120 120');
  svg.setAttribute('aria-hidden','true');
  const c0=colorHex(players[0]?.color||'red');
  const c1=colorHex(players[1]?.color||'green');
  const c2=colorHex(players[2]?.color||'yellow');
  const c3=colorHex(players[3]?.color||'blue');
  const studs=Array.from({length:8},(_,k)=>{
    const a=k*45*Math.PI/180;
    const x=(60+Math.cos(a)*53).toFixed(1),y=(60+Math.sin(a)*53).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="3.1" fill="${k%2===0?'#22d68d':'url(#cGold)'}" stroke="#04080d" stroke-width="1"/>`;
  }).join('');
  svg.innerHTML=`
    <defs>
      <linearGradient id="cGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff4c4"/>
        <stop offset="50%" stop-color="#e2b857"/>
        <stop offset="100%" stop-color="#7c5613"/>
      </linearGradient>
      <radialGradient id="cReactor" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#48ffba" stop-opacity=".85"/>
        <stop offset="52%" stop-color="#126845" stop-opacity=".6"/>
        <stop offset="100%" stop-color="#04080c" stop-opacity=".95"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="57" fill="#04080d" stroke="url(#cGold)" stroke-width="3"/>
    <g clip-path="circle(50px at 60px 60px)">
      <polygon points="0,0 60,0 60,60 0,60" fill="${c0}" opacity=".76"/>
      <polygon points="60,0 120,0 120,60 60,60" fill="${c1}" opacity=".76"/>
      <polygon points="60,60 120,60 120,120 60,120" fill="${c2}" opacity=".76"/>
      <polygon points="0,60 60,60 60,120 0,120" fill="${c3}" opacity=".76"/>
    </g>
    <polygon points="60,4 83,13 107,37 116,60 107,83 83,107 60,116 37,107 13,83 4,60 13,37 37,13" fill="none" stroke="url(#cGold)" stroke-width="2.4"/>
    <line x1="60" y1="6" x2="60" y2="114" stroke="#d5e2ee" stroke-width="1.8" opacity=".82"/>
    <line x1="6" y1="60" x2="114" y2="60" stroke="#d5e2ee" stroke-width="1.8" opacity=".82"/>
    <circle cx="60" cy="60" r="50" fill="none" stroke="#fff3b8" stroke-width="1.2" opacity=".76"/>
    ${studs}
    <circle cx="60" cy="60" r="32" fill="url(#cReactor)" stroke="url(#cGold)" stroke-width="2.8"/>
    <circle cx="60" cy="60" r="25" fill="none" stroke="#22d68d" stroke-width="1.4" stroke-dasharray="5 3" opacity=".88"/>
    <polygon points="60,26 67,50 94,60 67,70 60,94 53,70 26,60 53,50" fill="url(#cGold)" stroke="#07120e" stroke-width="1"/>
    <polygon points="41,41 60,51 79,41 69,60 79,79 60,69 41,79 51,60" fill="#e6f2fa" stroke="#07120e" stroke-width=".8" opacity=".88"/>
    <circle cx="60" cy="60" r="14" fill="#072219" stroke="#22d68d" stroke-width="2"/>
    <circle cx="60" cy="60" r="5.5" fill="url(#cGold)"/>
  `;
  return svg;
}

function build(){
  const board=$('#board');board.innerHTML='';
  pathCellEls=new Array(TRACK_LEN);
  laneCellEls=[[],[],[],[]];
  const arenaSvg=makeArenaArchitectureSvg();
  if(arenaSvg)board.appendChild(arenaSvg);

  const startOwner=new Map();
  starts.forEach((sq,pi)=>startOwner.set(sq,pi));

  for(let i=0;i<TRACK_LEN;i++){
    const cell=document.createElement('div');
    cell.className='cell path';
    cell.dataset.path=String(i);
    const [x,y]=arenaPathXY[i];
    cell.style.left=x+'%';
    cell.style.top=y+'%';
    if(safe.includes(i))cell.classList.add('safe');
    if(startOwner.has(i)){
      const owner=startOwner.get(i);
      const [nx,ny]=arenaPathXY[(i+1)%TRACK_LEN];
      const deg=Math.round(Math.atan2(ny-y,nx-x)*180/Math.PI);
      cell.classList.add('start-square','start-'+players[owner].color);
      cell.dataset.dir=String(owner);
      if(cell.style&&typeof cell.style.setProperty==='function')cell.style.setProperty('--gate-rot',`${deg}deg`);
    }
    if(public.includes(i)){cell.classList.add('public-square');cell.textContent='✦';}
    pathCellEls[i]=cell;
    board.appendChild(cell);
  }

  for(let pi=0;pi<4;pi++){
    for(let j=0;j<LANE_LEN;j++){
      const cell=document.createElement('div');
      cell.className='cell home-lane';
      const [x,y]=arenaLaneXY[pi][j];
      cell.style.left=x+'%';
      cell.style.top=y+'%';
      cell.style.background=colorHex(players[pi].color);
      laneCellEls[pi][j]=cell;
      board.appendChild(cell);
    }
  }

  players.forEach((pl,pi)=>{
    const yard=document.createElement('div');
    yard.className=`base-yard quad-${pi} ${pl.color}`;
    yard.dataset.player=String(pi);
    for(let k=0;k<4;k++){
      const slot=document.createElement('i');
      slot.className='base-slot';
      slot.dataset.slot=String(k);
      yard.appendChild(slot);
    }
    const palaceSvg=makePalaceSvg(pl.color);
    if(palaceSvg)yard.appendChild(palaceSvg);
    ['t-nw','t-ne','t-sw','t-se'].forEach(posCls=>{
      const turret=document.createElement('span');
      turret.className=`palace-turret ${posCls}`;
      yard.appendChild(turret);
    });
    board.appendChild(yard);
  });
  const center=document.createElement('div');
  center.className='center-mark';
  const finLayer=document.createElement('div');
  finLayer.className='center-finished';
  center.appendChild(finLayer);
  const centerSvg=makeCenterSvg();
  if(centerSvg)center.appendChild(centerSvg);
  const centerGlyph=document.createElement('span');
  centerGlyph.className='center-glyph';
  centerGlyph.textContent='♔';
  center.appendChild(centerGlyph);
  board.appendChild(center);
  render();
}

function hasClass(el,cls){
  if(!el)return false;
  if(el.classList&&typeof el.classList.contains==='function')return el.classList.contains(cls);
  const raw=el.className&&typeof el.className==='object'&&'baseVal'in el.className?el.className.baseVal:el.className;
  return typeof raw==='string'&&raw.split(' ').includes(cls);
}

function removePieceNodes(node){
  if(!node||!node.children)return;
  const children=Array.from(node.children);
  for(const ch of children){
    if(hasClass(ch,'piece')){
      if(typeof ch.remove==='function')ch.remove();
      continue;
    }
    removePieceNodes(ch);
  }
}

function makePieceEl(pi,piece,pl,extraClass=''){
  const el=document.createElement('div');
  el.className=`piece ${pl.color}${pl.frozen?' frozen':''}${extraClass?' '+extraClass:''}`;
  el.dataset.player=String(pi);
  el.dataset.piece=String(piece);
  renderedPieceEls.push(el);
  return el;
}

function syncDieState(){
  const dieBox=$('#die');
  const total=activeTotal();
  const isBotTurn=!!(players[turn]?.active!==false&&players[turn]?.isBot);
  if(dieBox){
    const activeColor=players[turn]?.color||'gold';
    if(dieBox.dataset)dieBox.dataset.turnColor=activeColor;
    const locked=paused||rolling||diceRolling||resolvingWait||die!==null||pendingMove!==null||pendingRoyal!==null||finished.length>=total||isBotTurn;
    if(dieBox.classList){
      if(locked)dieBox.classList.add('busy');
      else dieBox.classList.remove('busy');
    }
    if(dieBox.setAttribute)dieBox.setAttribute('aria-disabled',String(locked));
  }
  const rollBtn=$('#roll');
  if(rollBtn)rollBtn.disabled=paused||rolling||resolvingWait||die!==null||pendingMove!==null||finished.length>=total||pendingRoyal!==null||isBotTurn;
  if(typeof syncFloatingDice==='function')syncFloatingDice();
}

function cellElForPos(pi,pos){
  if(pos>=0&&pos<TRACK_LEN)return pathCellEls[absIndex(pi,pos)]||null;
  if(pos>=TRACK_LEN&&pos<FINISH_POS)return (laneCellEls[pi]&&laneCellEls[pi][pos-TRACK_LEN])||null;
  return null;
}
function arenaPosPct(pi,pos){
  if(pos>=0&&pos<TRACK_LEN)return arenaPathXY[absIndex(pi,pos)];
  if(pos>=TRACK_LEN&&pos<FINISH_POS)return arenaLaneXY[pi][pos-TRACK_LEN];
  return [50,50];
}
function arenaSlotPct(pi,piece){
  const c=arenaPalaceCenters[pi]||[50,50],o=arenaSlotOffsets[piece]||[0,0];
  return [c[0]+o[0],c[1]+o[1]];
}

function render(){
  const board=$('#board');
  while(renderedPieceEls.length){
    const el=renderedPieceEls.pop();
    if(el&&typeof el.remove==='function')el.remove();
  }
  if(typeof board.querySelectorAll==='function'){
    const found=board.querySelectorAll('.piece');
    if(found&&found.length)found.forEach(x=>x.remove());
  }

  const total=activeTotal();
  const legalPieces=new Set(pendingMove&&pendingMove.pi===turn?pendingMove.options.map(m=>m.piece):[]);
  const activeRoyals=new Set(royalCell.filter(x=>x!==null));
  for(let sq=0;sq<TRACK_LEN;sq++){
    const c=pathCellEls[sq];
    if(!c)continue;
    if(c.classList){
      c.classList.remove('legal-cell','royal-square','royal-pick');
      if(activeRoyals.has(sq))c.classList.add('royal-square');
      if(pendingRoyal)c.classList.add('royal-pick');
    }
  }
  for(let pi=0;pi<4;pi++){
    for(let j=0;j<LANE_LEN;j++){
      const lc=laneCellEls[pi]&&laneCellEls[pi][j];
      if(lc&&lc.classList)lc.classList.remove('legal-cell');
    }
  }

  const cellGroups=new Map();
  const yardList=[];
  for(const ch of board.children){
    if(hasClass(ch,'base-yard'))yardList.push(ch);
  }
  const centerEl=Array.from(board.children).find(ch=>hasClass(ch,'center-mark'));
  const finLayer=centerEl&&centerEl.children&&centerEl.children[0];

  players.forEach((pl,pi)=>{
    const isActiveSeat=pl.active!==false;
    const yard=yardList[pi];
    if(yard&&yard.classList){
      yard.classList.remove('active-turn','is-frozen','is-finished','is-inactive');
      if(!isActiveSeat)yard.classList.add('is-inactive');
      else if(pi===turn&&finished.length<total)yard.classList.add('active-turn');
      if(pl.frozen)yard.classList.add('is-frozen');
      if(finished.includes(pi))yard.classList.add('is-finished');
      for(let k=0;k<4;k++){
        const sEl=yard.children&&yard.children[k];
        if(sEl&&sEl.classList){
          sEl.classList.remove('legal-slot');
          if(isActiveSeat&&pi===turn&&pl.pieces[k]===-1&&legalPieces.has(k))sEl.classList.add('legal-slot');
        }
      }
      const prevBadge=Array.from(yard.children).find(ch=>hasClass(ch,'yard-badge'));
      if(prevBadge)prevBadge.remove();
      const prevRole=Array.from(yard.children).find(ch=>hasClass(ch,'palace-role-badge'));
      if(prevRole)prevRole.remove();
      const prevEmoji=Array.from(yard.children).find(ch=>hasClass(ch,'palace-emoji'));
      if(prevEmoji)prevEmoji.remove();
      let badgeSymbol='';
      if(finished.includes(pi))badgeSymbol=rankMedals[finished.indexOf(pi)]||'🏆';
      else if(pl.frozen)badgeSymbol='❄️';
      else if(royalCell[pi]!==null)badgeSymbol='👑';
      if(badgeSymbol){
        const badge=document.createElement('span');
        badge.className='yard-badge';
        badge.textContent=badgeSymbol;
        yard.appendChild(badge);
      }
      if(isActiveSeat&&pl.isBot){
        const roleBadge=document.createElement('span');
        roleBadge.className='palace-role-badge';
        roleBadge.textContent='🤖';
        yard.appendChild(roleBadge);
      }
      if(isActiveSeat){
        const emojiEl=document.createElement('span');
        emojiEl.className='palace-emoji';
        emojiEl.textContent=finished.includes(pi)?'👑':(lastEmoji[pi]||'👋');
        yard.appendChild(emojiEl);
      }
    }

    if(!isActiveSeat)return;

    let finCount=0;
    pl.pieces.forEach((pos,piece)=>{
      if(pos===-1){
        const slot=yard&&yard.children&&yard.children[piece];
        if(slot){
          const extra=(pi===turn&&legalPieces.has(piece))?'legal-piece':'';
          slot.appendChild(makePieceEl(pi,piece,pl,extra));
        }
        return;
      }
      if(pos===FINISH_POS){
        if(finLayer){
          const fp=makePieceEl(pi,piece,pl,'finished-piece');
          const [bx,by]=finishCoords[pi];
          const [dx,dy]=finishClusterOffsets[finCount%4]||[0,0];
          fp.style.left=`${bx+dx}%`;
          fp.style.top=`${by+dy}%`;
          finLayer.appendChild(fp);
          finCount++;
        }
        return;
      }
      const cell=cellElForPos(pi,pos);
      if(!cell)return;
      if(!cellGroups.has(cell))cellGroups.set(cell,[]);
      cellGroups.get(cell).push({pi,piece,pl,pos});
    });
  });

  cellGroups.forEach((items,cell)=>{
    const stacked=items.length>1;
    let hasLegalInCell=false;
    items.forEach((item,idx)=>{
      const parts=[];
      if(stacked)parts.push(`stacked s-${idx%4}`);
      if(item.pi===turn&&legalPieces.has(item.piece)){
        parts.push('legal-piece');
        hasLegalInCell=true;
      }
      const el=makePieceEl(item.pi,item.piece,item.pl,parts.join(' '));
      if(item.pi===turn&&!finished.includes(item.pi)&&!item.pl.frozen&&el.classList)el.classList.add('turn-piece');
      if(royalPiece[item.pi]===item.piece&&royalCell[item.pi]!==null&&item.pos<TRACK_LEN&&absIndex(item.pi,item.pos)===royalCell[item.pi]){
        el.classList.add('protected');
      }
      cell.appendChild(el);
    });
    if(hasLegalInCell&&cell.classList)cell.classList.add('legal-cell');
  });

  if($('#turnName'))$('#turnName').textContent=players[turn]?.name||'—';
  if($('#turnEmoji'))$('#turnEmoji').textContent=lastEmoji[turn]||'👋';
  if(die!==null&&!diceRolling)settleDice(die,false);
  syncDieState();
  save();
}

function colorHex(c){return {red:'#b82931',green:'#12784f',yellow:'#c6951d',blue:'#1f5ca8'}[c]||'#777';}
function msg(t){const s=$('#status');if(s)s.textContent=t;}
function protectedOpponentPiece(oi,idx,progress){return royalCell[oi]!==null&&royalPiece[oi]===idx&&progress>=0&&progress<TRACK_LEN&&absIndex(oi,progress)===royalCell[oi];}
function isForbiddenSixHavenEntry(fromPos,n){
  if(n!==6||fromPos<0||fromPos>=FINISH_POS)return false;
  const toPos=fromPos+n;
  if(toPos>FINISH_POS)return false;
  return (fromPos<TRACK_LEN&&toPos>=TRACK_LEN)||toPos===FINISH_POS;
}
function validateMoveRequest(pi,pieceIdx,roll,candidateMove=null,opts={}){
  const allowTurnOverride=!!opts.allowTurnOverride;
  const ignorePause=!!opts.ignorePause;
  const skipActiveRollCheck=!!opts.skipActiveRollCheck;
  const assumeUnfrozen=!!opts.assumeUnfrozen;
  const ignorePendingRoyal=!!opts.ignorePendingRoyal;
  if(!Array.isArray(players)||players.length!==4)return {ok:false,violated:false,reason:'invalid_match_state'};
  if(finished.length>=activeTotal())return {ok:false,violated:false,reason:'match_finished'};
  if(!ignorePause&&paused)return {ok:false,violated:false,reason:'game_paused'};
  if(!ignorePendingRoyal&&pendingRoyal!==null)return {ok:false,violated:false,reason:'pending_royal'};
  if(!Number.isInteger(roll)||roll<1||roll>6)return {ok:false,violated:false,reason:'invalid_roll'};
  if(!skipActiveRollCheck&&currentRoll!==null&&currentRoll!==roll)return {ok:false,violated:false,reason:'roll_mismatch'};
  if(!Number.isInteger(pi)||pi<0||pi>3)return {ok:false,violated:false,reason:'invalid_player'};
  const p=players[pi];
  if(!p||p.active===false)return {ok:false,violated:false,reason:'inactive_player'};
  if(finished.includes(pi))return {ok:false,violated:false,reason:'player_finished'};
  if(!allowTurnOverride&&pi!==turn)return {ok:false,violated:false,reason:'wrong_turn'};
  if(!Number.isInteger(pieceIdx)||pieceIdx<0||pieceIdx>3)return {ok:false,violated:false,reason:'invalid_piece'};
  const fromPos=p.pieces[pieceIdx];
  if(!Number.isInteger(fromPos)||fromPos<-1||fromPos>FINISH_POS)return {ok:false,violated:false,reason:'corrupt_piece_pos'};
  if(fromPos===FINISH_POS)return {ok:false,violated:false,reason:'piece_already_finished'};
  if(p.frozen&&!assumeUnfrozen&&!unfreezeAllowed(pi,roll)&&roll!==6)return {ok:false,violated:false,reason:'player_frozen'};
  if(fromPos===-1){
    if(roll!==6)return {ok:false,violated:false,reason:'release_requires_six'};
    if(candidateMove){
      if(candidateMove.release===false)return {ok:false,violated:false,reason:'tampered_release_flag'};
      if(candidateMove.to!==undefined&&candidateMove.to!==0)return {ok:false,violated:false,reason:'tampered_destination'};
    }
    return {ok:true,violated:false,reason:'ok',move:{piece:pieceIdx,release:true,to:0,from:-1}};
  }
  if(candidateMove&&candidateMove.release===true)return {ok:false,violated:false,reason:'tampered_release_flag'};
  if(isForbiddenSixHavenEntry(fromPos,roll)){
    return {ok:false,violated:true,reason:'forbidden_six_haven_entry',from:fromPos,to:fromPos+roll};
  }
  if(fromPos+roll>FINISH_POS)return {ok:false,violated:false,reason:'overshoot'};
  if(candidateMove&&candidateMove.to!==undefined&&candidateMove.to!==fromPos+roll)return {ok:false,violated:false,reason:'tampered_destination'};
  return {ok:true,violated:false,reason:'ok',move:{piece:pieceIdx,release:false,to:fromPos+roll,from:fromPos}};
}
function moves(pi,n){
  const p=players[pi],list=[];
  if(!p||p.active===false||finished.includes(pi)||p.frozen)return list;
  for(let i=0;i<4;i++){
    const check=validateMoveRequest(pi,i,n,null,{allowTurnOverride:true,skipActiveRollCheck:true,ignorePause:true,ignorePendingRoyal:true,assumeUnfrozen:true});
    if(check.ok)list.push({piece:check.move.piece,release:check.move.release,to:check.move.to});
  }
  return list;
}
function forbiddenSixMoves(pi,n){
  let p=players[pi],list=[];
  if(!p||p.active===false||finished.includes(pi)||n!==6)return list;
  p.pieces.forEach((v,i)=>{
    if(v>=0&&v<FINISH_POS&&v+n<=FINISH_POS&&isForbiddenSixHavenEntry(v,n))list.push({piece:i,from:v,to:v+n});
  });
  return list;
}
function getMostAdvancedFieldPiece(pi){
  const p=players[pi];
  if(!p)return null;
  let bestIdx=null,bestPos=-1;
  p.pieces.forEach((v,idx)=>{
    if(v>=0&&v<TRACK_LEN&&v>bestPos){
      bestPos=v;
      bestIdx=idx;
    }
  });
  return bestIdx;
}
function applyForbiddenSixPenalty(pi){
  const p=players[pi];
  if(!p)return {penalizedPiece:null};
  const victimIdx=getMostAdvancedFieldPiece(pi);
  if(victimIdx!==null){
    p.pieces[victimIdx]=-1;
    syncRoyalProtection(pi);
    lastEmoji[pi]='😭';
    playEventSfx('penaltyReturn',{eventId:`forb6:${matchGen}:${sfxRollSeq}:${pi}:${victimIdx}`,dedupWindowMs:70});
    triggerVibrate(35);
    pulseReturnBase([{player:pi,piece:victimIdx}]);
    return {penalizedPiece:victimIdx};
  }
  playFreezeSfx({eventId:`forb6none:${matchGen}:${sfxRollSeq}:${pi}`,dedupWindowMs:70});
  return {penalizedPiece:null};
}
function handleForbiddenSixViolation(pi,pieceIdx,roll){
  const p=players[pi];
  if(!p)return {violated:false,cancelled:false,penalizedPiece:null};
  pendingMove=null;
  rolling=false;
  const res=applyForbiddenSixPenalty(pi);
  sixStreak[pi]=0;
  p.frozen=false;
  matchTurns++;
  msg(res.penalizedPiece!==null
    ?`مخالفة! يُمنع دخول بر الأمان بالرقم 6؛ أُعيد حجر ${p.name} الأكثر تقدماً إلى القاعدة.`
    :`مخالفة! يُمنع دخول بر الأمان بالرقم 6؛ أُلغيت الحركة.`);
  advance();
  return {violated:true,cancelled:true,penalizedPiece:res.penalizedPiece};
}

let lastCapturedSlots=[];
function captureAt(pi,to){
  lastCapturedSlots=[];
  if(to<0||to>=TRACK_LEN)return false;
  let square=absIndex(pi,to);
  if(safe.includes(square)||public.includes(square))return false;
  let captured=[];
  players.forEach((op,oi)=>{
    if(oi===pi||op.active===false||finished.includes(oi))return;
    op.pieces.forEach((v,idx)=>{
      if(v>=0&&v<TRACK_LEN&&absIndex(oi,v)===square&&!protectedOpponentPiece(oi,idx,v)){
        op.pieces[idx]=-1;
        captured.push({player:oi,piece:idx});
        lastCapturedSlots.push({player:oi,piece:idx});
        lastEmoji[oi]='😭';
      }
    });
  });
  if(captured.length>0&&players[pi]){
    players[pi].matchCaptures=(players[pi].matchCaptures||0)+captured.length;
    checkLiveAchievementCapture(pi);
  }
  return captured.length>0;
}

function canCaptureMove(pi,m){return m.to>=0&&m.to<TRACK_LEN&&!safe.includes(absIndex(pi,m.to))&&!public.includes(absIndex(pi,m.to))&&players.some((op,oi)=>oi!==pi&&op.active!==false&&!finished.includes(oi)&&op.pieces.some((v,idx)=>v>=0&&v<TRACK_LEN&&absIndex(oi,v)===absIndex(pi,m.to)&&!protectedOpponentPiece(oi,idx,v)));}
function hasCaptureOpportunity(pi,n){if(!players[pi]||players[pi].active===false||finished.includes(pi))return false;const wasFrozen=players[pi].frozen;if(wasFrozen)players[pi].frozen=false;const found=moves(pi,n).some(m=>canCaptureMove(pi,m));players[pi].frozen=wasFrozen;return found;}
function freezePenalty(pi){
  if(royalCell[pi]!==null){
    royalCell[pi]=null;royalPiece[pi]=null;
    playEventSfx('royalAction',{eventId:`roySave:${matchGen}:${sfxRollSeq}:${pi}`,dedupWindowMs:70});
    return 'استهلكت الحماية الملكية ومنعت التجميد.';
  }
  players[pi].frozen=true;
  playFreezeSfx({eventId:`frzPen:${matchGen}:${sfxRollSeq}:${pi}`,dedupWindowMs:70});
  return 'تم تجميد قطع اللاعب وفق قانون الصياد.';
}
function activeCount(pi){return players[pi].pieces.filter(v=>v>=0&&v<FINISH_POS).length;}
function unfreezeAllowed(pi,n){return activeCount(pi)===1||hasCaptureOpportunity(pi,n);}

function isSquareThreatened(pi,sq){
  if(safe.includes(sq)||public.includes(sq)||royalCell[pi]===sq)return false;
  for(let oi=0;oi<players.length;oi++){
    if(oi===pi||players[oi].active===false||finished.includes(oi))continue;
    for(const v of players[oi].pieces){
      if(v>=0&&v<TRACK_LEN){
        const oSq=absIndex(oi,v);
        const dist=(sq-oSq+TRACK_LEN)%TRACK_LEN;
        if(dist>=1&&dist<=6)return true;
      }
    }
  }
  return false;
}

function pickSmartBotMove(pi,n,difficulty='hard'){
  const options=moves(pi,n).filter(m=>validateMoveRequest(pi,m.piece,n,m,{allowTurnOverride:true,skipActiveRollCheck:true,ignorePause:true,assumeUnfrozen:true}).ok);
  if(!options.length)return null;
  if(options.length===1)return options[0];
  if(difficulty==='easy'){
    const caps=options.filter(m=>canCaptureMove(pi,m));
    if(caps.length&&Math.random()<0.65)return caps[0];
    return options[Math.floor(Math.random()*options.length)];
  }
  const hasCap=hasCaptureOpportunity(pi,n);
  const outCount=activeCount(pi);
  const scored=options.map(m=>{
    let score=m.to*2.0;
    const cur=players[pi].pieces[m.piece];
    if(m.to===FINISH_POS){
      score+=1000;
      if(players[pi].pieces.every((v,idx)=>idx===m.piece||v===FINISH_POS))score+=250;
    }
    if(canCaptureMove(pi,m)){
      score+=860;
    }else if(hasCap){
      score-=720;
    }
    if(m.to>=TRACK_LEN&&m.to<FINISH_POS)score+=340;
    if(m.release){
      score+=outCount===0?500:(outCount===1?260:140);
    }
    const destAbs=m.to>=0&&m.to<TRACK_LEN?absIndex(pi,m.to):-1;
    if(destAbs>=0){
      if(safe.includes(destAbs)||public.includes(destAbs)||royalCell[pi]===destAbs)score+=220;
      else if(isSquareThreatened(pi,destAbs))score-=(difficulty==='hard'?190:90);
    }
    if(cur>=0&&cur<TRACK_LEN){
      const curAbs=absIndex(pi,cur);
      if(isSquareThreatened(pi,curAbs))score+=165;
      if((safe.includes(curAbs)||public.includes(curAbs))&&destAbs>=0&&!safe.includes(destAbs)&&!public.includes(destAbs))score-=75;
    }
    if(difficulty==='medium')score+=(Math.random()-0.5)*70;
    return {m,score};
  });
  scored.sort((a,b)=>b.score-a.score);
  return scored[0].m;
}

function pickBotRoyalSquare(pi){
  const candidates=[];
  players[pi].pieces.forEach(pos=>{
    if(pos>=0&&pos<TRACK_LEN){
      const sq=absIndex(pi,pos);
      const isAlreadySafe=safe.includes(sq)||public.includes(sq);
      candidates.push({sq,score:(isAlreadySafe?10:120)+pos});
    }
  });
  if(candidates.length){
    candidates.sort((a,b)=>b.score-a.score);
    return candidates[0].sq;
  }
  return (starts[pi]+14)%TRACK_LEN;
}

function executeBotRoyalChoice(pi){
  if(!pendingRoyal||pendingRoyal.pi!==pi)return;
  const sq=pickBotRoyalSquare(pi);
  royalCell[pi]=sq;
  royalPiece[pi]=players[pi].pieces.findIndex(v=>v>=0&&v<TRACK_LEN&&absIndex(pi,v)===sq);
  if(royalPiece[pi]<0)royalPiece[pi]=null;
  const pending=pendingRoyal;pendingRoyal=null;skipRoyalSixCount=true;
  playEventSfx('royalAction',{eventId:`royBot:${matchGen}:${sfxRollSeq}:${pi}:${sq}`,dedupWindowMs:70});
  msg('');render();
  resolveRoll(pending.roll,{interactive:false});
}

function maybeScheduleBotTurn(){
  if(currentScreen!=='game'||paused||rolling||diceRolling||resolvingWait||die!==null||pendingMove!==null||pendingRoyal!==null)return;
  if(finished.length>=activeTotal())return;
  const pl=players[turn];
  if(!pl||pl.active===false||!pl.isBot||finished.includes(turn))return;
  const gen=matchGen;
  waitPausable(460,gen,()=>{
    if(gen!==matchGen||currentScreen!=='game'||paused)return;
    if(players[turn]?.isBot&&!rolling&&!diceRolling&&!resolvingWait&&die===null&&!pendingMove&&!pendingRoyal){
      executeRollFlow(true);
    }
  });
}

function advance(){
  die=null;currentRoll=null;pendingMove=null;rolling=false;diceRolling=false;resolvingWait=false;
  const total=activeTotal();
  if(finished.length>=total){render();return;}
  let n=0;
  do{turn=(turn+1)%4;n++;}while((players[turn]?.active===false||finished.includes(turn))&&n<4);
  render();
  maybeScheduleBotTurn();
}
function finishIfWon(pi){
  if(players[pi]&&players[pi].active!==false&&players[pi].pieces.every(v=>v===FINISH_POS)&&!finished.includes(pi)){
    finished.push(pi);
    checkLiveAchievementAllPieces(pi);
    return true;
  }
  return false;
}
function syncRoyalProtection(pi){if(royalCell[pi]===null)return;const current=royalPiece[pi];if(current!==null){const pos=players[pi].pieces[current];if(pos>=0&&pos<TRACK_LEN&&absIndex(pi,pos)===royalCell[pi])return;}royalPiece[pi]=players[pi].pieces.findIndex(v=>v>=0&&v<TRACK_LEN&&absIndex(pi,v)===royalCell[pi]);if(royalPiece[pi]<0)royalPiece[pi]=null;}
function coordForAnimation(pi,pos){if(pos===FINISH_POS)pos=FINISH_POS-1;return posCoord(pi,pos);}

function findRenderedPiece(container,pi,piece){
  if(!container||typeof container.querySelectorAll!=='function')return null;
  const list=[...container.querySelectorAll('.piece')];
  return list.find(x=>x.dataset&&x.dataset.player===String(pi)&&x.dataset.piece===String(piece))||null;
}

function pulsePathCell(pi,pos,colorName){
  if(pos<0||pos>=FINISH_POS)return;
  const c=cellElForPos(pi,pos);
  if(!c||!c.classList)return;
  const colCls=`lit-${colorName||'yellow'}`;
  c.classList.remove('path-lit','lit-red','lit-green','lit-yellow','lit-blue');
  void c.offsetWidth;
  c.classList.add('path-lit',colCls);
  setTimeout(()=>{if(c.classList)c.classList.remove('path-lit',colCls);},420);
}

function animatePiece(pi,piece,from,to,isRelease){
  const gen=matchGen;
  return new Promise(resolve=>{
    const board=$('#board');
    const colorName=players[pi]?.color||'yellow';
    const [sx,sy]=isRelease?arenaSlotPct(pi,piece):arenaPosPct(pi,from);
    const yard=board.querySelector(`.base-yard.quad-${pi}`)||board.querySelector(`.base-yard.${colorName}`);
    const slot=isRelease&&yard&&yard.children?yard.children[piece]:null;
    const startCell=isRelease?null:cellElForPos(pi,from);
    const token=document.createElement('div');
    token.className=`piece moving-token ${colorName}`;
    token.style.cssText=`position:absolute;left:${sx}%;top:${sy}%;width:5.4%;height:5.4%;transform:translate(-50%,-50%) scale(1.12);z-index:35;pointer-events:none;transition:left 160ms cubic-bezier(.18,.78,.22,1),top 160ms cubic-bezier(.18,.78,.22,1),transform 160ms ease;`;
    board.appendChild(token);

    let oldPiece=null;
    if(isRelease&&slot){
      oldPiece=findRenderedPiece(slot,pi,piece);
    }else if(startCell){
      oldPiece=findRenderedPiece(startCell,pi,piece);
      pulsePathCell(pi,from,colorName);
    }
    if(oldPiece)oldPiece.style.visibility='hidden';

    const route=[];
    if(isRelease)route.push(0);
    else for(let k=from+1;k<=to;k++)route.push(k);
    if(!route.length)route.push(to);

    let i=0;
    const step=()=>{
      if(gen!==matchGen){
        token.remove();
        if(oldPiece)oldPiece.style.visibility='';
        resolve();
        return;
      }
      if(i>=route.length){
        token.remove();
        if(oldPiece)oldPiece.style.visibility='';
        resolve();
        return;
      }
      const pos=route[i++];
      const [tx,ty]=arenaPosPct(pi,pos);
      token.style.left=tx+'%';
      token.style.top=ty+'%';
      token.style.transform=i===route.length
        ?'translate(-50%,-50%) scale(1)'
        :'translate(-50%,-50%) scale(1.16)';
      pulsePathCell(pi,pos,colorName);
      playStepTick();
      waitPausable(170,gen,step);
    };

    if(typeof requestAnimationFrame==='function'){
      requestAnimationFrame(()=>requestAnimationFrame(()=>waitPausable(0,gen,step)));
    }else{
      waitPausable(0,gen,step);
    }
  });
}

function visualPulse(pi,pos,kind){
  const cell=cellElForPos(pi,pos);if(!cell||!cell.classList)return;
  const cls=kind==='capture'?'effect-capture':'effect-finish';
  cell.classList.remove(cls);void cell.offsetWidth;cell.classList.add(cls);
  setTimeout(()=>{if(cell.classList)cell.classList.remove(cls);},900);
}

function pulseReturnBase(slots){
  const board=$('#board');if(!board||!slots||!slots.length)return;
  const yards=Array.from(board.children).filter(ch=>hasClass(ch,'base-yard'));
  slots.forEach(({player,piece})=>{
    const yard=yards[player];
    const slot=yard&&yard.children&&yard.children[piece];
    if(slot&&slot.classList){
      slot.classList.remove('effect-return-base');void slot.offsetWidth;slot.classList.add('effect-return-base');
      setTimeout(()=>{if(slot.classList)slot.classList.remove('effect-return-base');},800);
    }
  });
}

function perform(m,n,hadCapture,temporaryRecovery){
  if(paused||rolling||diceRolling||pendingRoyal!==null||resolvingWait)return false;
  const pi=turn,p=players[pi];
  const preCheck=validateMoveRequest(pi,m?.piece,n,m,{assumeUnfrozen:true});
  if(preCheck.violated){
    handleForbiddenSixViolation(pi,m.piece,n);
    return false;
  }
  if(!preCheck.ok)return false;
  const cm=preCheck.move;
  const gen=matchGen;
  const piece=cm.piece,to=cm.to,old=cm.from,isRelease=cm.release;
  const snap={gen,pi,piece,from:old,to,release:isRelease,roll:n};
  const hadAnyOut=p.pieces.some(v=>v>=0);
  const expectedCapture=canCaptureMove(pi,cm);
  const moveEventId=`mv:${gen}:${sfxRollSeq}:${pi}:${piece}:${old}->${to}:${n}`;
  if(to===FINISH_POS){
    const completesAll=p.pieces.every((v,i)=>i===piece||v===FINISH_POS);
    if(completesAll){
      playEventSfx(finished.length===0?'winFirst':'winFinish',{eventId:moveEventId,dedupWindowMs:70});
      triggerVibrate([40,30,60]);
    }else{
      playEventSfx('finish',{eventId:moveEventId,dedupWindowMs:70});
      triggerVibrate(25);
    }
  }else if(expectedCapture){
    playEventSfx('capture',{eventId:moveEventId,dedupWindowMs:70});
    triggerVibrate(35);
  }else if(isRelease){
    playEventSfx('release',{eventId:moveEventId,dedupWindowMs:70});
    triggerVibrate(18);
  }
  rolling=true;syncDieState();
  animatePiece(pi,piece,old,to,isRelease).then(()=>{
    if(gen!==matchGen)return;
    const curPlayer=players[snap.pi];
    if(paused||turn!==snap.pi||!curPlayer||curPlayer.active===false||finished.includes(snap.pi)||curPlayer.pieces[snap.piece]!==snap.from){
      rolling=false;pendingMove=null;syncDieState();render();return;
    }
    const postCheck=validateMoveRequest(snap.pi,snap.piece,snap.roll,cm,{assumeUnfrozen:true});
    if(!postCheck.ok){
      rolling=false;pendingMove=null;
      if(postCheck.violated){handleForbiddenSixViolation(snap.pi,snap.piece,snap.roll);return;}
      syncDieState();render();return;
    }
    rolling=false;curPlayer.pieces[piece]=to;curPlayer.frozen=false;
    let caught=to<TRACK_LEN&&captureAt(pi,to);
    if(caught){
      visualPulse(pi,to,'capture');
      pulseReturnBase(lastCapturedSlots);
    }
    if(to===FINISH_POS)visualPulse(pi,FINISH_POS-1,'finish');
    syncRoyalProtection(pi);
    const finishedCount=curPlayer.pieces.filter(v=>v===FINISH_POS).length;
    if(isRelease&&!hadAnyOut)lastEmoji[pi]='😎';
    else if(finishedCount>=2)lastEmoji[pi]='🥳';
    else lastEmoji[pi]='🔥';
    if(to>=TRACK_LEN-4&&to<FINISH_POS)lastEmoji[pi]='🏃';
    if(to===FINISH_POS)lastEmoji[pi]='🥳';
    if(caught)lastEmoji[pi]='😈';
    let text=`تحركت قطعة ${curPlayer.name}`;
    if(isRelease)text=`خرجت قطعة ${curPlayer.name}`;
    if(caught)text+=' أكل';
    if(to===FINISH_POS)text+=' نهاية';
    if(hadCapture&&!caught&&!temporaryRecovery)text+=' '+freezePenalty(pi);
    if(temporaryRecovery&&!caught)text+=' فك تجميد';
    const won=finishIfWon(pi);
    if(won)lastEmoji[pi]='👑';
    matchTurns++;msg(text);
    const total=activeTotal();
    if(finished.length>=total){
      die=null;currentRoll=null;pendingMove=null;render();
      finalizeMatchStats();
      waitPausable(650,gen,()=>{if(currentScreen==='game'&&finished.length>=total)showResultsModal();});
      return;
    }
    if(n===6&&!curPlayer.frozen&&!finished.includes(pi)){
      die=null;currentRoll=null;pendingMove=null;render();
      maybeScheduleBotTurn();
    }else advance();
  });
  return true;
}

function selectPieceMove(pieceIdx){
  if(paused||!pendingMove||rolling||diceRolling||pendingRoyal!==null||resolvingWait)return false;
  const pm=pendingMove;
  if(pm.pi!==turn)return false;
  const chosen=pm.options.find(m=>m.piece===pieceIdx)||null;
  const check=validateMoveRequest(pm.pi,pieceIdx,pm.roll,chosen,{assumeUnfrozen:true});
  if(check.violated){
    handleForbiddenSixViolation(pm.pi,pieceIdx,pm.roll);
    return false;
  }
  if(!check.ok||!chosen)return false;
  pendingMove=null;
  return perform(check.move,pm.roll,pm.hadCapture,pm.recovering);
}
function attemptPieceMove(pi,pieceIdx,roll){
  if(paused||rolling||diceRolling||pendingRoyal!==null||resolvingWait){
    return {ok:false,violated:false,cancelled:false,penalizedPiece:null,reason:'busy_or_paused'};
  }
  const check=validateMoveRequest(pi,pieceIdx,roll,null,{assumeUnfrozen:false});
  if(check.violated){
    pendingMove=null;
    const res=handleForbiddenSixViolation(pi,pieceIdx,roll);
    return {ok:false,reason:check.reason,...res};
  }
  if(!check.ok){
    return {ok:false,violated:false,cancelled:false,penalizedPiece:null,reason:check.reason};
  }
  if(pendingMove&&pendingMove.pi===pi&&pendingMove.roll===roll){
    const chosen=pendingMove.options.find(m=>m.piece===pieceIdx);
    if(!chosen)return {ok:false,violated:false,cancelled:false,penalizedPiece:null,reason:'not_in_pending_options'};
    const pm=pendingMove;
    pendingMove=null;
    const ran=perform(check.move,pm.roll,pm.hadCapture,pm.recovering);
    return ran?{ok:true,violated:false,cancelled:false,to:check.move.to}:{ok:false,violated:false,cancelled:false,penalizedPiece:null,reason:'execution_rejected'};
  }
  const capChance=hasCaptureOpportunity(pi,roll);
  const ran=perform(check.move,roll,capChance,false);
  return ran?{ok:true,violated:false,cancelled:false,to:check.move.to}:{ok:false,violated:false,cancelled:false,penalizedPiece:null,reason:'execution_rejected'};
}

function resolveRoll(n,opts={}){
  if(!Number.isInteger(n)||n<1||n>6)throw new RangeError('نتيجة النرد يجب أن تكون بين 1 و6');
  if(paused||rolling||diceRolling||pendingMove!==null||pendingRoyal!==null||resolvingWait||finished.length>=activeTotal())return false;
  sfxRollSeq++;
  const interactive=!!opts.interactive;
  const gen=matchGen;
  let pi=turn,p=players[pi];
  if(!p||p.active===false||finished.includes(pi)){advance();return false;}
  currentRoll=n;
  lastResolvedRoll=n;
  die=n;syncDieState();
  if(skipRoyalSixCount){skipRoyalSixCount=false;}
  else if(n===6){
    sixStreak[pi]++;
    if(sixStreak[pi]>=3){
      sixStreak[pi]=0;pendingRoyal={pi,roll:n,interactive};die=null;currentRoll=null;
      playEventSfx('royalGrant',{eventId:`royGrant:${gen}:${sfxRollSeq}:${pi}`,dedupWindowMs:70});
      msg(`مكافأة ملكية 👑`);
      render();
      if(p.isBot||!interactive){
        waitPausable(420,gen,()=>{if(gen===matchGen)executeBotRoyalChoice(pi);});
      }
      return true;
    }
  }else sixStreak[pi]=0;

  let recovering=false;
  if(p.frozen){
    if(unfreezeAllowed(pi,n))p.frozen=false;
    else if(n===6){p.frozen=false;recovering=true;}
    else{
      playFreezeSfx({eventId:`frzSkip:${gen}:${sfxRollSeq}:${pi}`,dedupWindowMs:70});
      msg('تجميد');
      resolvingWait=true;syncDieState();
      clearPausableTimers();
      waitPausable(450,gen,()=>{if(gen===matchGen)advance();});
      return true;
    }
  }
  const options=moves(pi,n),captureChance=hasCaptureOpportunity(pi,n);
  if(!options.length){
    msg('لا حركة');
    resolvingWait=true;syncDieState();
    clearPausableTimers();
    waitPausable(450,gen,()=>{if(gen===matchGen)advance();});
    return true;
  }
  if(n===6&&!autoReleasedFirstSix[pi]){
    const releaseOpt=options.find(m=>m.release);
    if(releaseOpt){
      autoReleasedFirstSix[pi]=true;
      return perform(releaseOpt,n,false,recovering);
    }
  }
  if(interactive&&!p.isBot){
    if(options.length===1){
      return perform(options[0],n,captureChance,recovering);
    }
    pendingMove={pi,roll:n,options,hadCapture:captureChance,recovering};
    render();
    return true;
  }
  const chosen=pickSmartBotMove(pi,n,p.isBot?botDifficulty:'hard');
  if(!chosen){
    msg('لا حركة');
    resolvingWait=true;syncDieState();
    clearPausableTimers();
    waitPausable(450,gen,()=>{if(gen===matchGen)advance();});
    return true;
  }
  return perform(chosen,n,captureChance,recovering);
}

const pipPatterns={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const faceNames=['front','back','right','left','top','bottom'];
function makeCube(){
  const cube=$('#diceCube');if(!cube||cube.dataset.ready)return;
  cube.dataset.ready='1';
  const nums={front:1,back:6,right:3,left:4,top:5,bottom:2};
  faceNames.forEach(face=>{
    const el=document.createElement('div');el.className='dice-face '+face;
    const n=nums[face];
    for(let i=0;i<9;i++){const pip=document.createElement('span');if(pipPatterns[n].includes(i))pip.className='pip';el.appendChild(pip);}
    cube.appendChild(el);
  });
  settleDice(5,false);
}
// CSS 3D cube-face orientation (+X right, +Y down, +Z viewer): front=1, back=6, right=3, left=4, top=5, bottom=2.
const targetRot={1:[0,0],2:[90,0],3:[0,-90],4:[0,90],5:[-90,0],6:[0,180]};
function settleDice(n,animate=true){
  const cube=$('#diceCube');if(!cube)return;
  const r=targetRot[n]||[0,0];
  cube.style.transition=animate?'transform .48s cubic-bezier(.18,.82,.24,1)':'none';
  cube.style.transform=`rotateX(${r[0]}deg) rotateY(${r[1]}deg) rotateZ(0deg)`;
  if(cube.dataset)cube.dataset.value=String(n);
  const dieBox=$('#die');
  if(dieBox&&dieBox.dataset)dieBox.dataset.value=String(n);
}
function getVisualDiceValue(){
  const cube=$('#diceCube');
  if(!cube||typeof getComputedStyle!=='function'||typeof DOMMatrix==='undefined')return null;
  const cubeStyle=getComputedStyle(cube).transform;
  const cubeMat=cubeStyle&&cubeStyle!=='none'?new DOMMatrix(cubeStyle):new DOMMatrix();
  const faces=Array.from(cube.querySelectorAll('.dice-face'));
  let best=null,bestZ=-Infinity;
  for(const f of faces){
    const fs=getComputedStyle(f).transform;
    const fMat=fs&&fs!=='none'?new DOMMatrix(fs):new DOMMatrix();
    const m=cubeMat.multiply(fMat);
    const p1=m.transformPoint({x:0,y:0,z:1});
    const p0=m.transformPoint({x:0,y:0,z:0});
    const nz=p1.z-p0.z;
    if(nz>bestZ){
      bestZ=nz;
      best=f.querySelectorAll('.pip').length;
    }
  }
  return bestZ>0.9?best:null;
}

let lastFlightArchetype='';

function restoreDiceStageToDock(){
  const stage=$('#dieStage'),dieBox=$('#die');
  if(dieBox&&dieBox.classList)dieBox.classList.remove('is-rolling-source');
  if(!stage)return;
  if(dieBox&&stage.parentNode!==dieBox&&typeof dieBox.appendChild==='function'){
    dieBox.appendChild(stage);
  }
  stage.style.position='';
  stage.style.left='';
  stage.style.top='';
  stage.style.margin='';
  stage.style.zIndex='';
  stage.style.pointerEvents='';
  stage.style.transform='';
  if(typeof stage.style.removeProperty==='function')stage.style.removeProperty('--dice-lift');
  if(stage.classList)stage.classList.remove('rolling');
}

function catmullRom1D(p0,p1,p2,p3,t){
  const t2=t*t,t3=t2*t;
  return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);
}

function evalCatmullRomPts(ctrl,u){
  const n=ctrl.length;
  if(n===0)return [0,0];
  if(n===1)return [ctrl[0][0],ctrl[0][1]];
  const safeU=Number.isFinite(u)?Math.max(0,Math.min(1,u)):0;
  const scaled=safeU*(n-1);
  const seg=Math.min(n-2,Math.floor(scaled));
  const t=scaled-seg;
  const p0=ctrl[Math.max(0,seg-1)];
  const p1=ctrl[seg];
  const p2=ctrl[Math.min(n-1,seg+1)];
  const p3=ctrl[Math.min(n-1,seg+2)];
  return [
    catmullRom1D(p0[0],p1[0],p2[0],p3[0],t),
    catmullRom1D(p0[1],p1[1],p2[1],p3[1],t)
  ];
}

function motionTimeWarp(p){
  const c=Number.isFinite(p)?Math.max(0,Math.min(1,p)):0;
  // Energetic launch burst -> fast sweeping ricochets -> smooth tabletop friction slowdown
  if(c<0.58){
    const k=Math.max(0,Math.min(1,c/0.58));
    return 0.68*(0.32*k+0.68*(1-Math.pow(1-k,1.65)));
  }
  const k=Math.max(0,Math.min(1,(c-0.58)/0.42));
  return 0.68+0.32*(1-Math.pow(1-k,2.35));
}

function evalDiceBounce(p){
  const c=Math.max(0,Math.min(1,p));
  let lift=0,scaleX=1,scaleY=1,scaleZ=1;
  if(c<0.54){
    const k=c/0.54;
    lift=Math.sin(Math.PI*k);
    const sc=1+0.48*lift;
    scaleX=sc;scaleY=sc;scaleZ=sc;
  }else if(c<0.76){
    const k=(c-0.54)/0.22;
    const lobe=Math.sin(Math.PI*k);
    lift=0.56*lobe;
    const sc=1+0.26*lobe;
    scaleX=sc;scaleY=sc;scaleZ=sc;
    if(c<0.575){
      const sq=Math.sin(Math.PI*((c-0.54)/0.035));
      scaleX=1+0.07*sq;scaleY=1-0.08*sq;scaleZ=1+0.03*sq;
    }
  }else if(c<0.90){
    const k=(c-0.76)/0.14;
    const lobe=Math.sin(Math.PI*k);
    lift=0.28*lobe;
    const sc=1+0.13*lobe;
    scaleX=sc;scaleY=sc;scaleZ=sc;
    if(c<0.79){
      const sq=Math.sin(Math.PI*((c-0.76)/0.03));
      scaleX=1+0.045*sq;scaleY=1-0.05*sq;scaleZ=1+0.02*sq;
    }
  }else if(c<0.975){
    const k=(c-0.90)/0.075;
    const lobe=Math.sin(Math.PI*k);
    lift=0.11*lobe;
    const sc=1+0.05*lobe;
    scaleX=sc;scaleY=sc;scaleZ=sc;
  }
  return {lift,scaleX,scaleY,scaleZ};
}

function pickSafeDiceLanding(startDieX,startDieY,padW,padH,stageW,stageH){
  const zones=computeDiceSafeZones();
  const vw=zones.vw,vh=zones.vh;
  const margin=14;
  const offX=Math.round((padW-stageW)/2);
  const offY=Math.round((padH-stageH)/2);
  let dieX=startDieX,dieY=startDieY;

  if(zones.candidates&&zones.candidates.length&&zones.mode==='outer-bands'){
    const minSep=Math.min(130,Math.hypot(vw,vh)*0.14);
    const far=zones.candidates.filter(([cx,cy])=>Math.hypot(cx-startDieX,cy-startDieY)>=minSep);
    const pool=far.length?far:zones.candidates;
    const picked=pool[Math.floor(Math.random()*pool.length)];
    dieX=picked[0];dieY=picked[1];
  }else if(zones.candidates&&zones.candidates.length&&!isFloatingPointSafe(startDieX,startDieY,zones)){
    const nearest=pickNearestCandidate(startDieX,startDieY,zones.candidates);
    dieX=nearest[0];dieY=nearest[1];
  }

  dieX=Math.max(zones.minX,Math.min(zones.maxX,dieX));
  dieY=Math.max(zones.minY,Math.min(zones.maxY,dieY));
  const stageMaxX=Math.max(margin,vw-stageW-margin);
  const stageMaxY=Math.max(margin,vh-stageH-margin);
  const stageX=Math.max(margin,Math.min(stageMaxX,dieX+offX));
  const stageY=Math.max(margin,Math.min(stageMaxY,dieY+offY));
  return {dieX,dieY,stageX,stageY,mode:zones.mode};
}

function buildDiceFlightPath(startX,startY,w,h,endX=startX,endY=startY){
  const vw=typeof innerWidth==='number'&&innerWidth>0?innerWidth:900;
  const vh=typeof innerHeight==='number'&&innerHeight>0?innerHeight:600;
  const margin=14;
  const minX=margin,maxX=Math.max(margin+24,vw-w-margin);
  const minY=margin,maxY=Math.max(margin+24,vh-h-margin);
  const spanX=maxX-minX,spanY=maxY-minY;
  const clampX=x=>Math.max(minX,Math.min(maxX,x));
  const clampY=y=>Math.max(minY,Math.min(maxY,y));
  const rand=(a,b)=>a+Math.random()*(b-a);
  const sx=clampX(startX),sy=clampY(startY);
  const ex=clampX(endX),ey=clampY(endY);

  const archetypes=['video-sweep-ricochet','diagonal-bank-bounce','figure8-cross-throw','curved-spiral-tumble'];
  const availTypes=archetypes.filter(t=>t!==lastFlightArchetype);
  const archetype=availTypes[Math.floor(Math.random()*availTypes.length)]||archetypes[0];
  lastFlightArchetype=archetype;

  const isPortrait=vh>vw*1.08;
  const midX=minX+spanX*0.5,midY=minY+spanY*0.5;
  const goRightFirst=sx<midX;
  const goDownFirst=sy<midY;
  const xNear=goRightFirst?minX+spanX*rand(0.10,0.24):minX+spanX*rand(0.76,0.90);
  const xFar=goRightFirst?minX+spanX*rand(0.76,0.94):minX+spanX*rand(0.06,0.24);
  const xMidA=minX+spanX*rand(0.28,0.45);
  const xMidB=minX+spanX*rand(0.55,0.74);
  const yTop=minY+spanY*(isPortrait?rand(0.10,0.20):rand(0.05,0.16));
  const yUpperMid=minY+spanY*(isPortrait?rand(0.30,0.44):rand(0.26,0.42));
  const yLowerMid=minY+spanY*(isPortrait?rand(0.56,0.70):rand(0.58,0.74));
  const yBot=minY+spanY*(isPortrait?rand(0.78,0.89):rand(0.84,0.95));

  let corePts;
  if(archetype==='video-sweep-ricochet'){
    // Closely mirrors reference video: energetic diagonal fling -> wide left/right cross-board sweeps -> ricochet -> tightening settle hops
    const yA=goDownFirst?yUpperMid:yLowerMid;
    const yB=goDownFirst?yBot:yTop;
    corePts=[
      [sx,sy],
      [goRightFirst?xMidB:xMidA,goDownFirst?yTop:yBot],
      [xFar,yA],
      [xNear,midY+spanY*rand(-0.08,0.08)],
      [goRightFirst?xMidA:xMidB,yB],
      [clampX(ex+(sx<ex?-1:1)*spanX*rand(0.10,0.22)),clampY(ey+(sy<ey?-1:1)*spanY*rand(0.08,0.16))],
      [clampX(ex+(xNear<ex?1:-1)*spanX*rand(0.03,0.07)),clampY(ey+spanY*rand(-0.04,0.04))],
      [ex,ey]
    ];
  }else if(archetype==='diagonal-bank-bounce'){
    corePts=[
      [sx,sy],
      [xFar,goDownFirst?yTop:yBot],
      [xNear,goDownFirst?yLowerMid:yUpperMid],
      [goRightFirst?xMidB:xMidA,goDownFirst?yBot:yTop],
      [goRightFirst?xMidA:xMidB,midY+spanY*rand(-0.10,0.10)],
      [clampX(ex+spanX*rand(-0.12,0.12)),clampY(ey+spanY*rand(-0.10,0.10))],
      [clampX(ex+spanX*rand(-0.04,0.04)),clampY(ey+spanY*rand(-0.04,0.04))],
      [ex,ey]
    ];
  }else if(archetype==='figure8-cross-throw'){
    const dir=Math.random()<0.5?1:-1;
    corePts=[
      [sx,sy],
      [dir>0?xFar:xNear,yTop],
      [midX,midY],
      [dir>0?xNear:xFar,yBot],
      [dir>0?xFar:xNear,yLowerMid],
      [clampX(ex+dir*spanX*rand(-0.14,-0.06)),clampY(ey+spanY*rand(-0.08,0.08))],
      [clampX(ex+dir*spanX*0.04),clampY(ey-spanY*0.025)],
      [ex,ey]
    ];
  }else{
    const cw=Math.random()<0.5;
    corePts=cw?[
      [sx,sy],
      [xNear,yTop],
      [xFar,yUpperMid],
      [xFar,yLowerMid],
      [xNear,yBot],
      [midX,midY],
      [clampX((midX+ex)/2),clampY((midY+ey)/2)],
      [ex,ey]
    ]:[
      [sx,sy],
      [xFar,yBot],
      [xNear,yLowerMid],
      [xNear,yUpperMid],
      [xFar,yTop],
      [midX,midY],
      [clampX((midX+ex)/2),clampY((midY+ey)/2)],
      [ex,ey]
    ];
  }

  const controlPoints=corePts.map(([px,py])=>[Math.round(clampX(px)*10)/10,Math.round(clampY(py)*10)/10]);
  const evalPos=p=>{
    const u=motionTimeWarp(p);
    const [rx,ry]=evalCatmullRomPts(controlPoints,u);
    return [clampX(rx),clampY(ry)];
  };

  const sampleCount=48;
  const pts=[];
  for(let i=0;i<sampleCount;i++){
    const [px,py]=evalPos(i/(sampleCount-1));
    pts.push([Math.round(px*10)/10,Math.round(py*10)/10]);
  }
  return {pts,controlPoints,archetype,evalPos,minX,maxX,minY,maxY,vw,vh,w,h,startX:sx,startY:sy,endX:ex,endY:ey};
}

function animateDiceRoll(finalN,opts={}){
  const gen=matchGen;
  return new Promise(resolve=>{
    makeCube();
    const stage=$('#dieStage'),cube=$('#diceCube'),dieBox=$('#die');
    if(!stage||!cube){
      settleDice(finalN,false);playDiceResult(finalN);resolve();return;
    }

    const stageRect=typeof stage.getBoundingClientRect==='function'?stage.getBoundingClientRect():{left:0,top:0,width:58,height:58};
    const dieRect=dieBox&&typeof dieBox.getBoundingClientRect==='function'?dieBox.getBoundingClientRect():null;
    const validDieRect=!!(dieRect&&dieRect.width>0&&dieRect.width<=160&&dieRect.height>0&&dieRect.height<=160);
    const w=stage.offsetWidth||(stageRect.width>0&&stageRect.width<=160?stageRect.width:58);
    const h=stage.offsetHeight||(stageRect.height>0&&stageRect.height<=160?stageRect.height:58);
    const padW=(dieBox&&Number(dieBox.offsetWidth)>0&&Number(dieBox.offsetWidth)<=160)?Number(dieBox.offsetWidth):(validDieRect?dieRect.width:80);
    const padH=(dieBox&&Number(dieBox.offsetHeight)>0&&Number(dieBox.offsetHeight)<=160)?Number(dieBox.offsetHeight):(validDieRect?dieRect.height:80);

    const startStageX=(stageRect.width>0&&stageRect.width<=160)?stageRect.left:(validDieRect?dieRect.left+(padW-w)/2:0);
    const startStageY=(stageRect.height>0&&stageRect.height<=160)?stageRect.top:(validDieRect?dieRect.top+(padH-h)/2:0);
    const startDieX=validDieRect?dieRect.left:startStageX-(padW-w)/2;
    const startDieY=validDieRect?dieRect.top:startStageY-(padH-h)/2;

    const landPos=pickSafeDiceLanding(startDieX,startDieY,padW,padH,w,h);
    const endStageX=landPos.mode==='outer-bands'?landPos.stageX:startStageX;
    const endStageY=landPos.mode==='outer-bands'?landPos.stageY:startStageY;
    const endDieX=landPos.mode==='outer-bands'?landPos.dieX:startDieX;
    const endDieY=landPos.mode==='outer-bands'?landPos.dieY:startDieY;

    const flight=buildDiceFlightPath(startStageX,startStageY,w,h,endStageX,endStageY);
    const pts=flight.pts;
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);

    // Determine exact initial visual Euler angles & exact integer-turn delta to target face
    const prevFace=Number(cube.dataset?.value)||5;
    const [sx0,sy0]=targetRot[prevFace]||targetRot[5]||[-90,0];
    const [tx,ty]=targetRot[finalN]||[0,0];
    const signX=Math.random()<0.5?1:-1;
    const signY=Math.random()<0.5?1:-1;
    const turnsX=(2+Math.floor(Math.random()*3))*signX;
    const turnsY=(2+Math.floor(Math.random()*3))*signY;
    const turnsZ=(Math.random()<0.5?1:-1)*(1+Math.floor(Math.random()*2));
    const deltaRx=turnsX*360+(tx-sx0);
    const deltaRy=turnsY*360+(ty-sy0);
    const deltaRz=turnsZ*360;

    const travelDuration=isReducedMotionPreferred()?220:1480;
    lastDiceFlight={
      waypoints:pts,
      controlPoints:flight.controlPoints,
      archetype:flight.archetype,
      minX:Math.min(...xs),maxX:Math.max(...xs),
      minY:Math.min(...ys),maxY:Math.max(...ys),
      spanX:Math.max(...xs)-Math.min(...xs),
      spanY:Math.max(...ys)-Math.min(...ys),
      withinBounds:xs.every(x=>x>=0&&x+w<=flight.vw+1)&&ys.every(y=>y>=0&&y+h<=flight.vh+1),
      landingPoint:[Math.round(endStageX*10)/10,Math.round(endStageY*10)/10],
      landingMode:landPos.mode,
      totalTurns:[turnsX,turnsY,turnsZ],
      bounces:[0.54,0.76,0.90],
      durationMs:travelDuration,
      finalValue:finalN
    };

    if(isReducedMotionPreferred()){
      playDiceRollStart();
      if(landPos.mode==='outer-bands'&&dieBox){
        floatingDice.x=endDieX;floatingDice.y=endDieY;floatingDice.landedPos=true;
        dieBox.style.left='0px';dieBox.style.top='0px';dieBox.style.right='auto';dieBox.style.bottom='auto';
        dieBox.style.transform=`translate3d(${endDieX.toFixed(1)}px,${endDieY.toFixed(1)}px,0)`;
      }
      settleDice(finalN,true);
      waitPausable(travelDuration,gen,()=>{
        playDiceResult(finalN);triggerVibrate(14);
        if(gen===matchGen)settleDice(finalN,false);
        resolve();
      });
      return;
    }

    const overlay=$('#diceFlightOverlay')||(typeof document!=='undefined'?document.body:null);
    if(overlay&&stage.parentNode!==overlay&&typeof overlay.appendChild==='function'){
      overlay.appendChild(stage);
    }
    if(dieBox&&dieBox.classList)dieBox.classList.add('is-rolling-source');
    stage.classList.add('rolling');
    stage.style.position='fixed';
    stage.style.left=startStageX+'px';
    stage.style.top=startStageY+'px';
    stage.style.margin='0';
    stage.style.zIndex='96';
    stage.style.pointerEvents='none';
    cube.style.transition='none';

    let elapsedMs=0,lastTs=0,rafId=0,finishedFlight=false,cancelledFlight=false;
    const bounceTicks=[0.18,0.54,0.76,0.90];
    let nextTickIdx=0;

    function applyFlightFrame(p){
      const c=Math.max(0,Math.min(1,p));
      const [px,py]=flight.evalPos(c);
      const b=evalDiceBounce(c);
      const rotEase=1-Math.pow(1-c,2.55);
      const settleWobble=Math.sin(c*Math.PI*6)*Math.pow(1-c,2.2)*9;
      const rx=sx0+deltaRx*rotEase+settleWobble*0.7;
      const ry=sy0+deltaRy*rotEase-settleWobble*0.5;
      const rz=deltaRz*rotEase+settleWobble*0.9;

      stage.style.transform=`translate3d(${(px-startStageX).toFixed(2)}px,${(py-startStageY).toFixed(2)}px,0) scale3d(${b.scaleX.toFixed(3)},${b.scaleY.toFixed(3)},${b.scaleZ.toFixed(3)})`;
      if(typeof stage.style.setProperty==='function'){
        stage.style.setProperty('--dice-lift',b.lift.toFixed(3));
      }
      cube.style.transform=`rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
    }

    applyFlightFrame(0);
    playDiceRollStart();

    function flightStep(ts){
      rafId=0;
      if(finishedFlight||cancelledFlight||gen!==matchGen)return;
      if(paused){lastTs=0;return;}
      const dt=lastTs?Math.min(48,Math.max(4,ts-lastTs)):16;
      lastTs=ts;
      elapsedMs=Math.min(travelDuration,elapsedMs+dt);
      const p=elapsedMs/travelDuration;
      while(nextTickIdx<bounceTicks.length&&p>=bounceTicks[nextTickIdx]){
        playDiceTick();
        nextTickIdx++;
      }
      applyFlightFrame(p);
      if(elapsedMs<travelDuration&&typeof requestAnimationFrame==='function'){
        rafId=requestAnimationFrame(flightStep);
      }
    }

    const animCtrl={
      pause(){
        lastTs=0;
        if(rafId&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(rafId);rafId=0;}
      },
      play(){
        if(!finishedFlight&&!cancelledFlight&&!rafId&&typeof requestAnimationFrame==='function'){
          lastTs=0;rafId=requestAnimationFrame(flightStep);
        }
      },
      cancel(){
        cancelledFlight=true;
        if(rafId&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(rafId);rafId=0;}
      },
      setProgressForTest(p){
        elapsedMs=Math.max(0,Math.min(travelDuration,p*travelDuration));
        applyFlightFrame(p);
      }
    };
    activeDiceAnim=animCtrl;
    if(!paused&&typeof requestAnimationFrame==='function'){
      rafId=requestAnimationFrame(flightStep);
    }

    waitPausable(travelDuration,gen,()=>{
      finishedFlight=true;
      if(rafId&&typeof cancelAnimationFrame==='function'){cancelAnimationFrame(rafId);rafId=0;}
      if(activeDiceAnim===animCtrl)activeDiceAnim=null;
      if(cancelledFlight||gen!==matchGen){restoreDiceStageToDock();resolve();return;}

      applyFlightFrame(1);
      if(landPos.mode==='outer-bands'&&dieBox){
        floatingDice.x=endDieX;floatingDice.y=endDieY;floatingDice.landedPos=true;
        dieBox.style.left='0px';dieBox.style.top='0px';dieBox.style.right='auto';dieBox.style.bottom='auto';
        dieBox.style.transform=`translate3d(${endDieX.toFixed(1)}px,${endDieY.toFixed(1)}px,0)`;
      }
      playDiceResult(finalN);
      triggerVibrate(14);
      restoreDiceStageToDock();
      settleDice(finalN,false);
      resolve();
    });
  });
}

const floatingDice={
  roaming:false,
  frozenOnTap:false,
  landedPos:false,
  mode:'docked',
  x:0,y:0,vx:0,vy:0,
  targetX:0,targetY:0,
  dockX:0,dockY:0,
  w:80,h:80,
  vw:900,vh:600,
  phase:0,pauseMs:0,
  rafId:0,lastTs:0,
  candidates:[],
  hudRects:[],
  pieceRects:[],
  boardRect:null,
  waypointsVisited:0
};

function isReducedMotionPreferred(){
  return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function canDiceRoam(){
  if(currentScreen!=='game'||paused||rolling||diceRolling||resolvingWait)return false;
  if(die!==null||pendingMove!==null||pendingRoyal!==null)return false;
  if(finished.length>=activeTotal())return false;
  const pl=players[turn];
  return !!(pl&&pl.active!==false&&!pl.isBot&&!finished.includes(turn));
}

function rectsOverlap(a,b){
  return !(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
}

function expandRect(r,pad){
  return {left:r.left-pad,top:r.top-pad,right:r.right+pad,bottom:r.bottom+pad};
}

function safeRectOf(el,vw,vh){
  if(!el||typeof el.getBoundingClientRect!=='function')return null;
  if(hasClass(el,'is-hidden'))return null;
  const r=el.getBoundingClientRect();
  if(!r||!(r.width>0&&r.height>0))return null;
  if(r.width>=vw&&r.height>=vh&&r.left===0&&r.top===0)return null;
  return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
}

function computeDiceSafeZones(){
  const vw=typeof innerWidth==='number'&&innerWidth>0?innerWidth:900;
  const vh=typeof innerHeight==='number'&&innerHeight>0?innerHeight:600;
  const dieBox=$('#die');
  const dieRect=dieBox&&typeof dieBox.getBoundingClientRect==='function'?dieBox.getBoundingClientRect():null;
  const w=(dieBox&&Number(dieBox.offsetWidth)>0)?Number(dieBox.offsetWidth):((dieRect&&dieRect.width>0&&dieRect.width<=160)?dieRect.width:80);
  const h=(dieBox&&Number(dieBox.offsetHeight)>0)?Number(dieBox.offsetHeight):((dieRect&&dieRect.height>0&&dieRect.height<=160)?dieRect.height:80);
  const margin=10;
  const minX=margin,maxX=Math.max(margin,vw-w-margin);
  const minY=margin,maxY=Math.max(margin,vh-h-margin);

  const hudRects=[];
  for(const sel of ['#new','#sound','#musicBtn','#pauseBtn']){
    const r=safeRectOf($(sel),vw,vh);
    if(r)hudRects.push(expandRect(r,10));
  }

  const boardWrap=safeRectOf($('.board-wrap'),vw,vh)||safeRectOf($('#board'),vw,vh);
  const boardExpanded=boardWrap?expandRect(boardWrap,8):null;

  const pieceRects=[];
  const boardEl=$('#board');
  if(boardEl&&typeof boardEl.querySelectorAll==='function'){
    boardEl.querySelectorAll('.piece').forEach(el=>{
      if(hasClass(el,'finished-piece'))return;
      const r=safeRectOf(el,vw,vh);
      if(r)pieceRects.push(expandRect(r,hasClass(el,'legal-piece')?22:12));
    });
    const centerEl=$('.center-mark');
    const cr=safeRectOf(centerEl,vw,vh);
    if(cr)pieceRects.push(expandRect(cr,6));
  }

  const isInside=([x,y])=>x>=minX-0.5&&x<=maxX+0.5&&y>=minY-0.5&&y<=maxY+0.5;
  const boxFor=([x,y])=>({left:x,top:y,right:x+w,bottom:y+h});
  const hitsAny=(box,list)=>list.some(r=>rectsOverlap(box,r));

  const samples=[];
  const cols=9,rows=9;
  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      const x=cols===1?minX:minX+(maxX-minX)*(c/(cols-1));
      const y=rows===1?minY:minY+(maxY-minY)*(r/(rows-1));
      samples.push([Math.round(x),Math.round(y)]);
    }
  }
  if(boardExpanded){
    const bands=[
      [minX,Math.min(maxX,boardExpanded.left-w),minY,maxY],
      [Math.max(minX,boardExpanded.right),maxX,minY,maxY],
      [minX,maxX,minY,Math.min(maxY,boardExpanded.top-h)],
      [minX,maxX,Math.max(minY,boardExpanded.bottom),maxY]
    ];
    for(const [bx0,bx1,by0,by1] of bands){
      if(bx1>=bx0&&by1>=by0){
        for(const fx of [0.1,0.5,0.9]){
          for(const fy of [0.1,0.5,0.9]){
            samples.push([Math.round(bx0+(bx1-bx0)*fx),Math.round(by0+(by1-by0)*fy)]);
          }
        }
      }
    }
  }

  const uniqMap=new Map();
  for(const pt of samples){
    if(!isInside(pt))continue;
    uniqMap.set(`${pt[0]},${pt[1]}`,pt);
  }
  const allSamples=Array.from(uniqMap.values());

  const tier1=allSamples.filter(pt=>{
    const b=boxFor(pt);
    if(hitsAny(b,hudRects))return false;
    if(boardExpanded&&rectsOverlap(b,boardExpanded))return false;
    return true;
  });

  let mode='outer-bands';
  let candidates=tier1;
  if(!candidates.length){
    mode='clear-corridors';
    candidates=allSamples.filter(pt=>{
      const b=boxFor(pt);
      if(hitsAny(b,hudRects))return false;
      if(hitsAny(b,pieceRects))return false;
      return true;
    });
  }
  if(!candidates.length){
    mode='hud-free-fallback';
    const noHud=allSamples.filter(pt=>!hitsAny(boxFor(pt),hudRects));
    const pool=noHud.length?noHud:[[maxX,minY]];
    pool.sort((p1,p2)=>{
      const d1=pieceRects.reduce((mn,r)=>Math.min(mn,Math.hypot((p1[0]+w/2)-((r.left+r.right)/2),(p1[1]+h/2)-((r.top+r.bottom)/2))),9999);
      const d2=pieceRects.reduce((mn,r)=>Math.min(mn,Math.hypot((p2[0]+w/2)-((r.left+r.right)/2),(p2[1]+h/2)-((r.top+r.bottom)/2))),9999);
      return d2-d1;
    });
    candidates=pool.slice(0,Math.max(4,Math.ceil(pool.length*0.35)));
  }

  const dockDefault=[Math.max(minX,maxX-2),Math.max(minY,maxY-2)];
  let dockPos=dockDefault;
  if(hitsAny(boxFor(dockDefault),hudRects)){
    const alt=[[maxX,minY],[maxX,Math.round((minY+maxY)/2)],[minX,Math.round((minY+maxY)/2)],...candidates];
    dockPos=alt.find(pt=>isInside(pt)&&!hitsAny(boxFor(pt),hudRects))||dockDefault;
  }

  floatingDice.vw=vw;floatingDice.vh=vh;floatingDice.w=w;floatingDice.h=h;
  floatingDice.hudRects=hudRects;floatingDice.pieceRects=pieceRects;floatingDice.boardRect=boardExpanded;
  floatingDice.candidates=candidates;
  floatingDice.dockX=dockPos[0];floatingDice.dockY=dockPos[1];
  return {
    vw,vh,w,h,minX,maxX,minY,maxY,
    mode,
    candidates:candidates.map(p=>p.slice()),
    dock:[dockPos[0],dockPos[1]]
  };
}

function isFloatingPointSafe(x,y,zones){
  if(x<zones.minX-0.5||x>zones.maxX+0.5||y<zones.minY-0.5||y>zones.maxY+0.5)return false;
  const box={left:x,top:y,right:x+zones.w,bottom:y+zones.h};
  if(floatingDice.hudRects.some(r=>rectsOverlap(box,r)))return false;
  if(zones.mode==='outer-bands'&&floatingDice.boardRect&&rectsOverlap(box,floatingDice.boardRect))return false;
  if(zones.mode==='clear-corridors'&&floatingDice.pieceRects.some(r=>rectsOverlap(box,r)))return false;
  return true;
}

function pickNearestCandidate(x,y,candidates){
  if(!candidates||!candidates.length)return [x,y];
  let best=candidates[0],bestD=Infinity;
  for(const c of candidates){
    const d=Math.hypot(c[0]-x,c[1]-y);
    if(d<bestD){bestD=d;best=c;}
  }
  return [best[0],best[1]];
}

function pickNextFloatingWaypoint(zones){
  const list=zones.candidates;
  if(!list.length)return [zones.dock[0],zones.dock[1]];
  const far=list.filter(([cx,cy])=>Math.hypot(cx-floatingDice.x,cy-floatingDice.y)>=55);
  const pool=far.length?far:list;
  const picked=pool[Math.floor(Math.random()*pool.length)];
  floatingDice.waypointsVisited++;
  return [picked[0],picked[1]];
}

function applyFloatingDiceTransform(roamingActive){
  const dieBox=$('#die'),stage=$('#dieStage');
  if(!dieBox)return;
  if(roamingActive){
    if(dieBox.classList){
      dieBox.classList.remove('is-dock-gliding');
      dieBox.classList.add('is-roaming');
    }
    dieBox.style.left='0px';
    dieBox.style.top='0px';
    dieBox.style.right='auto';
    dieBox.style.bottom='auto';
    dieBox.style.transform=`translate3d(${floatingDice.x.toFixed(1)}px,${floatingDice.y.toFixed(1)}px,0)`;
    if(stage&&!diceRolling&&!rolling&&floatingDice.roaming){
      const tiltX=Math.sin(floatingDice.phase*1.3)*8;
      const tiltY=Math.cos(floatingDice.phase*1.05)*10;
      const tiltZ=Math.sin(floatingDice.phase*0.75)*5;
      stage.style.transform=`rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg) rotateZ(${tiltZ.toFixed(1)}deg)`;
    }
  }else{
    if(dieBox.classList)dieBox.classList.remove('is-roaming');
    if(stage&&!diceRolling&&!rolling)stage.style.transform='';
  }
}

function stepFloatingDice(dtMs=16){
  if(!floatingDice.roaming||floatingDice.frozenOnTap||!canDiceRoam())return false;
  const zones=computeDiceSafeZones();
  if(!isFloatingPointSafe(floatingDice.x,floatingDice.y,zones)){
    const nearest=pickNearestCandidate(floatingDice.x,floatingDice.y,zones.candidates);
    floatingDice.x=nearest[0];floatingDice.y=nearest[1];
  }
  if(!isFloatingPointSafe(floatingDice.targetX,floatingDice.targetY,zones)){
    const nxt=pickNextFloatingWaypoint(zones);
    floatingDice.targetX=nxt[0];floatingDice.targetY=nxt[1];
  }
  const dt=Math.max(0.008,Math.min(0.08,dtMs/1000));
  floatingDice.phase+=dt*2.1;

  if(floatingDice.pauseMs>0){
    floatingDice.pauseMs=Math.max(0,floatingDice.pauseMs-dtMs);
    applyFloatingDiceTransform(true);
    return true;
  }

  const dx=floatingDice.targetX-floatingDice.x;
  const dy=floatingDice.targetY-floatingDice.y;
  const dist=Math.hypot(dx,dy);
  if(dist<8){
    floatingDice.pauseMs=340+Math.random()*580;
    const nxt=pickNextFloatingWaypoint(zones);
    floatingDice.targetX=nxt[0];floatingDice.targetY=nxt[1];
    applyFloatingDiceTransform(true);
    return true;
  }

  const baseSpeed=Math.max(62,Math.min(118,Math.hypot(zones.vw,zones.vh)*0.11));
  const easeFactor=dist<48?Math.max(0.45,dist/48):1;
  const desiredVx=(dx/dist)*baseSpeed*easeFactor;
  const desiredVy=(dy/dist)*baseSpeed*easeFactor;
  const steer=Math.min(1,dt*4.5);
  floatingDice.vx+=(desiredVx-floatingDice.vx)*steer;
  floatingDice.vy+=(desiredVy-floatingDice.vy)*steer;

  const candX=Math.max(zones.minX,Math.min(zones.maxX,floatingDice.x+floatingDice.vx*dt));
  const candY=Math.max(zones.minY,Math.min(zones.maxY,floatingDice.y+floatingDice.vy*dt));
  if(isFloatingPointSafe(candX,candY,zones)){
    floatingDice.x=candX;floatingDice.y=candY;
  }else if(isFloatingPointSafe(candX,floatingDice.y,zones)){
    floatingDice.x=candX;floatingDice.vy*=-0.3;
  }else if(isFloatingPointSafe(floatingDice.x,candY,zones)){
    floatingDice.y=candY;floatingDice.vx*=-0.3;
  }else{
    const nxt=pickNextFloatingWaypoint(zones);
    floatingDice.targetX=nxt[0];floatingDice.targetY=nxt[1];
    floatingDice.vx=0;floatingDice.vy=0;
  }

  applyFloatingDiceTransform(true);
  return true;
}

function floatingDiceFrame(ts){
  floatingDice.rafId=0;
  if(!floatingDice.roaming||floatingDice.frozenOnTap||!canDiceRoam())return;
  if(typeof document!=='undefined'&&document.hidden){
    floatingDice.lastTs=0;
    if(typeof requestAnimationFrame==='function'){
      floatingDice.rafId=requestAnimationFrame(floatingDiceFrame);
    }
    return;
  }
  const dtMs=floatingDice.lastTs?Math.min(64,Math.max(8,ts-floatingDice.lastTs)):16;
  floatingDice.lastTs=ts;
  stepFloatingDice(dtMs);
  if(floatingDice.roaming&&!floatingDice.frozenOnTap&&typeof requestAnimationFrame==='function'){
    floatingDice.rafId=requestAnimationFrame(floatingDiceFrame);
  }
}

function stopFloatingDice(opts={}){
  const keepPos=!!opts.keepCurrentPosition;
  const dieBox=$('#die'),stage=$('#dieStage');
  const wasRoaming=floatingDice.roaming||!!(dieBox&&hasClass(dieBox,'is-roaming'));
  floatingDice.roaming=false;
  if(opts.fromTap)floatingDice.frozenOnTap=true;
  else if(!keepPos)floatingDice.frozenOnTap=false;
  floatingDice.lastTs=0;
  if(floatingDice.rafId&&typeof cancelAnimationFrame==='function'){
    cancelAnimationFrame(floatingDice.rafId);
  }
  floatingDice.rafId=0;
  if(stage&&!diceRolling&&!rolling&&stage.style.transform)stage.style.transform='';
  if(!dieBox)return;
  if(keepPos){
    if(dieBox.classList&&hasClass(dieBox,'is-roaming')){
      dieBox.style.transform=`translate3d(${floatingDice.x.toFixed(1)}px,${floatingDice.y.toFixed(1)}px,0)`;
    }
    return;
  }
  if(!wasRoaming&&!floatingDice.vx&&!floatingDice.vy&&!dieBox.style.transform&&!floatingDice.landedPos)return;
  floatingDice.landedPos=false;
  floatingDice.x=floatingDice.dockX;
  floatingDice.y=floatingDice.dockY;
  floatingDice.vx=0;floatingDice.vy=0;floatingDice.pauseMs=0;
  if(dieBox.classList){
    dieBox.classList.remove('is-roaming');
    dieBox.classList.remove('is-dock-gliding');
  }
  dieBox.style.left='';
  dieBox.style.top='';
  dieBox.style.right='';
  dieBox.style.bottom='';
  dieBox.style.transform='';
}

function startFloatingDice(){
  if(isReducedMotionPreferred()||!canDiceRoam())return false;
  const dieBox=$('#die');
  const zones=computeDiceSafeZones();
  if(!floatingDice.roaming){
    if(floatingDice.landedPos&&isFloatingPointSafe(floatingDice.x,floatingDice.y,zones)){
      floatingDice.landedPos=false;
    }else if(dieBox&&typeof dieBox.getBoundingClientRect==='function'){
      const r=dieBox.getBoundingClientRect();
      if(r&&r.width>0&&r.width<=160){
        floatingDice.x=r.left;floatingDice.y=r.top;
      }else{
        floatingDice.x=zones.dock[0];floatingDice.y=zones.dock[1];
      }
    }else{
      floatingDice.x=zones.dock[0];floatingDice.y=zones.dock[1];
    }
    if(!isFloatingPointSafe(floatingDice.x,floatingDice.y,zones)){
      const nearest=pickNearestCandidate(floatingDice.x,floatingDice.y,zones.candidates);
      floatingDice.x=nearest[0];floatingDice.y=nearest[1];
    }
    const nxt=pickNextFloatingWaypoint(zones);
    floatingDice.targetX=nxt[0];floatingDice.targetY=nxt[1];
    floatingDice.vx=0;floatingDice.vy=0;floatingDice.pauseMs=120;
  }
  floatingDice.roaming=true;
  floatingDice.frozenOnTap=false;
  floatingDice.mode=zones.mode;
  applyFloatingDiceTransform(true);
  if(!floatingDice.rafId&&typeof requestAnimationFrame==='function'){
    floatingDice.lastTs=0;
    floatingDice.rafId=requestAnimationFrame(floatingDiceFrame);
  }
  return true;
}

function syncFloatingDice(){
  if(canDiceRoam()&&!isReducedMotionPreferred()){
    if(!floatingDice.frozenOnTap)startFloatingDice();
  }else if(diceRolling||rolling){
    stopFloatingDice({keepCurrentPosition:true});
  }else{
    stopFloatingDice({keepCurrentPosition:false});
  }
}

async function executeRollFlow(fromBot=false,forcedRoll=null){
  const total=activeTotal();
  if(paused||rolling||diceRolling||resolvingWait||die!==null||pendingMove!==null||pendingRoyal!==null||finished.length>=total)return null;
  const pl=players[turn];
  if(!pl||pl.active===false||finished.includes(turn))return null;
  if(!fromBot&&pl.isBot)return null;
  if(fromBot&&!pl.isBot)return null;
  if(!fromBot)unlockAudioOnGesture();
  stopFloatingDice({keepCurrentPosition:true});
  const gen=matchGen;
  const rolled=(Number.isInteger(forcedRoll)&&forcedRoll>=1&&forcedRoll<=6)?forcedRoll:(1+Math.floor(Math.random()*6));
  currentRoll=rolled;
  die=rolled;
  rolling=true;
  diceRolling=true;
  syncDieState();makeCube();
  await animateDiceRoll(rolled);
  if(gen!==matchGen)return null;
  diceRolling=false;
  const settledRoll=currentRoll;
  settleDice(settledRoll,false);
  rolling=false;floatingDice.frozenOnTap=false;syncDieState();
  resolveRoll(settledRoll,{interactive:!pl.isBot});
  return settledRoll;
}
function rollClick(){return executeRollFlow(false);}

/* --- Multi-Screen Application Navigation & Modals --- */
function setHidden(el,hidden){
  if(!el||!el.classList)return;
  if(hidden)el.classList.add('is-hidden');
  else el.classList.remove('is-hidden');
}
function hasSavedMatch(){
  return players.length===4&&finished.length<activeTotal()&&(matchTurns>0||players.some(p=>p.active!==false&&p.pieces.some(v=>v>=0)));
}
function syncSetupUI(){
  const btnAi=$('#btnModeVsAi'),btnPass=$('#btnModePassPlay');
  if(btnAi)btnAi.setAttribute('aria-pressed',String(gameMode==='vs-ai'));
  if(btnPass)btnPass.setAttribute('aria-pressed',String(gameMode==='pass-play'));
  setHidden($('#setupAiOptions'),gameMode!=='vs-ai');
  setHidden($('#setupPassOptions'),gameMode!=='pass-play');
  [1,2,3].forEach(cnt=>{
    const b=$(`#optHumanCount${cnt}`);
    if(b)b.setAttribute('aria-pressed',String(humanCount===cnt));
  });
  [['Easy','easy'],['Medium','medium'],['Hard','hard']].forEach(([cap,val])=>{
    const b=$(`#optBot${cap}`);
    if(b)b.setAttribute('aria-pressed',String(botDifficulty===val));
  });
  [2,3,4].forEach(cnt=>{
    const b=$(`#optPassCount${cnt}`);
    if(b)b.setAttribute('aria-pressed',String(passPlayerCount===cnt));
  });
  const roles=seatRolesForConfig(gameMode,humanCount,passPlayerCount);
  const assigned=resolveSeatAssignmentForRoles(roles);
  const preview=$('#setupPlayersPreview');
  if(preview&&preview.children){
    Array.from(preview.children).forEach((chip,idx)=>{
      const role=roles[idx];
      if(chip.classList){
        if(role&&role.active)chip.classList.remove('inactive');
        else chip.classList.add('inactive');
      }
      const roleEl=chip.querySelector?chip.querySelector('.seat-role'):null;
      if(roleEl){
        roleEl.textContent=!role?.active?'غير مشارك':(role.isBot?'روبوت':'بشري');
      }
      const sel=$(`#seatProfileSelect${idx}`);
      if(sel&&typeof document.createElement==='function'){
        const showPicker=!!(role&&role.active&&!role.isBot);
        setHidden(sel,!showPicker);
        if(showPicker&&sel.options!==undefined){
          sel.innerHTML='';
          const guestOpt=document.createElement('option');
          guestOpt.value='__guest__';guestOpt.textContent='لاعب مؤقت';
          sel.appendChild(guestOpt);
          profilesStore.profiles.forEach(p=>{
            const opt=document.createElement('option');
            opt.value=p.id;opt.textContent=p.name;
            sel.appendChild(opt);
          });
          sel.value=assigned[idx]||'__guest__';
        }
      }
    });
  }
  const note=$('#setupSummaryNote');
  if(note){
    if(gameMode==='vs-ai'){
      const diffTxt=botDifficulty==='easy'?'سهل':(botDifficulty==='medium'?'متوسط':'صعب');
      note.textContent=`${humanCount} بشري ضد ${4-humanCount} روبوت (مستوى ${diffTxt}) — تُوزَّع الألوان عشوائياً.`;
    }else{
      note.textContent=`${passPlayerCount} لاعبين بشريين على هاتف واحد — يبدأ الدور مباشرة دون نوافذ تنبيه.`;
    }
  }
}
function syncSettingsUI(){
  const sBtn=$('#optSoundToggle');
  if(sBtn){
    sBtn.setAttribute('aria-pressed',String(sound));
    sBtn.textContent=sound?'مفعل':'مكتوم';
  }
  const pBtn=$('#btnPauseSound');
  if(pBtn){
    pBtn.textContent=sound?'المؤثرات: مفعل':'المؤثرات: مكتوم';
  }
  const mBtn=$('#optMusicToggle');
  if(mBtn){
    mBtn.setAttribute('aria-pressed',String(music));
    mBtn.textContent=music?'مفعل':'مكتوم';
  }
  const pmBtn=$('#btnPauseMusic');
  if(pmBtn){
    pmBtn.textContent=music?'الموسيقى: مفعل':'الموسيقى: مكتوم';
  }
  const vol=$('#optVolume'),volVal=$('#optVolumeVal');
  if(vol)vol.value=String(Math.round(volume*100));
  if(volVal)volVal.textContent=`${Math.round(volume*100)}%`;
  const mVol=$('#optMusicVolume'),mVolVal=$('#optMusicVolumeVal');
  if(mVol)mVol.value=String(Math.round(musicVolume*100));
  if(mVolVal)mVolVal.textContent=`${Math.round(musicVolume*100)}%`;
  const oBtn=$('#optMusicOrder');
  if(oBtn){
    const isShuf=musicOrder==='shuffle';
    oBtn.setAttribute('aria-pressed',String(isShuf));
    oBtn.textContent=isShuf?'عشوائي':'متتابع';
  }
  const vBtn=$('#optVibrateToggle'),vHint=$('#optVibrateHint');
  const supported=hasVibrationSupport();
  if(vBtn){
    vBtn.disabled=!supported;
    vBtn.setAttribute('aria-pressed',String(supported&&vibration));
    vBtn.textContent=supported?(vibration?'مفعل':'معطل'):'غير مدعوم';
  }
  if(vHint){
    vHint.textContent=supported?'اهتزاز خفيف عند الرمي والأكل والفوز':'غير مدعوم على هذا المتصفح أو الجهاز';
  }
}

function showScreen(name){
  if(splashTimer){clearTimeout(splashTimer);splashTimer=null;}
  currentScreen=name;
  setHidden($('#screenSplash'),name!=='splash');
  setHidden($('#screenHome'),name!=='home');
  setHidden($('#screenSetup'),name!=='setup');
  setHidden($('#gameView'),name!=='game');
  setHidden($('#screenProfiles'),name!=='profiles');
  setHidden($('#screenHow'),name!=='how');
  setHidden($('#screenSettings'),name!=='settings');
  setHidden($('#screenAbout'),name!=='about');
  setHidden($('#screenPause'),true);
  setHidden($('#screenResults'),true);
  if(name!=='game'){restoreDiceStageToDock();syncFloatingDice();}
  if(name==='setup'){
    syncSetupUI();
    setHidden($('#btnResumeSaved'),!hasSavedMatch());
  }
  if(name==='profiles')renderProfilesScreen();
  if(name==='settings')syncSettingsUI();
  if(name==='game'){
    build();makeCube();
    if(die===null)settleDice(5,false);
    syncDieState();
    if(finished.length>=activeTotal()){finalizeMatchStats();showResultsModal();}
    else maybeScheduleBotTurn();
  }
  syncMusicForScreen(name);
}

function pauseGame(){
  if(currentScreen!=='game'||finished.length>=activeTotal()||paused)return;
  paused=true;
  pauseConfirmAction=null;
  setHidden($('#pauseConfirmBox'),true);
  pausableTimers.forEach(t=>{if(t&&t.pause)t.pause();});
  if(activeDiceAnim&&typeof activeDiceAnim.pause==='function')activeDiceAnim.pause();
  pauseSfx();
  syncSoundButton();
  syncSettingsUI();
  syncDieState();
  setHidden($('#screenPause'),false);
}

function resumeGame(){
  if(!paused)return;
  paused=false;
  pauseConfirmAction=null;
  setHidden($('#pauseConfirmBox'),true);
  setHidden($('#screenPause'),true);
  if(activeDiceAnim&&typeof activeDiceAnim.play==='function')activeDiceAnim.play();
  [...pausableTimers].forEach(t=>{if(t&&t.resume)t.resume();});
  resumeSfx();
  MusicManager.ensureActive();
  syncDieState();
  maybeScheduleBotTurn();
}

function askPauseConfirm(action){
  pauseConfirmAction=action;
  const txt=$('#pauseConfirmText');
  if(txt){
    txt.textContent=action==='restart'
      ?'هل أنت متأكد من إعادة بدء المباراة من جديد؟ سيتم مسح التقدم الحالي.'
      :'هل تريد العودة إلى الشاشة الرئيسية؟ سيتم حفظ حالة المباراة للعودة لاحقاً.';
  }
  setHidden($('#pauseConfirmBox'),false);
}

function showResultsModal(){
  const list=$('#resultsRanking'),winnerNote=$('#resultsWinnerNote');
  if(list){
    list.innerHTML='';
    const order=finished.slice();
    for(let i=0;i<4;i++)if(players[i]?.active!==false&&!order.includes(i))order.push(i);
    order.forEach((pi,idx)=>{
      const pl=players[pi];
      const c=pl?.color||'red';
      const displayName=pl?.name||(colorLabels[c]||c);
      const row=document.createElement('div');
      row.className='rank-row'+(idx===0?' first':'');
      const left=document.createElement('span');left.className='rank-left';
      const med=document.createElement('span');med.className='rank-medal';med.textContent=rankMedals[idx]||'🏅';
      const ttl=document.createElement('span');ttl.textContent=rankTitles[idx]||'';
      left.appendChild(med);left.appendChild(ttl);
      const right=document.createElement('span');right.className='rank-color';
      const orb=document.createElement('span');orb.className=`seat-orb ${c}`;
      const nm=document.createElement('span');nm.textContent=`${displayName} (${colorLabels[c]||c})`;
      right.appendChild(orb);right.appendChild(nm);
      row.appendChild(left);row.appendChild(right);
      list.appendChild(row);
    });
    if(winnerNote&&order.length){
      const winPl=players[order[0]];
      const winColor=winPl?.color||'red';
      winnerNote.textContent=`الفائز بالمركز الأول: ${winPl?.name||colorLabels[winColor]||winColor}`;
    }
  }
  setHidden($('#screenResults'),false);
}

function toggleSfxSetting(){
  unlockAudioOnGesture();
  sound=!sound;
  if(!sound)stopSfx();
  syncAudioGains();
  save();syncSoundButton();syncSettingsUI();
  if(sound)playUiClick();
}

function toggleMusicSetting(){
  unlockAudioOnGesture();
  MusicManager.setEnabled(!music);
  save();syncSoundButton();syncSettingsUI();
  playUiClick();
}

if($('#roll'))$('#roll').addEventListener('click',rollClick);
if($('#die')){
  const dieNode=$('#die');
  dieNode.addEventListener('pointerdown',e=>{
    if(e.isPrimary===false||(typeof e.button==='number'&&e.button!==0))return;
    if(canDiceRoam()){
      stopFloatingDice({keepCurrentPosition:true,fromTap:true});
    }
  });
  dieNode.addEventListener('pointercancel',()=>{
    floatingDice.frozenOnTap=false;
    syncFloatingDice();
  });
  dieNode.addEventListener('click',()=>{
    floatingDice.frozenOnTap=false;
    rollClick();
  });
  dieNode.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault();
      floatingDice.frozenOnTap=false;
      rollClick();
    }
  });
}
$('#new').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();stopSfx();fresh();build();makeCube();settleDice(5,false);msg('');setHidden($('#screenResults'),true);setHidden($('#screenPause'),true);maybeScheduleBotTurn();});
$('#sound').addEventListener('click',()=>{sound=!sound;if(!sound){stopSfx();}syncAudioGains();save();syncSoundButton();syncSettingsUI();});
if($('#musicBtn'))$('#musicBtn').addEventListener('click',toggleMusicSetting);
syncSoundButton();

if($('#pauseBtn'))$('#pauseBtn').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();pauseGame();});
if($('#btnPauseResume'))$('#btnPauseResume').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();resumeGame();});
if($('#btnPauseSound'))$('#btnPauseSound').addEventListener('click',toggleSfxSetting);
if($('#btnPauseMusic'))$('#btnPauseMusic').addEventListener('click',toggleMusicSetting);
if($('#btnPauseRestart'))$('#btnPauseRestart').addEventListener('click',()=>{playUiClick();askPauseConfirm('restart');});
if($('#btnPauseHome'))$('#btnPauseHome').addEventListener('click',()=>{playUiClick();askPauseConfirm('home');});
if($('#btnPauseConfirmNo'))$('#btnPauseConfirmNo').addEventListener('click',()=>{playUiClick();pauseConfirmAction=null;setHidden($('#pauseConfirmBox'),true);});
if($('#btnPauseConfirmYes'))$('#btnPauseConfirmYes').addEventListener('click',()=>{
  playUiClick();
  const act=pauseConfirmAction;pauseConfirmAction=null;
  setHidden($('#pauseConfirmBox'),true);
  if(act==='restart'){
    stopSfx();fresh();build();makeCube();settleDice(5,false);msg('');
    setHidden($('#screenPause'),true);
    MusicManager.ensureActive();
    maybeScheduleBotTurn();
  }else if(act==='home'){
    stopSfx();clearPausableTimers();activeDiceAnim=null;restoreDiceStageToDock();
    if(rolling||pendingMove){rolling=false;diceRolling=false;die=null;currentRoll=null;pendingMove=null;matchGen++;}
    paused=false;save();showScreen('home');
  }
});

function enterFromSplash(){
  unlockAudioOnGesture();
  playUiClick();
  showScreen('home');
}
if($('#btnSplashEnter'))$('#btnSplashEnter').addEventListener('click',e=>{e.stopPropagation();enterFromSplash();});
if($('#screenSplash'))$('#screenSplash').addEventListener('click',enterFromSplash);

if($('#btnGoPlay'))$('#btnGoPlay').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();showScreen('setup');});
if($('#btnGoProfiles'))$('#btnGoProfiles').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();setHidden($('#profileEditorBox'),true);setHidden($('#profileDeleteConfirm'),true);showScreen('profiles');});
if($('#btnGoHow'))$('#btnGoHow').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();showScreen('how');});
if($('#btnGoSettings'))$('#btnGoSettings').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();showScreen('settings');});
if($('#btnGoAbout'))$('#btnGoAbout').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();showScreen('about');});
if($('#btnSetupBack'))$('#btnSetupBack').addEventListener('click',()=>{playUiClick();showScreen('home');});
if($('#btnProfilesBack'))$('#btnProfilesBack').addEventListener('click',()=>{playUiClick();setHidden($('#profileEditorBox'),true);setHidden($('#profileDeleteConfirm'),true);showScreen('home');});
if($('#btnHowBack'))$('#btnHowBack').addEventListener('click',()=>{playUiClick();showScreen('home');});
if($('#btnSettingsBack'))$('#btnSettingsBack').addEventListener('click',()=>{playUiClick();showScreen('home');});
if($('#btnAboutBack'))$('#btnAboutBack').addEventListener('click',()=>{playUiClick();showScreen('home');});

function openProfileEditor(mode){
  profileEditorMode=mode;
  const active=getActiveProfile();
  profileEditorTargetId=mode==='edit'?active.id:null;
  profileEditorAvatarId=mode==='edit'?active.avatarId:PROFILE_AVATARS[profilesStore.profiles.length%PROFILE_AVATARS.length].id;
  const inp=$('#inputProfileName'),errEl=$('#profileEditorError');
  if(inp)inp.value=mode==='edit'?active.name:'';
  setHidden(errEl,true);
  setHidden($('#profileDeleteConfirm'),true);
  const grid=$('#avatarPickerGrid');
  if(grid){
    grid.innerHTML='';
    PROFILE_AVATARS.forEach(av=>{
      const btn=document.createElement('button');
      btn.type='button';btn.className='avatar-choice';
      btn.setAttribute('aria-pressed',String(av.id===profileEditorAvatarId));
      btn.innerHTML=makeAvatarSvg(av.id);
      const lbl=document.createElement('span');lbl.textContent=av.label;
      btn.appendChild(lbl);
      btn.addEventListener('click',()=>{
        playUiClick();
        profileEditorAvatarId=av.id;
        Array.from(grid.children).forEach((ch,idx)=>ch.setAttribute('aria-pressed',String(PROFILE_AVATARS[idx].id===av.id)));
      });
      grid.appendChild(btn);
    });
  }
  setHidden($('#profileEditorBox'),false);
  if(inp&&typeof inp.focus==='function')inp.focus();
}
if($('#btnNewProfile'))$('#btnNewProfile').addEventListener('click',()=>{playUiClick();openProfileEditor('create');});
if($('#btnEditProfile'))$('#btnEditProfile').addEventListener('click',()=>{playUiClick();openProfileEditor('edit');});
if($('#btnCancelProfile'))$('#btnCancelProfile').addEventListener('click',()=>{playUiClick();setHidden($('#profileEditorBox'),true);});
if($('#profileEditorBox'))$('#profileEditorBox').addEventListener('submit',e=>{
  e.preventDefault();
  playUiClick();
  const inp=$('#inputProfileName'),errEl=$('#profileEditorError');
  const val=inp?inp.value:'';
  const res=profileEditorMode==='edit'
    ?updateProfile(profileEditorTargetId,val,profileEditorAvatarId)
    :createProfile(val,profileEditorAvatarId);
  if(!res.ok){
    if(errEl){errEl.textContent=res.error;setHidden(errEl,false);}
    return;
  }
  setHidden($('#profileEditorBox'),true);
});
if($('#btnDeleteProfile'))$('#btnDeleteProfile').addEventListener('click',()=>{
  playUiClick();
  setHidden($('#profileEditorBox'),true);
  setHidden($('#profileDeleteConfirm'),false);
});
if($('#btnProfileDeleteNo'))$('#btnProfileDeleteNo').addEventListener('click',()=>{playUiClick();setHidden($('#profileDeleteConfirm'),true);});
if($('#btnProfileDeleteYes'))$('#btnProfileDeleteYes').addEventListener('click',()=>{
  playUiClick();
  deleteProfile(getActiveProfile().id);
  setHidden($('#profileDeleteConfirm'),true);
});

[0,1,2,3].forEach(idx=>{
  const sel=$(`#seatProfileSelect${idx}`);
  if(sel)sel.addEventListener('change',e=>{playUiClick();setSeatProfileAssignment(idx,e.target.value);});
});

if($('#btnModeVsAi'))$('#btnModeVsAi').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();configureMatch({mode:'vs-ai'});});
if($('#btnModePassPlay'))$('#btnModePassPlay').addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();configureMatch({mode:'pass-play'});});
[1,2,3].forEach(cnt=>{
  const b=$(`#optHumanCount${cnt}`);
  if(b)b.addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();configureMatch({mode:'vs-ai',humans:cnt});});
});
[['Easy','easy'],['Medium','medium'],['Hard','hard']].forEach(([cap,val])=>{
  const b=$(`#optBot${cap}`);
  if(b)b.addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();configureMatch({mode:'vs-ai',difficulty:val});});
});
[2,3,4].forEach(cnt=>{
  const b=$(`#optPassCount${cnt}`);
  if(b)b.addEventListener('click',()=>{unlockAudioOnGesture();playUiClick();configureMatch({mode:'pass-play',passCount:cnt});});
});

if($('#btnStartNewMatch'))$('#btnStartNewMatch').addEventListener('click',()=>{
  unlockAudioOnGesture();playUiClick();stopSfx();fresh();showScreen('game');settleDice(5,false);msg('');
});
if($('#btnResumeSaved'))$('#btnResumeSaved').addEventListener('click',()=>{
  unlockAudioOnGesture();playUiClick();
  if(!hasSavedMatch())fresh();
  paused=false;showScreen('game');
});

if($('#optSoundToggle'))$('#optSoundToggle').addEventListener('click',toggleSfxSetting);
if($('#optVolume'))$('#optVolume').addEventListener('input',e=>{
  unlockAudioOnGesture();
  const v=Number(e.target.value);
  if(Number.isFinite(v)){
    volume=Math.max(0,Math.min(1,v/100));
    activeHtmlSfx.forEach(a=>{a.volume=volume;});
    syncAudioGains();
    save();syncSettingsUI();
  }
});
if($('#optMusicToggle'))$('#optMusicToggle').addEventListener('click',toggleMusicSetting);
if($('#optMusicVolume'))$('#optMusicVolume').addEventListener('input',e=>{
  unlockAudioOnGesture();
  const v=Number(e.target.value);
  if(Number.isFinite(v)){
    MusicManager.setVolume(v/100);
    save();syncSettingsUI();
  }
});
if($('#optMusicOrder'))$('#optMusicOrder').addEventListener('click',()=>{
  unlockAudioOnGesture();
  playUiClick();
  MusicManager.setOrder(musicOrder==='shuffle'?'sequential':'shuffle');
  save();syncSettingsUI();
});
if($('#optVibrateToggle'))$('#optVibrateToggle').addEventListener('click',()=>{
  if(!hasVibrationSupport())return;
  playUiClick();
  vibration=!vibration;
  if(vibration)triggerVibrate(20);
  save();syncSettingsUI();
});

if($('#btnResultsRematch'))$('#btnResultsRematch').addEventListener('click',()=>{
  unlockAudioOnGesture();playUiClick();stopSfx();fresh();showScreen('game');settleDice(5,false);msg('');
});
if($('#btnResultsHome'))$('#btnResultsHome').addEventListener('click',()=>{
  unlockAudioOnGesture();playUiClick();stopSfx();fresh();showScreen('home');
});

if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&currentScreen==='game'){
      if(paused)resumeGame();
      else pauseGame();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    MusicManager.onVisibilityChange(document.hidden);
    if(!document.hidden)syncFloatingDice();
  });
  document.addEventListener('pointerdown',()=>{unlockAudioOnGesture();},{once:false});
  document.addEventListener('keydown',()=>{unlockAudioOnGesture();},{once:false});
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  const onViewportShift=()=>{
    if(floatingDice.roaming){
      const zones=computeDiceSafeZones();
      if(!isFloatingPointSafe(floatingDice.x,floatingDice.y,zones)){
        const nearest=pickNearestCandidate(floatingDice.x,floatingDice.y,zones.candidates);
        floatingDice.x=nearest[0];floatingDice.y=nearest[1];
        applyFloatingDiceTransform(true);
      }
    }
  };
  window.addEventListener('resize',onViewportShift,{passive:true});
  window.addEventListener('orientationchange',onViewportShift,{passive:true});
}

(() => {
  const boardEl = $('#board');
  if (!boardEl || typeof boardEl.addEventListener !== 'function') return;

  let activeBoardPointer = null;
  let lastPointerActivation = { time: 0, x: 0, y: 0 };

  function clearTouchActiveClasses() {
    if (typeof boardEl.querySelectorAll !== 'function') return;
    boardEl.querySelectorAll('.piece.piece-touch-active').forEach(el => {
      if (el.classList) el.classList.remove('piece-touch-active');
    });
  }

  function findClosestLegalPiece(clientX, clientY, targetEl) {
    if (!pendingMove || !Array.isArray(pendingMove.options) || typeof boardEl.querySelectorAll !== 'function') return null;
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;

    const legalIds = new Set(pendingMove.options.map(m => m.piece));
    const legalEls = Array.from(boardEl.querySelectorAll('.piece.legal-piece'))
      .filter(el => el.dataset && Number(el.dataset.player) === pendingMove.pi && legalIds.has(Number(el.dataset.piece)));
    if (!legalEls.length) return null;

    const boardRect = typeof boardEl.getBoundingClientRect === 'function' ? boardEl.getBoundingClientRect() : null;
    const baseUnit = boardRect && boardRect.width > 0 ? boardRect.width : 360;
    const maxHitRadius = Math.max(26, Math.min(44, baseUnit * 0.082));

    let bestEl = null;
    let bestDist = Infinity;
    for (const el of legalEls) {
      if (typeof el.getBoundingClientRect !== 'function') continue;
      const r = el.getBoundingClientRect();
      if (!r || (!r.width && !r.height)) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d = Math.hypot(clientX - cx, clientY - cy);
      if (d < bestDist) {
        bestDist = d;
        bestEl = el;
      }
    }
    if (!bestEl || bestDist > maxHitRadius) return null;

    const directOwnPiece = targetEl && targetEl.closest ? targetEl.closest('.piece') : null;
    if (directOwnPiece && directOwnPiece !== bestEl && directOwnPiece.dataset && Number(directOwnPiece.dataset.player) === pendingMove.pi) {
      const ownId = Number(directOwnPiece.dataset.piece);
      const bestCell = bestEl.closest ? bestEl.closest('.cell, .base-slot') : null;
      const directCell = directOwnPiece.closest ? directOwnPiece.closest('.cell, .base-slot') : null;
      if (!legalIds.has(ownId) && bestCell !== directCell && typeof directOwnPiece.getBoundingClientRect === 'function') {
        const dr = directOwnPiece.getBoundingClientRect();
        const dd = Math.hypot(clientX - (dr.left + dr.width / 2), clientY - (dr.top + dr.height / 2));
        const directRadius = Math.max(7, dr.width * 0.52);
        if (dd <= directRadius) return null;
      }
    }

    return { pieceId: Number(bestEl.dataset.piece), el: bestEl, dist: bestDist };
  }

  function findClosestRoyalCell(clientX, clientY) {
    if (!pendingRoyal || !Number.isFinite(clientX) || !Number.isFinite(clientY) || typeof boardEl.querySelectorAll !== 'function') return null;
    const cells = Array.from(boardEl.querySelectorAll('.cell.royal-pick, .cell.path[data-path]'));
    const boardRect = typeof boardEl.getBoundingClientRect === 'function' ? boardEl.getBoundingClientRect() : null;
    const baseUnit = boardRect && boardRect.width > 0 ? boardRect.width : 360;
    const maxHitRadius = Math.max(22, Math.min(36, baseUnit * 0.068));
    let bestCell = null;
    let bestDist = Infinity;
    for (const c of cells) {
      if (typeof c.getBoundingClientRect !== 'function') continue;
      const r = c.getBoundingClientRect();
      const d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
      if (d < bestDist) { bestDist = d; bestCell = c; }
    }
    return bestDist <= maxHitRadius ? bestCell : null;
  }

  function activateBoardTarget(targetEl, clientX, clientY) {
    if (paused || rolling || diceRolling || resolvingWait) return false;

    if (pendingRoyal) {
      if (players[pendingRoyal.pi]?.isBot || pendingRoyal.pi !== turn) return false;
      let cell = targetEl && targetEl.closest ? targetEl.closest('.cell') : null;
      if ((!cell || cell.dataset.path === undefined) && Number.isFinite(clientX) && Number.isFinite(clientY)) {
        cell = findClosestRoyalCell(clientX, clientY);
      }
      if (!cell || cell.dataset.path === undefined) return false;
      const pi = pendingRoyal.pi, sq = Number(cell.dataset.path);
      if (!Number.isInteger(sq) || sq < 0 || sq >= TRACK_LEN) return false;
      royalCell[pi] = sq;
      royalPiece[pi] = players[pi].pieces.findIndex(v => v >= 0 && v < TRACK_LEN && absIndex(pi, v) === sq);
      if (royalPiece[pi] < 0) royalPiece[pi] = null;
      const pending = pendingRoyal; pendingRoyal = null; skipRoyalSixCount = true;
      playEventSfx('royalAction',{eventId:`royHuman:${matchGen}:${sfxRollSeq}:${pi}:${sq}`,dedupWindowMs:70});
      msg(''); render();
      resolveRoll(pending.roll, { interactive: pending.interactive !== false });
      return true;
    }

    if (pendingMove && !players[pendingMove.pi]?.isBot && pendingMove.pi === turn) {
      const legalIds = new Set(pendingMove.options.map(m => m.piece));
      const hasCoords = Number.isFinite(clientX) && Number.isFinite(clientY);
      const nearestLegal = hasCoords ? findClosestLegalPiece(clientX, clientY, targetEl) : null;

      const pieceEl = targetEl && targetEl.closest ? targetEl.closest('.piece') : null;
      if (pieceEl && pieceEl.dataset && pieceEl.dataset.player !== undefined && pieceEl.dataset.piece !== undefined) {
        const owner = Number(pieceEl.dataset.player);
        const pid = Number(pieceEl.dataset.piece);
        if (owner === pendingMove.pi) {
          if (legalIds.has(pid)) {
            if (hasCoords && nearestLegal && nearestLegal.el && nearestLegal.el !== pieceEl && typeof pieceEl.getBoundingClientRect === 'function') {
              const pr = pieceEl.getBoundingClientRect();
              const pd = Math.hypot(clientX - (pr.left + pr.width / 2), clientY - (pr.top + pr.height / 2));
              if (nearestLegal.dist + 2 < pd) {
                if (nearestLegal.el.classList) nearestLegal.el.classList.add('piece-touch-active');
                return selectPieceMove(nearestLegal.pieceId);
              }
            }
            if (pieceEl.classList) pieceEl.classList.add('piece-touch-active');
            return selectPieceMove(pid);
          }
          if (pendingMove.roll === 6) {
            const forbiddenIds = new Set(forbiddenSixMoves(pendingMove.pi, 6).map(m => m.piece));
            if (forbiddenIds.has(pid)) {
              return selectPieceMove(pid);
            }
          }
        }
      }

      const slotEl = targetEl && targetEl.closest ? targetEl.closest('.base-slot') : null;
      if (slotEl && slotEl.querySelector) {
        const ownPieces = Array.from(slotEl.querySelectorAll(`.piece[data-player="${pendingMove.pi}"]`));
        const match = ownPieces.find(el => legalIds.has(Number(el.dataset.piece)));
        if (match) {
          if (match.classList) match.classList.add('piece-touch-active');
          return selectPieceMove(Number(match.dataset.piece));
        }
      }

      const cellEl = targetEl && targetEl.closest ? targetEl.closest('.cell') : null;
      if (cellEl && cellEl.querySelectorAll) {
        const ownPieces = Array.from(cellEl.querySelectorAll(`.piece[data-player="${pendingMove.pi}"]`));
        const legalInCell = ownPieces.filter(el => legalIds.has(Number(el.dataset.piece)));
        if (legalInCell.length === 1) {
          if (legalInCell[0].classList) legalInCell[0].classList.add('piece-touch-active');
          return selectPieceMove(Number(legalInCell[0].dataset.piece));
        }
        if (legalInCell.length > 1) {
          let chosenEl = legalInCell[0];
          if (hasCoords) {
            let minD = Infinity;
            for (const el of legalInCell) {
              if (typeof el.getBoundingClientRect !== 'function') continue;
              const r = el.getBoundingClientRect();
              const d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
              if (d < minD) { minD = d; chosenEl = el; }
            }
          }
          if (chosenEl.classList) chosenEl.classList.add('piece-touch-active');
          return selectPieceMove(Number(chosenEl.dataset.piece));
        }
        if (pendingMove.roll === 6 && ownPieces.length) {
          const forbiddenIds = new Set(forbiddenSixMoves(pendingMove.pi, 6).map(m => m.piece));
          const fMatch = ownPieces.find(el => forbiddenIds.has(Number(el.dataset.piece)));
          if (fMatch) return selectPieceMove(Number(fMatch.dataset.piece));
        }
      }

      if (nearestLegal) {
        if (nearestLegal.el && nearestLegal.el.classList) nearestLegal.el.classList.add('piece-touch-active');
        return selectPieceMove(nearestLegal.pieceId);
      }
    }
    return false;
  }

  boardEl.addEventListener('pointerdown', e => {
    if (e.isPrimary === false || (typeof e.button === 'number' && e.button !== 0)) return;
    activeBoardPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() };
    if (pendingMove && !players[pendingMove.pi]?.isBot && pendingMove.pi === turn && !paused && !rolling && !diceRolling && !resolvingWait) {
      const candidate = findClosestLegalPiece(e.clientX, e.clientY, e.target);
      if (candidate && candidate.el && candidate.el.classList) {
        clearTouchActiveClasses();
        candidate.el.classList.add('piece-touch-active');
      }
    }
  });

  boardEl.addEventListener('pointercancel', () => {
    activeBoardPointer = null;
    clearTouchActiveClasses();
  });

  boardEl.addEventListener('pointerup', e => {
    clearTouchActiveClasses();
    if (e.isPrimary === false || (typeof e.button === 'number' && e.button !== 0)) return;
    if (activeBoardPointer && e.pointerId !== undefined && activeBoardPointer.id !== undefined && e.pointerId !== activeBoardPointer.id) return;
    const startPt = activeBoardPointer;
    activeBoardPointer = null;
    if (startPt && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
      const drift = Math.hypot(e.clientX - startPt.x, e.clientY - startPt.y);
      if (drift > 36) return;
    }
    lastPointerActivation = { time: Date.now(), x: e.clientX || 0, y: e.clientY || 0 };
    activateBoardTarget(e.target, e.clientX, e.clientY);
  });

  boardEl.addEventListener('click', e => {
    const hasCoords = Number.isFinite(e.clientX) && Number.isFinite(e.clientY);
    if (hasCoords && Date.now() - lastPointerActivation.time < 450) {
      lastPointerActivation.time = 0;
      return;
    }
    activateBoardTarget(e.target, e.clientX, e.clientY);
  });
})();

window.RIAKLudoRules={
  getState:()=>({players,turn,finished,sixStreak,autoReleasedFirstSix:autoReleasedFirstSix.slice(),royalCell,royalPiece,matchTurns,matchId,matchResultRecorded,pathCount:path.length,rolling,diceRolling,resolvingWait,die,currentRoll,lastResolvedRoll,pendingRoyal,pendingMove,lastEmoji:lastEmoji.slice(),paused,currentScreen,gameMode,humanCount,passPlayerCount,botDifficulty,activeTotal:activeTotal()}),
  getSettings:()=>({sound,volume,music,musicVolume,musicOrder,vibration,vibrationSupported:hasVibrationSupport(),gameMode,humanCount,passPlayerCount,botDifficulty}),
  getAudioReport:()=>({
    unlocked:audioUnlocked,
    ctxState:audioCtx?audioCtx.state:'none',
    sfxStatus:Object.fromEntries(Object.entries(sfxStatus).map(([k,v])=>[k,{...v}])),
    sfxDiversity:getSfxDiversityReport(),
    music:MusicManager.getReport()
  }),
  getSfxReport:getSfxDiversityReport,
  getMusicReport:()=>MusicManager.getReport(),
  musicManager:MusicManager,
  getBoardMap:()=>({path:path.map(p=>p.slice()),lanes:lanes.map(l=>l.map(p=>p.slice())),starts:starts.slice(),safe:safe.slice(),public:public.slice(),arenaPath:arenaPathXY.map(p=>p.slice()),arenaLanes:arenaLaneXY.map(l=>l.map(p=>p.slice())),arenaPalaces:arenaPalaceCenters.map(p=>p.slice())}),
  getVisualDiceValue,settleDice,evalDiceBounce,buildDiceFlightPath,getLastDiceFlight:()=>lastDiceFlight?{...lastDiceFlight,waypoints:lastDiceFlight.waypoints.map(p=>p.slice())}:null,restoreDiceStageToDock,
  canDiceRoam,syncFloatingDice,stepFloatingDice,stopFloatingDice,computeDiceSafeZones,
  getFloatingDiceState:()=>({roaming:floatingDice.roaming,frozenOnTap:floatingDice.frozenOnTap,mode:floatingDice.mode,x:floatingDice.x,y:floatingDice.y,targetX:floatingDice.targetX,targetY:floatingDice.targetY,dock:[floatingDice.dockX,floatingDice.dockY],w:floatingDice.w,h:floatingDice.h,vw:floatingDice.vw,vh:floatingDice.vh,candidateCount:floatingDice.candidates.length,waypointsVisited:floatingDice.waypointsVisited}),
  playSfx,playEventSfx,pickFromSfxBag,playStepTick,playFreezeSfx,playDiceRollStart,playDiceTick,playDiceResult,playUiClick,unlockAudioOnGesture,preloadAllSfx,switchMusic,
  playNextMusicTrack:()=>MusicManager.next(true),
  playMusicTrackAt:idx=>MusicManager.playTrackAt(idx,true),
  setMusicOrder:o=>{MusicManager.setOrder(o);save();syncSettingsUI();},
  validateMoveRequest,perform,moves,forbiddenSixMoves,isForbiddenSixHavenEntry,getMostAdvancedFieldPiece,hasCaptureOpportunity,canCaptureMove,unfreezeAllowed,absIndex,captureAt,freezePenalty,finishIfWon,syncRoyalProtection,
  resolveRoll,selectPieceMove,attemptPieceMove,pickSmartBotMove,pickBotRoyalSquare,configureMatch,fresh,executeRollFlow,
  getProfilesState:()=>JSON.parse(JSON.stringify(profilesStore)),
  getActiveProfile:()=>JSON.parse(JSON.stringify(getActiveProfile())),
  getWinRate,createProfile,updateProfile,deleteProfile,setActiveProfile,setSeatProfileAssignment,
  getAchievementsCatalog:()=>ACHIEVEMENTS.map(a=>({id:a.id,icon:a.icon,title:a.title,desc:a.desc,target:a.target})),
  getProfileAvatars:()=>PROFILE_AVATARS.map(a=>({...a})),
  finalizeMatchStats,
  showScreen,pauseGame,resumeGame,
  setTurnForTest:i=>{turn=i;},
  setAutoReleasedForTest:(i,val)=>{if(i>=0&&i<4)autoReleasedFirstSix[i]=!!val;},
  diceFaces:{front:1,back:6,right:3,left:4,top:5,bottom:2},
  diceTargets:targetRot,dicePips:pipPatterns
};

if(!load())fresh();
build();makeCube();syncSoundButton();syncSettingsUI();syncSetupUI();
preloadAllSfx();
if(music)MusicManager.start();

if($('#screenSplash')){
  showScreen('splash');
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  splashTimer=setTimeout(()=>{if(currentScreen==='splash')showScreen('home');},reduced?120:1150);
}else if($('#screenHome')){
  showScreen('home');
}
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
