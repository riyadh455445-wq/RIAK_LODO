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
const activeFiles = fs.readdirSync(path.join(root, 'public', 'assets', 'aistudio')).sort();
assert.strictEqual(activeFiles.length, 23, `expected 23 active playlist files in public/assets/aistudio, got ${activeFiles.length}`);

// 3. Verify all 28 old songs remain safely preserved in independent backup directory
const backupDir = path.join(root, 'backups', 'old_music_28');
const backupFiles = fs.readdirSync(path.join(backupDir, 'aistudio')).sort();
assert.strictEqual(backupFiles.length, 28, `expected 28 backed-up old files, got ${backupFiles.length}`);
assert(fs.existsSync(path.join(backupDir, 'MUSIC_LIBRARY_OLD_28.json')), 'missing old library backup manifest');

// 4. Mock HTMLAudioElement inside VM to test unified MusicManager behavior
const audioInstances = [];
class FakeAudio {
  constructor() {
    this.src = '';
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

console.log('Audio integration checks passed: 8 SFX clips + all 23 Algerian music tracks verified, 28 old tracks safely backed up, single Audio element, sequential wrap 22->0, and non-repeating shuffle.');
