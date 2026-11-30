const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const { Elem, makeHarness } = require('./mock-dom.cjs');

const js = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

function createAuditHarness(opts = {}) {
  const { els, ctx } = makeHarness();
  const extraIds = [
    'screenSplash', 'screenHome', 'screenSetup', 'screenProfiles', 'gameView', 'screenHow', 'screenSettings', 'screenAbout',
    'screenPause', 'screenResults', 'resultsRanking', 'resultsWinnerNote', 'btnModeVsAi', 'btnModePassPlay',
    'setupAiOptions', 'setupPassOptions', 'setupPlayersPreview', 'setupSummaryNote', 'musicBtn', 'pauseBtn',
    'pauseConfirmBox', 'pauseConfirmText', 'diceFlightOverlay'
  ];
  for (const id of extraIds) {
    const el = new Elem();
    el.attrs = {};
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.getAttribute = k => el.attrs[k] ?? null;
    els['#' + id] = el;
  }
  const origQuery = ctx.document.querySelector;
  ctx.document.querySelector = s => els[s] || origQuery(s);
  const storage = { ...(opts.storage || {}) };
  ctx.localStorage = {
    getItem: k => (Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null),
    setItem: (k, v) => { storage[k] = String(v); }
  };

  let deferredTimers = [];
  ctx.clearTimeout = id => {
    if (Number.isInteger(id) && id > 0) deferredTimers[id - 1] = null;
  };
  if (opts.manualTimers) {
    ctx.setTimeout = fn => {
      deferredTimers.push(fn);
      return deferredTimers.length;
    };
  }

  vm.runInNewContext(js, ctx);
  return {
    els,
    ctx,
    api: ctx.window.RIAKLudoRules,
    flushTimers: () => {
      let guard = 0;
      while (deferredTimers.length && guard++ < 50) {
        const batch = deferredTimers.splice(0);
        batch.forEach(fn => { if (typeof fn === 'function') fn(); });
      }
    },
    flushOneTimerBatch: () => {
      const batch = deferredTimers.splice(0);
      batch.forEach(fn => { if (typeof fn === 'function') fn(); });
    }
  };
}

const wait = () => Promise.resolve().then(() => Promise.resolve());

(async () => {
  // 1. All 4 directions & all 4 victory lanes exact progression and overshoot rejection
  {
    const { api } = createAuditHarness();
    const map = api.getBoardMap();
    for (let pi = 0; pi < 4; pi++) {
      assert.strictEqual(api.absIndex(pi, 0), map.starts[pi], `seat ${pi} start index`);
      assert.strictEqual(api.absIndex(pi, 103), (map.starts[pi] + 103) % 104, `seat ${pi} haven gate index`);
      api.fresh({ mode: 'pass-play', passCount: 4 });
      const st = api.getState();
      st.players[pi].pieces = [104, 105, 109, -1];
      api.setTurnForTest(pi);
      assert.strictEqual(api.validateMoveRequest(pi, 0, 5).ok, true, `seat ${pi}: 104+5=109 legal`);
      assert.strictEqual(api.validateMoveRequest(pi, 2, 2).ok, true, `seat ${pi}: 109+2=111 exact finish legal`);
      assert.strictEqual(api.validateMoveRequest(pi, 2, 3).reason, 'overshoot', `seat ${pi}: 109+3 overshoot rejected`);
      assert.strictEqual(api.validateMoveRequest(pi, 3, 4).reason, 'release_requires_six', `seat ${pi}: base piece on 4 rejected`);
      assert.strictEqual(api.validateMoveRequest(pi, 3, 6).ok, true, `seat ${pi}: base piece on 6 legal`);
    }
    console.log('PASS: all 4 directions, victory lanes, exact finish, and base release rules verified');
  }

  // 2. Negative tests: direct illegal engine calls MUST be rejected without mutating state
  {
    const { api } = createAuditHarness();
    api.fresh({ mode: 'pass-play', passCount: 2 }); // Active seats: 0 and 2; inactive: 1 and 3
    let st = api.getState();
    st.players[0].pieces = [10, 109, 111, -1];
    st.players[2].pieces = [20, -1, -1, -1];
    api.setTurnForTest(0);

    // Wrong turn: seat 2 tries to move during seat 0's turn
    const wrongTurn = api.attemptPieceMove(2, 0, 3);
    assert.strictEqual(wrongTurn.ok, false);
    assert.strictEqual(wrongTurn.reason, 'wrong_turn');
    assert.strictEqual(api.getState().turn, 0, 'wrong-turn attempt must NOT steal turn');
    assert.strictEqual(api.getState().players[2].pieces[0], 20, 'wrong-turn attempt must NOT move piece');

    // Inactive seat: seat 1 tries to move
    const inactive = api.attemptPieceMove(1, 0, 6);
    assert.strictEqual(inactive.ok, false);
    assert.strictEqual(api.getState().players[1].pieces[0], -1);

    // Finished piece (111) cannot move
    const finPiece = api.attemptPieceMove(0, 2, 1);
    assert.strictEqual(finPiece.ok, false);
    assert.strictEqual(finPiece.reason, 'piece_already_finished');

    // Overshoot (109 + 5) rejected
    const overshoot = api.attemptPieceMove(0, 1, 5);
    assert.strictEqual(overshoot.ok, false);
    assert.strictEqual(overshoot.reason, 'overshoot');
    assert.strictEqual(api.getState().players[0].pieces[1], 109);

    // Base piece (-1) with roll < 6 rejected
    const badRelease = api.attemptPieceMove(0, 3, 5);
    assert.strictEqual(badRelease.ok, false);
    assert.strictEqual(badRelease.reason, 'release_requires_six');
    assert.strictEqual(api.getState().players[0].pieces[3], -1);

    // Tampered destination/release flags in perform() MUST be rejected
    assert.strictEqual(api.perform({ piece: 3, release: false, to: 0 }, 6, false, false), false, 'tampered release=false from base rejected');
    assert.strictEqual(api.perform({ piece: 0, release: true, to: 106 }, 6, false, false), false, 'tampered release=true from track rejected');
    assert.strictEqual(api.perform({ piece: 0, release: false, to: 99 }, 3, false, false), false, 'tampered destination rejected');
    assert.strictEqual(api.getState().players[0].pieces[0], 10, 'tampered perform calls leave board intact');

    // Roll mismatch during pendingMove: rolled 3 with two legal track moves, direct attemptPieceMove with roll 6 rejected
    st.players[0].pieces = [10, 20, 111, -1];
    api.resolveRoll(3, { interactive: true });
    assert(api.getState().pendingMove !== null);
    const mismatch = api.attemptPieceMove(0, 3, 6);
    assert.strictEqual(mismatch.ok, false);
    assert.strictEqual(mismatch.reason, 'roll_mismatch');
    assert.strictEqual(api.getState().players[0].pieces[3], -1);

    // Re-entrant resolveRoll during pendingMove must be rejected
    assert.strictEqual(api.resolveRoll(4, { interactive: true }), false, 'resolveRoll blocked while pendingMove active');

    // Invalid roll throws RangeError
    for (const bad of [0, -1, 7, 2.5, '6', null]) {
      assert.throws(() => api.resolveRoll(bad), /بين 1 و6/);
    }
    console.log('PASS: negative tests reject wrong-turn, inactive, finished, overshoot, bad-release, roll-mismatch, and tampered moves');
  }

  // 3. Rule Conflict Tests (Hunter's Law + Freeze + Royal Protection + Forbidden Six + Victory)
  {
    const { api } = createAuditHarness();

    // Conflict A: Frozen player with 2 lane pieces [108, 109] rolls 6 -> unfreezes cleanly without deadlock
    api.fresh({ mode: 'pass-play', passCount: 2 });
    let st = api.getState();
    st.players[0].pieces = [108, 109, 111, 111];
    st.players[0].frozen = true;
    api.setAutoReleasedForTest(0, true);
    api.setTurnForTest(0);
    api.resolveRoll(6, { interactive: true });
    await wait();
    assert.strictEqual(api.getState().players[0].frozen, false, 'rolling 6 unfreezes even when blocked in victory lane');
    assert.strictEqual(api.getState().turn, 2, 'turn advances cleanly when no legal move exists');

    // Conflict B: Frozen player has capture opportunity on one piece AND non-capturing move on another -> unfreezes to choose,
    // skips capture -> re-freezes (OR consumes Royal Protection if held!)
    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [2, 10, -1, -1];
    st.players[0].frozen = true;
    st.players[2].pieces = [55, -1, -1, -1]; // absIndex(2, 55) = (52+55)%104 = 3 == absIndex(0, 3)
    st.royalCell[0] = 10;
    st.royalPiece[0] = 1;
    api.setTurnForTest(0);
    api.resolveRoll(1, { interactive: true });
    assert(api.getState().pendingMove !== null);
    assert.strictEqual(api.selectPieceMove(1), true);
    await wait();
    assert.strictEqual(api.getState().players[0].frozen, false, 'royal protection consumed instead of re-freezing');
    assert.strictEqual(api.getState().royalCell[0], null, 'royal protection cleared on penalty');

    // Conflict C: Forbidden Six with royal-protected field piece as most advanced piece -> clears royalCell/royalPiece properly
    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [99, 102, 20, -1];
    st.royalCell[0] = 102;
    st.royalPiece[0] = 1;
    api.setAutoReleasedForTest(0, true);
    api.setTurnForTest(0);
    const viol = api.attemptPieceMove(0, 0, 6);
    assert.strictEqual(viol.violated, true);
    assert.strictEqual(viol.penalizedPiece, 1);
    assert.strictEqual(api.getState().players[0].pieces[1], -1);
    assert.strictEqual(api.getState().royalPiece[0], null, 'royalPiece clears when protected piece returned to base');

    // Conflict D: Hunter's Law never treats Forbidden Six haven entry as a capture opportunity
    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [99, 10, -1, -1];
    api.setAutoReleasedForTest(0, true);
    assert.strictEqual(api.hasCaptureOpportunity(0, 6), false);
    console.log('PASS: rule conflicts (freeze/capture/royal/forbidden-six) resolve cleanly without inconsistency');
  }

  // 4. Rapid-click concurrency & Mid-animation state-mutation guard (Async manual timers)
  {
    const { els, api, flushTimers, flushOneTimerBatch } = createAuditHarness({ manualTimers: true });
    api.fresh({ mode: 'pass-play', passCount: 2 });
    let st = api.getState();
    st.players[0].pieces = [10, 25, -1, -1];
    api.setAutoReleasedForTest(0, true);
    api.setTurnForTest(0);

    // Start dice roll flow (async with manual timers)
    const rollPromise = api.executeRollFlow(false, 3);
    assert.strictEqual(api.getState().diceRolling, true, 'diceRolling active during flight');
    // Rapid duplicate roll clicks during dice roll MUST be rejected
    assert.strictEqual(await api.executeRollFlow(false, 6), null, 'concurrent roll rejected during diceRolling');
    assert.strictEqual(api.resolveRoll(4), false, 'direct resolveRoll rejected during diceRolling');
    els['#die'].handlers.click(); // rapid click on #die
    assert.strictEqual(api.getState().currentRoll, 3, 'rapid #die click cannot alter currentRoll');

    flushTimers();
    const settled = await rollPromise;
    assert.strictEqual(settled, 3);
    assert(api.getState().pendingMove !== null);

    // Select piece 0 -> starts piece animation (rolling === true)
    assert.strictEqual(api.selectPieceMove(0), true);
    assert.strictEqual(api.getState().rolling, true);
    // Rapid second select or attempt during animation MUST be rejected
    assert.strictEqual(api.selectPieceMove(1), false, 'concurrent selectPieceMove rejected during animation');
    assert.strictEqual(api.attemptPieceMove(0, 1, 3).ok, false, 'concurrent attemptPieceMove rejected during animation');
    assert.strictEqual(await api.executeRollFlow(false, 5), null, 'concurrent roll rejected during animation');

    // Finish piece animation normally
    flushTimers();
    await wait();
    assert.strictEqual(api.getState().players[0].pieces[0], 13, 'piece 0 committed to 13');
    assert.strictEqual(api.getState().turn, 2, 'turn advanced to seat 2');

    // Negative race test: mutate piece position MID-ANIMATION -> post-animation re-validation MUST abort commit!
    st = api.getState();
    st.players[2].pieces = [15, -1, -1, -1];
    api.resolveRoll(4, { interactive: true }); // single piece -> starts animation (from 15 -> 19)
    assert.strictEqual(api.getState().rolling, true);
    // Simulate unexpected external state mutation while piece is mid-flight
    st.players[2].pieces[0] = 40;
    flushOneTimerBatch();
    flushTimers();
    await wait();
    assert.strictEqual(api.getState().players[2].pieces[0], 40, 'stale mid-flight animation MUST NOT overwrite mutated piece position');
    assert.strictEqual(api.getState().rolling, false, 'rolling lock resets cleanly after aborted commit');
    console.log('PASS: rapid-click concurrency locks and post-animation re-validation guards verified');
  }

  // 5. Corrupted localStorage state sanitization on load()
  {
    const corrupt = JSON.stringify({
      trackLen: 104,
      players: [
        { name: 'A', color: 'invalidColor', pieces: [-99, 111, 250, 10], frozen: false, active: true, isBot: false },
        { name: 'B', color: 'green', pieces: [111, 111, 111, 111], frozen: false, active: true, isBot: true },
        { name: 'C', color: 'yellow', pieces: [5, -1, -1, -1], frozen: false, active: true, isBot: true },
        { name: 'D', color: 'blue', pieces: [-1, -1, -1, -1], frozen: false, active: true, isBot: true }
      ],
      turn: 1, // turn points to already-finished player 1!
      finished: [99, 0, 1], // 99 invalid, 0 hasn't finished!
      royalCell: [999, 5, -2, 10],
      royalPiece: [3, 9, 0, 0]
    });
    const { api } = createAuditHarness({ storage: { 'riak-ludo-v2': corrupt } });
    const st = api.getState();
    assert.strictEqual(st.players[0].pieces[0], -1, 'out-of-range -99 sanitized to -1');
    assert.strictEqual(st.players[0].pieces[2], -1, 'out-of-range 250 sanitized to -1');
    assert.deepStrictEqual(Array.from(st.finished), [1], 'only genuinely finished seat 1 kept');
    assert.notStrictEqual(st.turn, 1, 'turn cannot remain on finished seat 1');
    assert.strictEqual(st.royalCell[0], null, 'out-of-range royalCell 999 cleared');
    assert.strictEqual(st.royalCell[2], null, 'negative royalCell -2 cleared');
    console.log('PASS: corrupted localStorage save sanitization verified');
  }

  console.log('PASS: strict rules audit test suite complete');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
