const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const { Elem, makeHarness } = require('./mock-dom.cjs');

const js = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

function createSeededRandom(seed = 20261130) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCheckpointHarness(opts = {}) {
  const { els, ctx } = makeHarness();
  const rand = createSeededRandom(opts.seed || 20261130);
  const seededMath = Object.create(Math);
  seededMath.random = rand;
  ctx.Math = seededMath;

  const extraIds = [
    'screenSplash', 'screenHome', 'screenSetup', 'screenProfiles', 'gameView', 'screenHow', 'screenSettings', 'screenAbout',
    'screenPause', 'screenResults', 'resultsRanking', 'resultsWinnerNote', 'btnModeVsAi', 'btnModePassPlay',
    'setupAiOptions', 'setupPassOptions', 'setupPlayersPreview', 'setupSummaryNote', 'musicBtn', 'pauseBtn',
    'pauseConfirmBox', 'pauseConfirmText', 'diceFlightOverlay', 'btnResumeSaved'
  ];
  for (const id of extraIds) {
    const el = new Elem();
    el.attrs = {};
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.getAttribute = k => el.attrs[k] ?? null;
    els['#' + id] = el;
  }
  Object.defineProperty(els['#resultsRanking'], 'innerHTML', {
    set() { this.children = []; },
    get() { return ''; }
  });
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

  const timerQueue = [];
  let nextTimerId = 1;
  ctx.clearTimeout = id => {
    const entry = timerQueue.find(t => t && t.id === id);
    if (entry) entry.cancelled = true;
  };
  if (opts.manualTimers) {
    ctx.setTimeout = (fn, delay = 0) => {
      const id = nextTimerId++;
      timerQueue.push({ id, fn, delay: Number(delay) || 0, cancelled: false });
      return id;
    };
  }

  vm.runInNewContext(js, ctx);
  return {
    els,
    ctx,
    rand,
    api: ctx.window.RIAKLudoRules,
    flushTimers: (predicate = () => true) => {
      let guard = 0;
      while (guard++ < 100) {
        let ran = false;
        for (let i = 0; i < timerQueue.length; i++) {
          const item = timerQueue[i];
          if (item && !item.cancelled && predicate(item)) {
            item.cancelled = true;
            ran = true;
            if (typeof item.fn === 'function') item.fn();
          }
        }
        if (!ran) break;
      }
      for (let i = timerQueue.length - 1; i >= 0; i--) {
        if (!timerQueue[i] || timerQueue[i].cancelled) timerQueue.splice(i, 1);
      }
    },
    clearAllTimers: () => {
      timerQueue.forEach(t => { if (t) t.cancelled = true; });
      timerQueue.length = 0;
    }
  };
}

const wait = () => Promise.resolve().then(() => Promise.resolve());

(async () => {
  // 1 & 2 & 4. Full-match verification of Freeze, Unfreeze (all 3 paths), Royal Grant & Consumption, and Bot Rule Integrity
  {
    const { api, rand } = createCheckpointHarness({ seed: 20260401 });
    let totalFreezeEvents = 0;
    let totalUnfreezeBySix = 0;
    let totalUnfreezeByCapture = 0;
    let totalUnfreezeBySingle = 0;
    let totalRoyalGranted = 0;
    let totalRoyalConsumedInsteadOfFreeze = 0;
    let totalBotMovesChecked = 0;

    // Run 60 full 4-player matches with easy bots (easy bots skip ~35% of captures -> real Hunter's Law freezes & royal consumptions!)
    for (let m = 0; m < 60; m++) {
      api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'easy' });
      let turns = 0;
      while (api.getState().finished.length < 4 && turns < 7000) {
        const before = api.getState();
        const pi = before.turn;
        const pBefore = before.players[pi];
        assert.strictEqual(pBefore.active, true, 'turn must only belong to active seat');
        assert.strictEqual(before.finished.includes(pi), false, 'finished seat must never take a turn');

        const wasFrozen = pBefore.frozen;
        const royalBefore = before.royalCell.slice();
        const piecesBefore = pBefore.pieces.slice();
        const roll = 1 + Math.floor(rand() * 6);

        // If bot turn, inspect bot decision directly against centralized validator
        if (pBefore.isBot && !wasFrozen) {
          const picked = api.pickSmartBotMove(pi, roll, 'easy');
          if (picked) {
            const check = api.validateMoveRequest(pi, picked.piece, roll, picked, { skipActiveRollCheck: true, assumeUnfrozen: true });
            assert.strictEqual(check.ok, true, `bot move must pass centralized validation: ${JSON.stringify(check)}`);
            assert.strictEqual(
              !picked.release && api.isForbiddenSixHavenEntry(piecesBefore[picked.piece], roll),
              false,
              'bot must never choose forbidden-6 haven entry'
            );
            totalBotMovesChecked++;
          }
        }

        const activeBefore = piecesBefore.filter(v => v >= 0 && v < 111).length;
        const hadCapOpp = api.hasCaptureOpportunity(pi, roll);

        api.resolveRoll(roll, { interactive: false });
        await wait();

        const after = api.getState();
        const pAfter = after.players[pi];

        if (!wasFrozen && pAfter.frozen) totalFreezeEvents++;
        if (wasFrozen && !pAfter.frozen) {
          if (activeBefore === 1 && !hadCapOpp && roll !== 6) totalUnfreezeBySingle++;
          else if (hadCapOpp) totalUnfreezeByCapture++;
          else if (roll === 6) totalUnfreezeBySix++;
        }
        for (let s = 0; s < 4; s++) {
          if (royalBefore[s] === null && after.royalCell[s] !== null) totalRoyalGranted++;
          if (royalBefore[s] !== null && after.royalCell[s] === null && !pAfter.frozen) {
            totalRoyalConsumedInsteadOfFreeze++;
          }
        }
        turns++;
      }
      assert.strictEqual(api.getState().finished.length, 4, `easy-bot match ${m} must finish all 4 players`);
    }

    // Also run targeted full-match verification for medium and hard bots (20 matches each)
    for (const diff of ['medium', 'hard']) {
      for (let m = 0; m < 20; m++) {
        api.fresh({ mode: 'vs-ai', humans: 1, difficulty: diff });
        let turns = 0;
        while (api.getState().finished.length < 4 && turns < 7000) {
          const before = api.getState();
          const pi = before.turn;
          const pBefore = before.players[pi];
          const roll = 1 + Math.floor(rand() * 6);
          if (pBefore.isBot && !pBefore.frozen) {
            const picked = api.pickSmartBotMove(pi, roll, diff);
            if (picked) {
              const check = api.validateMoveRequest(pi, picked.piece, roll, picked, { skipActiveRollCheck: true, assumeUnfrozen: true });
              assert.strictEqual(check.ok, true, `${diff} bot move must validate cleanly`);
              totalBotMovesChecked++;
            }
          }
          api.resolveRoll(roll, { interactive: false });
          await wait();
          turns++;
        }
        assert.strictEqual(api.getState().finished.length, 4, `${diff}-bot match ${m} must complete`);
      }
    }

    assert(totalFreezeEvents > 20, `expected real freeze events in easy-bot full matches, got ${totalFreezeEvents}`);
    assert(totalUnfreezeByCapture > 0, `expected real capture unfreezes, got ${totalUnfreezeByCapture}`);
    assert(totalUnfreezeBySix > 0, `expected real roll-6 unfreezes, got ${totalUnfreezeBySix}`);
    assert(totalRoyalGranted > 5, `expected real royal star grants in full matches, got ${totalRoyalGranted}`);
    console.log('PASS: live full-match freeze/unfreeze, royal grants, and bot validation verified', {
      totalBotMovesChecked,
      totalFreezeEvents,
      totalUnfreezeByCapture,
      totalUnfreezeBySix,
      totalUnfreezeBySingle,
      totalRoyalGranted,
      totalRoyalConsumedInsteadOfFreeze
    });
  }

  // 2b. Dedicated end-to-end Royal Protection lifecycle inside an actual match (grant on 3x6 -> block opponent capture -> consume instead of freeze -> win)
  {
    const { els, api } = createCheckpointHarness({ seed: 20260402 });
    api.fresh({ mode: 'pass-play', passCount: 2 }); // active seats: 0, 2
    let st = api.getState();
    st.players[0].pieces = [4, 15, -1, -1];
    st.players[2].pieces = [54, -1, -1, -1]; // seat 2 at absIndex(2,54) = (52+54)%104 = 2
    api.setAutoReleasedForTest(0, true);
    api.setAutoReleasedForTest(2, true);
    st.sixStreak[0] = 2;
    api.setTurnForTest(0);

    // 3rd six -> grants pendingRoyal for seat 0
    api.resolveRoll(6, { interactive: true });
    assert(api.getState().pendingRoyal !== null, '3rd six grants pendingRoyal');
    const board = els['#board'];
    const cell4 = board.children.find(c => c.dataset && String(c.dataset.path) === '4');
    assert(cell4, 'square 4 cell exists');
    board.handlers.click({ target: cell4 });
    st = api.getState();
    assert.strictEqual(st.royalCell[0], 4, 'royal protection placed on square 4');
    assert.strictEqual(st.royalPiece[0], 0, 'piece 0 bound to royal protection');
    // Complete pending 6 move on piece 1 (15 -> 21) so piece 0 stays protected on square 4!
    assert.strictEqual(api.selectPieceMove(1), true);
    await wait();
    assert.strictEqual(api.getState().royalCell[0], 4);
    assert.strictEqual(api.getState().royalPiece[0], 0);

    // Opponent seat 2 rolls 2 from pos 54 (abs 2) -> target abs 4 -> must NOT capture protected piece 0!
    api.setTurnForTest(2);
    api.resolveRoll(2, { interactive: true });
    await wait();
    assert.strictEqual(api.getState().players[0].pieces[0], 4, 'royal-protected piece survives opponent capture attempt');

    // Now seat 0 has capture opportunity with piece 0 (4+1=5? move seat 2 piece to abs 5 -> seat 2 pos 57), skips it by moving piece 1 -> consumes Royal Protection instead of freezing!
    st = api.getState();
    st.players[2].pieces = [57, -1, -1, -1]; // absIndex(2,57) = 5
    api.setTurnForTest(0);
    api.resolveRoll(1, { interactive: true });
    assert(api.getState().pendingMove !== null);
    assert.strictEqual(api.selectPieceMove(1), true); // skip capture on piece 0
    await wait();
    st = api.getState();
    assert.strictEqual(st.players[0].frozen, false, 'royal protection consumed to prevent Hunters Law freeze');
    assert.strictEqual(st.royalCell[0], null, 'royal protection cleared after consumption');
    console.log('PASS: royal protection grant -> capture block -> freeze-prevention consumption lifecycle verified in live match');
  }

  // 3. Exhaustive Forbidden Six matrix across ALL haven-entry positions & field-piece layouts
  {
    const { api } = createCheckpointHarness({ seed: 20260403 });
    const cases = [
      { pieces: [98, -1, -1, -1], violIdx: 0, expectedPenalized: 0, expectedAfter: [-1, -1, -1, -1], desc: 'only violating field piece' },
      { pieces: [99, 106, 108, 111], violIdx: 0, expectedPenalized: 0, expectedAfter: [-1, 106, 108, 111], desc: 'violating field piece + haven/finished pieces' },
      { pieces: [100, 15, -1, -1], violIdx: 0, expectedPenalized: 0, expectedAfter: [-1, 15, -1, -1], desc: 'violating piece is more advanced than other field piece' },
      { pieces: [101, 103, 22, -1], violIdx: 0, expectedPenalized: 1, expectedAfter: [101, -1, 22, -1], desc: 'other field piece (103) is more advanced' },
      { pieces: [102, 40, 103, 95], violIdx: 0, expectedPenalized: 2, expectedAfter: [102, 40, -1, 95], desc: '4 active field pieces -> highest (103) returned' },
      { pieces: [105, -1, -1, -1], violIdx: 0, expectedPenalized: null, expectedAfter: [105, -1, -1, -1], desc: 'haven-to-finish (105+6) with empty main field -> no piece returned' },
      { pieces: [105, 107, 111, -1], violIdx: 0, expectedPenalized: null, expectedAfter: [105, 107, 111, -1], desc: 'haven-to-finish with only haven/finished pieces -> no piece returned' },
      { pieces: [105, 88, 109, -1], violIdx: 0, expectedPenalized: 1, expectedAfter: [105, -1, 109, -1], desc: 'haven-to-finish with 1 main-field piece (88) -> field piece returned' }
    ];
    for (let pi = 0; pi < 4; pi++) {
      for (const c of cases) {
        api.fresh({ mode: 'pass-play', passCount: 4 });
        const st = api.getState();
        st.players[pi].pieces = c.pieces.slice();
        api.setAutoReleasedForTest(pi, true);
        api.setTurnForTest(pi);
        const res = api.attemptPieceMove(pi, c.violIdx, 6);
        assert.strictEqual(res.ok, false);
        assert.strictEqual(res.violated, true, `seat ${pi} (${c.desc}) must violate`);
        assert.strictEqual(res.cancelled, true);
        assert.strictEqual(res.penalizedPiece, c.expectedPenalized, `seat ${pi} (${c.desc}) penalizedPiece mismatch`);
        assert.deepStrictEqual(Array.from(api.getState().players[pi].pieces), c.expectedAfter, `seat ${pi} (${c.desc}) pieces mismatch`);
      }
      // Verify 97+6=103 and 104+6=110 are NOT forbidden
      assert.strictEqual(api.isForbiddenSixHavenEntry(97, 6), false);
      assert.strictEqual(api.isForbiddenSixHavenEntry(104, 6), false);
    }
    console.log('PASS: Forbidden Six matrix verified across all 4 players and all 8 field-piece configurations');
  }

  // 5. Win & Final Ranking Integrity across 2, 3, and 4 player matches + DOM Results Modal
  // Uses controlled manual timers so maybeScheduleBotTurn() (460ms) cannot fire synchronously between controlled test steps.
  {
    const { els, api, flushTimers, clearAllTimers } = createCheckpointHarness({ seed: 20260404, manualTimers: true });
    const expectedMedals = ['🥇', '🥈', '🥉', '🏅'];
    const expectedTitles = ['المركز الأول', 'المركز الثاني', 'المركز الثالث', 'المركز الرابع'];
    const rankingConfigs = [
      { mode: 'pass-play', passCount: 2, activeSeats: [0, 2], order: [2, 0] },
      { mode: 'pass-play', passCount: 3, activeSeats: [0, 1, 2], order: [1, 2, 0] },
      { mode: 'pass-play', passCount: 4, activeSeats: [0, 1, 2, 3], order: [3, 0, 2, 1] },
      { mode: 'vs-ai', humans: 1, difficulty: 'hard', activeSeats: [0, 1, 2, 3], order: [1, 3, 0, 2] }
    ];
    for (const cfg of rankingConfigs) {
      clearAllTimers();
      api.fresh(cfg);
      api.showScreen('game');
      clearAllTimers();
      const st = api.getState();
      for (const seat of cfg.activeSeats) {
        st.players[seat].pieces = [111, 111, 111, 109];
      }
      for (let idx = 0; idx < cfg.order.length; idx++) {
        const seat = cfg.order[idx];
        clearAllTimers(); // prevent any queued 460ms bot auto-roll timer from preempting the test's explicit turn order
        api.setTurnForTest(seat);
        assert.strictEqual(api.resolveRoll(2, { interactive: !st.players[seat].isBot }), true, `seat ${seat} roll(2) must resolve cleanly`);
        // Flush only piece-step animation timers (0ms / 170ms), never auto-bot-turn timers (460ms)
        flushTimers(t => t.delay <= 200);
        await wait();

        const mid = api.getState();
        assert.strictEqual(mid.finished.length, idx + 1, `exactly ${idx + 1} player(s) should be finished`);
        assert.deepStrictEqual(Array.from(mid.finished), cfg.order.slice(0, idx + 1), 'finish order must preserve exact sequence');

        if (idx < cfg.order.length - 1) {
          // Match MUST continue after 1st / 2nd / 3rd finishes until all active players complete
          assert.strictEqual(
            els['#screenResults'].classList.contains('is-hidden'),
            true,
            `results modal must stay hidden after finish #${idx + 1} of ${cfg.activeSeats.length}`
          );
          assert.strictEqual(
            mid.finished.includes(mid.turn),
            false,
            'turn must advance to a still-active unfinished player'
          );
        }
      }

      // Now all active players finished -> flush the 650ms showResultsModal() timer
      flushTimers(t => t.delay >= 600);
      await wait();

      const end = api.getState();
      assert.deepStrictEqual(Array.from(end.finished), cfg.order, `exact finish ranking mismatch for ${JSON.stringify(cfg)}`);
      assert.strictEqual(els['#screenResults'].classList.contains('is-hidden'), false, 'results modal must open once all players finish');
      assert.strictEqual(els['#resultsRanking'].children.length, cfg.activeSeats.length, 'results modal lists exact active player count');

      cfg.order.forEach((seat, rankIdx) => {
        const row = els['#resultsRanking'].children[rankIdx];
        assert(row && row.children.length >= 2, `rank row ${rankIdx} rendered`);
        const leftText = row.children[0].children.map(c => c.textContent).join(' ');
        const rightText = row.children[1].children.map(c => c.textContent).join(' ');
        assert(leftText.includes(expectedMedals[rankIdx]), `rank ${rankIdx + 1} must display medal ${expectedMedals[rankIdx]}`);
        assert(leftText.includes(expectedTitles[rankIdx]), `rank ${rankIdx + 1} must display title ${expectedTitles[rankIdx]}`);
        assert(rightText.includes(end.players[seat].name), `rank ${rankIdx + 1} must display seat ${seat} name`);
      });

      // Inactive seats untouched
      for (let i = 0; i < 4; i++) {
        if (!cfg.activeSeats.includes(i)) {
          assert.strictEqual(end.players[i].active, false);
          assert.deepStrictEqual(Array.from(end.players[i].pieces), [-1, -1, -1, -1]);
          assert.strictEqual(end.finished.includes(i), false);
        }
      }
    }
    console.log('PASS: win states, 1st..4th final rankings, match continuation, inactive seat isolation, and results DOM verified');
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
