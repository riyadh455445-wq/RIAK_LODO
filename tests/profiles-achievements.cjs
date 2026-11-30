const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const { Elem, makeHarness } = require('./mock-dom.cjs');

const js = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

function createProfileHarness(storageMap = {}) {
  const { els, ctx } = makeHarness();
  const extraIds = [
    'screenSplash', 'screenHome', 'screenSetup', 'screenProfiles', 'gameView', 'screenHow', 'screenSettings', 'screenAbout',
    'screenPause', 'screenResults', 'resultsRanking', 'resultsWinnerNote', 'btnModeVsAi', 'btnModePassPlay',
    'setupAiOptions', 'setupPassOptions', 'setupPlayersPreview', 'setupSummaryNote', 'musicBtn', 'pauseBtn',
    'pauseConfirmBox', 'pauseConfirmText', 'profilesList', 'profileStatsGrid', 'profileAchievementsGrid',
    'profileAchCount', 'profileRecentMatches', 'profileActiveName', 'profileActiveSub', 'profileActiveAvatar',
    'btnDeleteProfile', 'achievementToast', 'achievementToastTitle', 'achievementToastDesc', 'achievementToastIcon'
  ];
  for (const id of extraIds) {
    const el = new Elem();
    el.attrs = {};
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.getAttribute = k => el.attrs[k] ?? null;
    els['#' + id] = el;
  }
  ctx.localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(storageMap, k) ? storageMap[k] : null),
    setItem: (k, v) => { storageMap[k] = String(v); }
  };
  const origCreate = ctx.document.createElement;
  ctx.document.createElement = tag => {
    const el = origCreate(tag);
    el.attrs = {};
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.getAttribute = k => el.attrs[k] ?? null;
    return el;
  };
  const origQuery = ctx.document.querySelector;
  ctx.document.querySelector = s => els[s] || origQuery(s);
  vm.runInNewContext(js, ctx);
  return { els, ctx, api: ctx.window.RIAKLudoRules, storageMap };
}

const wait = () => Promise.resolve().then(() => Promise.resolve());

(async () => {
  const storageMap = {};
  const { api } = createProfileHarness(storageMap);

  // 1. Default profile & CRUD validation
  {
    const st0 = api.getProfilesState();
    assert.strictEqual(st0.schemaVersion, 1);
    assert.strictEqual(st0.profiles.length, 1);
    assert.strictEqual(api.deleteProfile(st0.profiles[0].id), false, 'cannot delete last remaining profile');

    const bad = api.createProfile('   ', 'crown-king');
    assert.strictEqual(bad.ok, false, 'empty profile name rejected');

    const p1Res = api.createProfile('  الأمير ريان  ', 'emerald-lion');
    assert.strictEqual(p1Res.ok, true);
    assert.strictEqual(p1Res.profile.name, 'الأمير ريان');
    assert.strictEqual(p1Res.profile.avatarId, 'emerald-lion');

    const p2Res = api.createProfile('سلطان القصر', 'ruby-falcon');
    assert.strictEqual(p2Res.ok, true);
    assert.strictEqual(api.getProfilesState().profiles.length, 3);

    const upd = api.updateProfile(p2Res.profile.id, 'قائد الياقوت', 'sapphire-knight');
    assert.strictEqual(upd.ok, true);
    assert.strictEqual(upd.profile.name, 'قائد الياقوت');
    assert.strictEqual(upd.profile.avatarId, 'sapphire-knight');
  }

  // 2. Seat assignments, guest fallback, & bot exclusion
  {
    const profiles = api.getProfilesState().profiles;
    const p1 = profiles[1];
    const p2 = profiles[2];

    assert.strictEqual(api.setSeatProfileAssignment(0, p1.id), true);
    assert.strictEqual(api.setSeatProfileAssignment(2, p2.id), true);
    assert.strictEqual(api.setSeatProfileAssignment(1, p1.id), true);
    assert.strictEqual(api.getProfilesState().seatAssignments[0], '__guest__', 'same profile cannot occupy two seats');
    assert.strictEqual(api.setSeatProfileAssignment(0, p1.id), true);
    assert.strictEqual(api.setSeatProfileAssignment(2, p2.id), true);

    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const matchState = api.getState();
    assert.strictEqual(matchState.players[0].profileId, p1.id);
    assert.strictEqual(matchState.players[0].name, p1.name);
    assert.strictEqual(matchState.players[1].isBot, true);
    assert.strictEqual(matchState.players[1].profileId, null, 'bots must never bind to human profiles');
    assert.strictEqual(matchState.players[2].isBot, true);
    assert.strictEqual(matchState.players[2].profileId, null);

    // Guest fallback without forcing profile creation
    assert.strictEqual(api.setSeatProfileAssignment(0, '__guest__'), true);
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    assert.strictEqual(api.getState().players[0].profileId, null, 'guest seat must not link to any profile');
    assert.strictEqual(api.finalizeMatchStats(), false, 'incomplete match must never record stats');
  }

  // 3. Aborted match must not count; completed pass-play match records stats once for each human profile
  {
    const profiles = api.getProfilesState().profiles;
    const p1 = profiles[1];
    const p2 = profiles[2];
    api.setSeatProfileAssignment(0, p1.id);
    api.setSeatProfileAssignment(2, p2.id);

    api.fresh({ mode: 'pass-play', passCount: 2 });
    const mid = api.getState();
    mid.players[0].pieces = [111, 111, 10, -1];
    assert.strictEqual(api.finalizeMatchStats(), false, 'partial match cannot record stats');
    // Restart/abort match mid-game
    api.fresh({ mode: 'pass-play', passCount: 2 });
    assert.strictEqual(api.getProfilesState().profiles.find(x => x.id === p1.id).stats.completedMatches, 0);

    // Play capture and full finish in pass-play
    const st = api.getState();
    st.players[0].pieces = [111, 111, 111, 108];
    st.players[2].pieces = [111, 111, 111, 2];
    // Simulate a legal capture before finishing
    st.players[2].pieces[3] = 55;
    st.players[0].pieces[3] = 2;
    api.setTurnForTest(0);
    api.resolveRoll(1, { interactive: true });
    await wait();
    assert.strictEqual(api.getState().players[0].matchCaptures, 1, 'capture increments matchCaptures');

    // Now finish seat 0 first, then seat 2 second
    const stEnd = api.getState();
    stEnd.players[0].pieces = [111, 111, 111, 108];
    api.setTurnForTest(0);
    api.resolveRoll(3, { interactive: true });
    await wait();

    const stEnd2 = api.getState();
    stEnd2.players[2].pieces = [111, 111, 111, 108];
    api.setTurnForTest(2);
    api.resolveRoll(3, { interactive: true });
    await wait();

    // Duplicate finalization check
    assert.strictEqual(api.getState().matchResultRecorded, true);
    assert.strictEqual(api.finalizeMatchStats(), false, 'duplicate finalization for same matchId must be blocked');

    const afterStore = api.getProfilesState();
    const p1After = afterStore.profiles.find(x => x.id === p1.id);
    const p2After = afterStore.profiles.find(x => x.id === p2.id);

    assert.strictEqual(p1After.stats.completedMatches, 1);
    assert.strictEqual(p1After.stats.wins, 1);
    assert.strictEqual(p1After.stats.firstPlace, 1);
    assert.strictEqual(p1After.stats.passPlayWins, 1);
    assert.strictEqual(p1After.stats.piecesFinished, 4);
    assert.strictEqual(p1After.stats.captures, 1);
    assert.strictEqual(p1After.stats.bestRank, 1);
    assert.strictEqual(api.getWinRate(p1After), 100);
    assert.ok(p1After.achievements.first_win, 'first_win unlocked');
    assert.ok(p1After.achievements.first_capture, 'first_capture unlocked');
    assert.ok(p1After.achievements.all_pieces_home, 'all_pieces_home unlocked');
    assert.ok(p1After.achievements.win_pass_play, 'win_pass_play unlocked');
    assert.ok(!p1After.achievements.win_vs_ai, 'win_vs_ai must remain locked');

    assert.strictEqual(p2After.stats.completedMatches, 1);
    assert.strictEqual(p2After.stats.wins, 0);
    assert.strictEqual(p2After.stats.secondPlace, 1);
    assert.strictEqual(p2After.stats.bestRank, 2);
    assert.strictEqual(api.getWinRate(p2After), 0);
  }

  // 4. Vs-AI stats + persistence across full VM reload + profile deletion cleanup
  {
    const profiles = api.getProfilesState().profiles;
    const p1 = profiles[1];
    api.setSeatProfileAssignment(0, p1.id);
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'medium' });
    const st = api.getState();
    // Human beats all 3 bots
    st.players[0].pieces = [111, 111, 111, 110];
    st.players[1].pieces = [111, 111, 111, 110];
    st.players[2].pieces = [111, 111, 111, 110];
    st.players[3].pieces = [111, 111, 111, 110];
    for (let seat = 0; seat < 4; seat++) {
      api.setTurnForTest(seat);
      api.resolveRoll(1, { interactive: seat === 0 });
      await wait();
    }

    // Reload completely from persisted storageMap
    const reloaded = createProfileHarness(storageMap);
    const p1Reloaded = reloaded.api.getProfilesState().profiles.find(x => x.id === p1.id);
    assert.strictEqual(p1Reloaded.stats.completedMatches, 2);
    assert.strictEqual(p1Reloaded.stats.wins, 2);
    assert.strictEqual(p1Reloaded.stats.vsAiWins, 1);
    assert.ok(p1Reloaded.achievements.win_vs_ai, 'win_vs_ai persists across reload');
    // Calling finalizeMatchStats again after reload on the finished saved match must NOT double count
    assert.strictEqual(reloaded.api.finalizeMatchStats(), false, 'saved completed match must not recount after reload');
    assert.strictEqual(reloaded.api.getProfilesState().profiles.find(x => x.id === p1.id).stats.completedMatches, 2);

    // Delete p2 cleanly
    const p2 = reloaded.api.getProfilesState().profiles[2];
    assert.strictEqual(reloaded.api.deleteProfile(p2.id), true);
    assert.strictEqual(reloaded.api.getProfilesState().profiles.length, 2);
  }

  console.log('PASS: offline profiles, stats accuracy, duplicate/abort guards, achievements & persistence verified');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
