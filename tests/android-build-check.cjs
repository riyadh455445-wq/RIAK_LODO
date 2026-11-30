const fs = require('fs');
const path = require('path');
const assert = require('assert');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..');

function mustExist(rel) {
  const full = path.join(root, rel);
  assert(fs.existsSync(full), `Missing required file: ${rel}`);
  return full;
}

function mustNotExist(rel) {
  const full = path.join(root, rel);
  assert(!fs.existsSync(full), `Stale file must be removed: ${rel}`);
}

function pngDimensions(rel) {
  const buf = fs.readFileSync(mustExist(rel));
  assert.strictEqual(buf.slice(0, 8).toString('hex'), '89504e470d0a1a0a', `Not a valid PNG: ${rel}`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

function sha256(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(mustExist(rel))).digest('hex');
}

// 1. Official web icons
assert.deepStrictEqual(
  (() => { const d = pngDimensions('assets/icons/icon-192.png'); return [d.width, d.height]; })(),
  [192, 192]
);
assert.deepStrictEqual(
  (() => { const d = pngDimensions('assets/icons/icon-512.png'); return [d.width, d.height]; })(),
  [512, 512]
);
assert.deepStrictEqual(
  (() => { const d = pngDimensions('assets/icons/icon-1024.png'); return [d.width, d.height]; })(),
  [1024, 1024]
);

// 2. Android launcher, round, adaptive foreground icons
mustNotExist('android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml');
mustNotExist('android/app/src/main/res/drawable/ic_launcher_background.xml');

const densities = {
  mdpi: [48, 108],
  hdpi: [72, 162],
  xhdpi: [96, 216],
  xxhdpi: [144, 324],
  xxxhdpi: [192, 432],
};

for (const [d, [legacy, adaptive]] of Object.entries(densities)) {
  const sq = pngDimensions(`android/app/src/main/res/mipmap-${d}/ic_launcher.png`);
  assert.strictEqual(sq.width, legacy);
  assert.strictEqual(sq.height, legacy);

  const rd = pngDimensions(`android/app/src/main/res/mipmap-${d}/ic_launcher_round.png`);
  assert.strictEqual(rd.width, legacy);
  assert.strictEqual(rd.height, legacy);

  const fg = pngDimensions(`android/app/src/main/res/mipmap-${d}/ic_launcher_foreground.png`);
  assert.strictEqual(fg.width, adaptive);
  assert.strictEqual(fg.height, adaptive);
}

// 3. Splash screens across all orientations/densities
const expectedSplashes = [
  ['android/app/src/main/res/drawable/splash.png', 720, 1280],
  ['android/app/src/main/res/drawable-port-mdpi/splash.png', 320, 480],
  ['android/app/src/main/res/drawable-port-hdpi/splash.png', 480, 800],
  ['android/app/src/main/res/drawable-port-xhdpi/splash.png', 720, 1280],
  ['android/app/src/main/res/drawable-port-xxhdpi/splash.png', 960, 1600],
  ['android/app/src/main/res/drawable-port-xxxhdpi/splash.png', 1280, 1920],
  ['android/app/src/main/res/drawable-land-mdpi/splash.png', 480, 320],
  ['android/app/src/main/res/drawable-land-hdpi/splash.png', 800, 480],
  ['android/app/src/main/res/drawable-land-xhdpi/splash.png', 1280, 720],
  ['android/app/src/main/res/drawable-land-xxhdpi/splash.png', 1600, 960],
  ['android/app/src/main/res/drawable-land-xxxhdpi/splash.png', 1920, 1280],
];

for (const [rel, w, h] of expectedSplashes) {
  const dim = pngDimensions(rel);
  assert.strictEqual(dim.width, w, `Width mismatch for ${rel}`);
  assert.strictEqual(dim.height, h, `Height mismatch for ${rel}`);
  assert(dim.bytes > 20000, `Splash image looks unexpectedly tiny (${dim.bytes} bytes): ${rel}`);
}

// 4. Capacitor + Manifest + Native Android config
const capConfig = JSON.parse(fs.readFileSync(mustExist('capacitor.config.json'), 'utf8'));
assert.strictEqual(capConfig.appId, 'com.riak.ludo');
assert.strictEqual(capConfig.appName, 'RIAK LUDO');
assert.strictEqual(capConfig.webDir, 'www');

const webManifest = JSON.parse(fs.readFileSync(mustExist('manifest.webmanifest'), 'utf8'));
assert.strictEqual(webManifest.name, 'RIAK LUDO – ROYAL EDITION');
assert.strictEqual(webManifest.short_name, 'RIAK LUDO');
assert.strictEqual(webManifest.display, 'fullscreen');

const stringsXml = fs.readFileSync(mustExist('android/app/src/main/res/values/strings.xml'), 'utf8');
assert(stringsXml.includes('<string name="app_name">RIAK LUDO</string>'));
assert(stringsXml.includes('<string name="package_name">com.riak.ludo</string>'));

mustExist('android/app/src/main/res/values/colors.xml');
mustExist('android/app/src/main/res/values/styles.xml');
mustExist('android/app/src/main/res/values-v28/styles.xml');
mustExist('android/app/src/main/res/values-v31/styles.xml');

const mainActivity = fs.readFileSync(mustExist('android/app/src/main/java/com/riak/ludo/MainActivity.java'), 'utf8');
assert(mainActivity.includes('WindowInsetsControllerCompat'));
assert(mainActivity.includes('FLAG_KEEP_SCREEN_ON'));

const appGradle = fs.readFileSync(mustExist('android/app/build.gradle'), 'utf8');
assert(appGradle.includes('applicationId "com.riak.ludo"'));
assert(appGradle.includes('versionCode 4'));
assert(appGradle.includes('versionName "1.4.0"'));

const androidManifest = fs.readFileSync(mustExist('android/app/src/main/AndroidManifest.xml'), 'utf8');
assert(!androidManifest.includes('ACCESS_FINE_LOCATION'));
assert(!androidManifest.includes('CAMERA'));
assert(!androidManifest.includes('RECORD_AUDIO'));
assert(!androidManifest.includes('READ_EXTERNAL_STORAGE'));

// 5. Verify synced offline assets inside android/app/src/main/assets/public
const coreSynced = [
  'index.html',
  'game.js',
  'algerian-royal.css',
  'algerian-visuals.js',
  'sw.js',
  'manifest.webmanifest',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-1024.png',
  'assets/audio/win.m4a',
  'assets/audio/finish.m4a',
  'assets/audio/return-base.m4a',
  'assets/audio/capture.m4a',
  'assets/audio/release.m4a',
  'assets/audio/bonus/bonus-01.m4a',
  'assets/audio/bonus/bonus-02.m4a',
  'assets/audio/bonus/bonus-03.m4a',
];

for (const rel of coreSynced) {
  assert.strictEqual(
    sha256(rel),
    sha256(path.join('android/app/src/main/assets/public', rel)),
    `Synced Android WebView asset checksum mismatch: ${rel}`
  );
}

const srcTracks = fs.readdirSync(path.join(root, 'public/assets/aistudio')).filter(f => f.endsWith('.m4a')).sort();
const syncedTracksDir = path.join(root, 'android/app/src/main/assets/public/public/assets/aistudio');
const syncedFiles = fs.readdirSync(syncedTracksDir).sort();
assert.strictEqual(srcTracks.length, 23, `Expected 23 m4a tracks, found ${srcTracks.length}`);
assert.deepStrictEqual(syncedFiles, srcTracks, 'Synced Android playlist files must match exact 23 .m4a tracks with zero mp4/png bloat');

// 6. Verify GitHub Actions CI APK workflow
const workflow = fs.readFileSync(mustExist('.github/workflows/build-android-apk.yml'), 'utf8');
assert(workflow.includes('workflow_dispatch'));
assert(workflow.includes('./gradlew assembleRelease'));
assert(workflow.includes('apksigner'));
assert(workflow.includes('RIAK_LUDO_ROYAL_EDITION.apk'));

console.log(`ANDROID_BUILD_CHECK_PASSED: 15 launcher/adaptive PNGs, 11 splash PNGs, 3 web PNGs, ${coreSynced.length} core synced assets, ${syncedTracksDir ? srcTracks.length : 0} playlist tracks, GitHub Actions APK pipeline verified.`);
