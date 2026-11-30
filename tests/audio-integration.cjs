const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { makeHarness } = require('./mock-dom.cjs');

const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

// 1. Verify all 8 SFX clips remain intact and precached
const expectedSfx = ['win.m4a', 'finish.m4a', 'return-base.m4a', 'capture.m4a', 'release.m4a', 'bonus/bonus-01.m4a', 'bonus/bonus-02.m4a', 'bonus/bonus-03.m4a'];
for (const f of expectedSfx) {
  const p = path.join(root, 'assets', 'audio', f);
  assert(fs.existsSync(p), `missing SFX ${f}`);
  assert(fs.statSync(p).size > 1000, `empty SFX ${f}`);
  assert(sw.includes(`./assets/audio/${f}`), `not precached: ${f}`);
}
for (const key of ['win', 'finish', 'returnBase', 'capture', 'release', 'bonus1', 'bonus2', 'bonus3']) {
  assert(js.includes(`${key}:`), `missing sound mapping ${key}`);
}
assert(js.includes("addEventListener('click',()=>{sound=!sound"), 'sound toggle handler missing');
assert(js.includes('MusicManager') && js.includes('decodeSfxKey'), 'polyphonic SFX or unified MusicManager missing');
assert(!html.includes('الأصوات الأصلية: غير مدمجة'), 'stale disabled audio label');
assert(html.includes('id="optMusicOrder"'), 'missing #optMusicOrder control in settings');
assert(html.includes('23 مقطوعة'), 'settings label should reflect 23 tracks');

// 2. Verify exactly 23 new Algerian playlist tracks on disk (zero duplicates, zero missing, zero corrupt)
const activeFiles = fs.readdirSync(path.join(root, 'public', 'assets', 'aistudio')).filter(f => /\.(m4a|mp3|ogg|wav)$/i.test(f)).sort();
assert.strictEqual(activeFiles.length, 23, `expected 23 active playlist audio files in public/assets/aistudio, got ${activeFiles.length}`);

// 3. Verify all 28 old songs remain safely preserved in independent backup directory
const backupDir = path.join(root, 'backups', 'old_music_28');
const backupFiles = fs.readdirSync(path.join(backupDir, 'aistudio')).sort();
assert.strictEqual(backupFiles.length, 28, `expected 28 backed-up old files, got ${backupFiles.length}`);
assert(fs.existsSync(path.join(backupDir, 'MUSIC_LIBRARY_OLD_28.json')), 'missing old library backup manifest');

// 4. Mock HTMLAudioElement inside VM to test unified MusicManager behavior
const audioInstances = [];
class FakeAudio {
  constructor(src = '') {
    this.src = src;
    this.preload = 'auto';
    this.loop = false;
    this.volume = 1;
    this.paused = true;
    this.ended = false;
    this.currentTime = 0;
    this.duration = 180;
    this.listeners = {};
    audioInstances.push(this);
  }
  addEventListener(ev, fn) {
    if (!this.listeners[ev]) this.listeners[ev] = [];
    this.listeners[ev].push(fn);
  }
  emit(ev) {
    (this.listeners[ev] || []).forEach(fn => fn());
  }
  load() {}
  play() {
    this.paused = false;
    this.ended = false;
    this.emit('playing');
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

const { ctx } = makeHarness();
ctx.Audio = FakeAudio;
vm.runInNewContext(js, ctx);
const api = ctx.window.RIAKLudoRules;
const report = api.getMusicReport();

assert.strictEqual(report.totalTracks, 23, `expected 23 music tracks, got ${report.totalTracks}`);
assert.strictEqual(new Set(report.tracks.map(t => t.src)).size, 23, 'duplicate track src detected in MUSIC_LIBRARY');
assert.strictEqual(new Set(report.tracks.map(t => t.id)).size, 23, 'duplicate track id detected in MUSIC_LIBRARY');

for (const tr of report.tracks) {
  const diskPath = path.join(root, tr.src.replace(/^\.\//, ''));
  assert(fs.existsSync(diskPath), `missing music file on disk: ${tr.src}`);
  assert(fs.statSync(diskPath).size > 100000, `suspiciously small music file: ${tr.src}`);
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', diskPath], { encoding: 'utf8' });
  const parsed = JSON.parse(out);
  assert(parsed.streams?.some(s => s.codec_type === 'audio') && Number(parsed.format?.duration) > 0, `unplayable track: ${tr.src}`);
}
for (const f of activeFiles) {
  const direct = `./public/assets/aistudio/${f}`;
  assert(report.tracks.some(t => t.src === direct), `active file missing from MUSIC_LIBRARY: ${f}`);
}

// 5. Single persistent Audio element (zero simultaneous playback) across screens, match start, and pause
assert.strictEqual(audioInstances.length, 1, 'MusicManager must allocate strictly one Audio element');
const a = audioInstances[0];
assert.strictEqual(a.preload, 'metadata', 'music audio should use progressive/lazy loading');
assert.strictEqual(a.paused, false, 'music should start cleanly when enabled');
a.currentTime = 42.5;
const initialSrc = a.src;

for (const screen of ['home', 'setup', 'game', 'how', 'settings', 'about', 'home', 'game']) {
  api.showScreen(screen);
  assert.strictEqual(audioInstances.length, 1, 'no second Audio element created on screen transition');
  assert.strictEqual(a.paused, false, `music paused unexpectedly on screen ${screen}`);
  assert.strictEqual(a.src, initialSrc, `track restarted/changed unexpectedly on screen ${screen}`);
  assert.strictEqual(a.currentTime, 42.5, `track position reset unexpectedly on screen ${screen}`);
}
api.pauseGame();
assert.strictEqual(a.paused, false, 'music continues cleanly during Pause screen');
api.resumeGame();
assert.strictEqual(a.paused, false, 'music stays playing after Resume');

// 6. Test playing EVERY SINGLE ONE of the 23 tracks sequentially & verify wrap-around 22 -> 0
api.setMusicOrder('sequential');
const playedSrcs = [];
for (let i = 0; i < 23; i++) {
  api.playMusicTrackAt(i);
  assert.strictEqual(api.getMusicReport().currentIndex, i);
  assert.strictEqual(a.paused, false, `track ${i} failed to play`);
  assert.strictEqual(audioInstances.length, 1, 'must never spawn a second track instance');
  playedSrcs.push(a.src);
}
assert.strictEqual(new Set(playedSrcs).size, 23, 'all 23 distinct tracks must play');

// Auto-advance wrap-around 21 -> 22 -> 0
api.playMusicTrackAt(21);
a.emit('ended');
assert.strictEqual(api.getMusicReport().currentIndex, 22);
a.emit('ended');
assert.strictEqual(api.getMusicReport().currentIndex, 0, 'sequential playlist must loop cleanly from 22 to 0');

// 7. Shuffle mode must visit all 23 tracks cleanly with zero immediate repeats
api.setMusicOrder('shuffle');
let prevIdx = api.getMusicReport().currentIndex;
const visited = new Set([prevIdx]);
for (let step = 0; step < 69; step++) {
  a.emit('ended');
  const nowIdx = api.getMusicReport().currentIndex;
  assert.notStrictEqual(nowIdx, prevIdx, `shuffle immediately repeated track index ${nowIdx}`);
  visited.add(nowIdx);
  prevIdx = nowIdx;
}
assert.strictEqual(visited.size, 23, 'shuffle bag must visit all 23 tracks cleanly');

// 8. Volume & mute persistence checks
api.musicManager.setVolume(0.65);
assert.strictEqual(a.volume, 0.65);
api.musicManager.setEnabled(false);
assert.strictEqual(a.paused, true);
api.musicManager.setEnabled(true);
assert.strictEqual(a.paused, false);
assert.strictEqual(a.volume, 0.65);

// 9. SFX Shuffle Bag diversity, zero consecutive repeat, balanced rotation, dedup, and anti-overlap
const sfxInitReport = api.getSfxReport();
const allPooledClips = new Set();
Object.values(sfxInitReport.pools).forEach(pool => pool.forEach(k => allPooledClips.add(k)));
for (const key of ['win', 'finish', 'returnBase', 'capture', 'release', 'bonus1', 'bonus2', 'bonus3']) {
  assert(allPooledClips.has(key), `SFX clip ${key} is missing from SFX_EVENT_POOLS`);
}
assert.deepStrictEqual(Array.from(sfxInitReport.pools.penaltyReturn), ['returnBase'], 'single-appropriate-clip event should keep natural 1-clip pool');

// Fake AudioContext to exercise synth Shuffle Bags (step, freeze, dice) cleanly
ctx.AudioContext = class FakeAudioContext {
  constructor() { this.state = 'running'; this.currentTime = 1; this.destination = {}; }
  resume() { return Promise.resolve(); }
  createGain() { return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, connect() {} }; }
  createOscillator() { return { type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
};
api.unlockAudioOnGesture();

const multiEventIterations = [
  ['release', 30],
  ['capture', 20],
  ['finish', 30],
  ['winFirst', 20],
  ['winFinish', 20],
  ['royalGrant', 20],
  ['royalAction', 20]
];

for (const [ev, runs] of multiEventIterations) {
  const pool = sfxInitReport.pools[ev];
  const draws = [];
  for (let i = 0; i < runs; i++) {
    const res = api.playEventSfx(ev);
    assert.strictEqual(res.played, true, `${ev} draw #${i} failed to play`);
    assert(pool.includes(res.clip), `${ev} drew unexpected clip ${res.clip}`);
    if (i > 0) {
      assert.notStrictEqual(res.clip, draws[i - 1], `${ev} repeated consecutive clip ${res.clip} at index ${i}`);
    }
    draws.push(res.clip);
    // Exclusive M4A playback ensures strictly at most 1 M4A clip plays at once while MusicManager stays untouched
    assert(api.getSfxReport().stats.currentConcurrentM4a <= 1, `overlapping M4A SFX detected during ${ev}`);
  }
  const counts = api.getSfxReport().counts[ev];
  for (const clip of pool) {
    assert(counts[clip] > 0, `clip ${clip} never picked in ${ev}`);
    assert.strictEqual(counts[clip], runs / pool.length, `unbalanced shuffle bag count for ${ev}.${clip}: ${counts[clip]}`);
  }
}

// Single-clip natural event works cleanly across multiple calls
for (let i = 0; i < 4; i++) {
  const res = api.playEventSfx('penaltyReturn');
  assert.strictEqual(res.played, true);
  assert.strictEqual(res.clip, 'returnBase');
}

// Synth Shuffle Bags (step, freeze, dice) zero consecutive repeats & balanced cycles
const stepDraws = [];
for (let i = 0; i < 24; i++) {
  const f = api.playStepTick();
  assert(f !== null, 'step tick returned null');
  if (i > 0) assert.notStrictEqual(f, stepDraws[i - 1], `step repeated consecutive frequency ${f}`);
  stepDraws.push(f);
}
const freezeDraws = [];
// First verify default 70ms dedup blocks immediate rapid re-trigger
assert(api.playFreezeSfx() !== null, 'initial freeze cue must play');
assert.strictEqual(api.playFreezeSfx(), null, 'rapid duplicate freeze cue within 70ms must be suppressed');
for (let i = 0; i < 18; i++) {
  const v = api.playFreezeSfx({ dedupWindowMs: 0 });
  assert(v !== null, 'freeze cue returned null');
  if (i > 0) assert.notStrictEqual(v, freezeDraws[i - 1], `freeze repeated consecutive variant ${v}`);
  freezeDraws.push(v);
}
const diceTickDraws = [];
for (let i = 0; i < 25; i++) {
  const f = api.playDiceTick();
  if (i > 0) assert.notStrictEqual(f, diceTickDraws[i - 1], `diceTick repeated consecutive frequency ${f}`);
  diceTickDraws.push(f);
}
const diceResultDraws = [];
for (let i = 0; i < 18; i++) {
  const v = api.playDiceResult((i % 6) + 1);
  if (i > 0) assert.notStrictEqual(v, diceResultDraws[i - 1], `diceResult repeated consecutive variant ${v}`);
  diceResultDraws.push(v);
}

// Duplicate / DOM re-render guard checks
const beforeDedup = api.getSfxReport().stats.dedupedCount;
const d1 = api.playEventSfx('capture', { eventId: 'dup-check-1' });
const d2 = api.playEventSfx('capture', { eventId: 'dup-check-1' });
const d3 = api.playEventSfx('capture', { dedupWindowMs: 500 });
assert.strictEqual(d1.played, true);
assert.strictEqual(d2.played, false, 'duplicate eventId must be suppressed');
assert.strictEqual(d3.played, false, 'rapid untokenized re-trigger inside dedupWindowMs must be suppressed');
assert(api.getSfxReport().stats.dedupedCount >= beforeDedup + 2, 'dedupedCount must track suppressed triggers');

const finalSfxReport = api.getSfxReport();
assert.strictEqual(finalSfxReport.m4aUsedKeys.length, 8, 'all 8 M4A SFX files must be actively exercised');
assert(finalSfxReport.stats.maxConcurrentM4a <= 1, `maxConcurrentM4a exceeded 1: ${finalSfxReport.stats.maxConcurrentM4a}`);
const musicAudios = audioInstances.filter(inst => !String(inst.src).includes('./assets/audio/'));
const playingSfxAudios = audioInstances.filter(inst => String(inst.src).includes('./assets/audio/') && !inst.paused);
assert.strictEqual(musicAudios.length, 1, 'MusicManager single Audio instance must remain untouched by SFX');
assert.strictEqual(a.paused, false, 'MusicManager playback must stay active across SFX events');
assert(playingSfxAudios.length <= 1, `at most 1 M4A SFX Audio may play concurrently, got ${playingSfxAudios.length}`);

console.log('Audio integration checks passed: 8 SFX clips Shuffle Bag verified (zero consecutive repeats, anti-overlap, dedup guard) + all 23 Algerian music tracks verified.');
