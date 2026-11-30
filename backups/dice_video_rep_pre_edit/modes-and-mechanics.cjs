const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const { Elem, makeHarness } = require('./mock-dom.cjs');

const js = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

function createRichHarness() {
  const { els, ctx } = makeHarness();
  const extraIds = [
    'screenSplash', 'screenHome', 'screenSetup', 'screenProfiles', 'gameView', 'screenHow', 'screenSettings', 'screenAbout',
    'screenPause', 'screenResults', 'resultsRanking', 'resultsWinnerNote', 'btnModeVsAi', 'btnModePassPlay',
    'setupAiOptions', 'setupPassOptions', 'setupPlayersPreview', 'setupSummaryNote', 'musicBtn', 'pauseBtn',
    'pauseConfirmBox', 'pauseConfirmText'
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
  vm.runInNewContext(js, ctx);
  return { els, ctx, api: ctx.window.RIAKLudoRules };
}

const wait = () => Promise.resolve().then(() => Promise.resolve());

(async () => {
  // 1. Unified Dice Roll & Face Consistency + Concurrency Lock
  {
    const { els, api } = createRichHarness();
    api.fresh({ mode: 'pass-play', passCount: 2 });
    const st0 = api.getState();
    assert.strictEqual(st0.activeTotal, 2);
    assert.strictEqual(st0.turn, 0);

    for (let v = 1; v <= 6; v++) {
      api.fresh({ mode: 'pass-play', passCount: 4 });
      const st = api.getState();
      st.players[0].pieces = [2, 14, -1, -1];
      api.setAutoReleasedForTest(0, true);
      const rolled = await api.executeRollFlow(false, v);
      assert.strictEqual(rolled, v, `forced roll ${v} should settle cleanly`);
      const after = api.getState();
      assert.strictEqual(after.lastResolvedRoll, v, `lastResolvedRoll must match ${v}`);
      assert.strictEqual(els['#diceCube'].dataset.value, String(v), `diceCube dataset.value must match ${v}`);
      assert.strictEqual(els['#die'].dataset.value, String(v), `die dataset.value must match ${v}`);
      assert(after.pendingMove !== null, 'human roll with >=2 legal moves must wait in pendingMove');

      // Concurrency lock: rolling/clicking again while pendingMove active must be blocked!
      const blocked = await api.executeRollFlow(false, 6);
      assert.strictEqual(blocked, null, 'cannot roll again before choosing pending piece');

      // Wrong player or wrong piece must be rejected!
      assert.strictEqual(api.selectPieceMove(99), false, 'non-existent piece index must be rejected');
      if (v < 6) {
        assert.strictEqual(api.selectPieceMove(3), false, 'unreleased piece with roll < 6 cannot move');
        assert.strictEqual(api.selectPieceMove(2), false);
      }
      assert.strictEqual(api.selectPieceMove(0), true, 'legal chosen piece must execute');
      await wait();
      assert.strictEqual(api.getState().players[0].pieces[0], 2 + v, `piece 0 must advance exact ${v} steps`);
    }
    console.log('PASS: single dice value 1..6 locks cube/engine and blocks concurrent rolls');
  }

  // 1b. First-6 Auto-Release per Player & Single-Piece Auto-Move Rules
  {
    const { api } = createRichHarness();
    api.fresh({ mode: 'pass-play', passCount: 2 });
    let st = api.getState();
    assert.deepStrictEqual(Array.from(st.autoReleasedFirstSix), [false, false, false, false], 'fresh match resets first-6 privilege');

    // Player 0's FIRST 6 auto-releases piece 0 immediately without pendingMove and grants bonus roll on same turn
    const rFirst6 = await api.executeRollFlow(false, 6);
    assert.strictEqual(rFirst6, 6);
    await wait();
    st = api.getState();
    assert.strictEqual(st.pendingMove, null, 'first 6 must auto-release without manual click');
    assert.strictEqual(st.players[0].pieces[0], 0, 'piece 0 auto-released to start 0');
    assert.strictEqual(st.autoReleasedFirstSix[0], true, 'first-6 privilege marked used for player 0');
    assert.strictEqual(st.turn, 0, 'player 0 retains bonus roll after 6 without duplicate move');

    // Bonus roll 4 with only 1 active piece -> Single-Piece Auto-Move without pendingMove
    const rBonus4 = await api.executeRollFlow(false, 4);
    assert.strictEqual(rBonus4, 4);
    await wait();
    st = api.getState();
    assert.strictEqual(st.pendingMove, null, 'single movable piece must auto-move');
    assert.strictEqual(st.players[0].pieces[0], 4, 'piece 0 auto-advances exact 4 steps');
    assert.strictEqual(st.turn, 2, 'turn passes cleanly to seat 2 after non-6 single auto-move');

    // Seat 2 (independent player) gets own First-6 Auto-Release
    assert.strictEqual(st.autoReleasedFirstSix[2], false, 'player 2 has independent first-6 state');
    const p2First6 = await api.executeRollFlow(false, 6);
    assert.strictEqual(p2First6, 6);
    await wait();
    st = api.getState();
    assert.strictEqual(st.pendingMove, null, 'player 2 first 6 auto-releases');
    assert.strictEqual(st.players[2].pieces[0], 0);
    assert.strictEqual(st.autoReleasedFirstSix[2], true);

    // Seat 2's SECOND 6 -> now has option to move piece 0 OR release piece 1 -> must prompt pendingMove!
    const p2Second6 = await api.executeRollFlow(false, 6);
    assert.strictEqual(p2Second6, 6);
    st = api.getState();
    assert(st.pendingMove !== null && st.pendingMove.options.length === 4, 'second 6 must let player choose piece to move or release');
    assert.strictEqual(api.selectPieceMove(1), true);
    await wait();
    assert.strictEqual(api.getState().players[2].pieces[1], 0);

    // Seat 2 bonus roll 2 with 2 active pieces [0, 0] -> must wait in pendingMove (no blind auto-move!)
    const p2Bonus2 = await api.executeRollFlow(false, 2);
    assert.strictEqual(p2Bonus2, 2);
    st = api.getState();
    assert(st.pendingMove !== null && st.pendingMove.options.length === 2, 'multiple movable pieces must require manual choice');

    // Rolling 6 when NO piece is in base does NOT consume first-6 privilege
    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [4, 10, 18, 25];
    const rNoBase6 = await api.executeRollFlow(false, 6);
    assert.strictEqual(rNoBase6, 6);
    st = api.getState();
    assert.strictEqual(st.autoReleasedFirstSix[0], false, '6 without base piece must not consume first-6 privilege');
    assert(st.pendingMove !== null, 'multiple track pieces on 6 await choice');

    // Overshoot & Freeze guards for single piece
    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [109, -1, -1, -1];
    await api.executeRollFlow(false, 4);
    await wait();
    st = api.getState();
    assert.strictEqual(st.players[0].pieces[0], 109, 'overshoot roll 4 from 109 must not move');
    assert.strictEqual(st.turn, 2, 'overshoot with no legal move passes turn cleanly');

    api.fresh({ mode: 'pass-play', passCount: 2 });
    st = api.getState();
    st.players[0].pieces = [10, 14, -1, -1];
    st.players[0].frozen = true;
    await api.executeRollFlow(false, 3);
    await wait();
    st = api.getState();
    assert.strictEqual(st.players[0].pieces[0], 10, 'frozen player with multiple active pieces must not move on non-6 non-capture');
    assert.strictEqual(st.players[0].frozen, true, 'player stays frozen');
    assert.strictEqual(st.turn, 2, 'frozen player turn passes cleanly');

    console.log('PASS: first-6 auto-release, second-6 choice, single-piece auto-move, overshoot & freeze guards verified');
  }

  // 2. Interactive Manual Selection, Hunter's Law, Royal Reward (human & bot)
  {
    const { els, api } = createRichHarness();
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const st = api.getState();
    // Player 0 has piece 0 at pos 2 (can capture seat 2 at abs 3 -> seat 2 pos = (3 - 52 + 104)%104 = 55)
    // and piece 1 at pos 10 (no capture on +1).
    st.players[0].pieces = [2, 10, -1, -1];
    st.players[2].pieces = [55, -1, -1, -1];
    api.setTurnForTest(0);
    api.resolveRoll(1, { interactive: true });
    assert.strictEqual(api.getState().pendingMove.options.length, 2);
    // Picking non-capturing piece 1 triggers Hunter's Law freeze + victim stays on track
    assert.strictEqual(api.selectPieceMove(1), true);
    await wait();
    assert.strictEqual(api.getState().players[0].pieces[1], 11);
    assert.strictEqual(api.getState().players[0].frozen, true, 'skipping legal capture must freeze player');
    assert.strictEqual(api.getState().players[2].pieces[0], 55);

    // Repeat with capturing choice: must capture, set emojis 😈 / 😭, and NOT freeze
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const st2 = api.getState();
    st2.players[0].pieces = [2, 10, -1, -1];
    st2.players[2].pieces = [55, -1, -1, -1];
    api.setTurnForTest(0);
    api.resolveRoll(1, { interactive: true });
    assert.strictEqual(api.selectPieceMove(0), true);
    await wait();
    const st2After = api.getState();
    assert.strictEqual(st2After.players[0].pieces[0], 3);
    assert.strictEqual(st2After.players[0].frozen, false, 'executing capture satisfies Hunters Law');
    assert.strictEqual(st2After.players[2].pieces[0], -1, 'captured opponent piece returns to base');
    assert.strictEqual(st2After.lastEmoji[0], '😈');
    assert.strictEqual(st2After.lastEmoji[2], '😭');

    // Three sixes Royal reward for human and bot
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const st3 = api.getState();
    st3.players[0].pieces = [1, 5, -1, -1];
    api.setAutoReleasedForTest(0, true);
    st3.sixStreak[0] = 2;
    api.setTurnForTest(0);
    api.resolveRoll(6, { interactive: true });
    assert(api.getState().pendingRoyal !== null, 'human 3rd six must enter pendingRoyal');
    const blockedRoll = await api.executeRollFlow(false, 3);
    assert.strictEqual(blockedRoll, null, 'cannot roll while pendingRoyal awaits selection');
    const board = els['#board'];
    const cell = board.children.find(c => c.dataset && String(c.dataset.path) === '12');
    assert(cell, 'path cell 12 must exist on board');
    board.handlers.click({ target: cell });
    assert.strictEqual(api.getState().royalCell[0], 12);
    assert.strictEqual(api.getState().pendingRoyal, null);
    assert(api.getState().pendingMove !== null, 'after placing royal star, pending 6 turn continues');

    // Bot 3rd six auto-resolves without hanging
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const st4 = api.getState();
    st4.players[1].pieces = [4, -1, -1, -1];
    st4.sixStreak[1] = 2;
    api.setTurnForTest(1);
    api.resolveRoll(6, { interactive: false });
    await wait();
    assert.strictEqual(api.getState().pendingRoyal, null, 'bot 3rd six must auto-choose royal cell and resolve move');
    assert(api.getState().royalCell[1] !== null, 'bot must place royal protection');
    console.log('PASS: manual selection, Hunters Law, emojis, and human/bot Royal rewards work cleanly');
  }

  // 3. Smart AI Bot Priority & Mode Simulations (vs-ai 1/2/3 humans & pass-play 2/3/4 players)
  {
    const { api } = createRichHarness();

    // Verify smart AI picks finish (111) & capture over plain walk
    api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    const st = api.getState();
    st.players[1].pieces = [109, 10, -1, -1];
    const mWin = api.pickSmartBotMove(1, 2, 'hard');
    assert.strictEqual(mWin.piece, 0);
    assert.strictEqual(mWin.to, 111, 'hard AI prioritizes reaching finish center');

    st.players[1].pieces = [2, 10, -1, -1];
    // Seat 0 piece at pos 29 (absIndex(0,29)=29) equals absIndex(1,3)=(26+3)%104=29
    st.players[0].pieces = [29, -1, -1, -1];
    const mCap = api.pickSmartBotMove(1, 1, 'hard');
    assert.strictEqual(mCap.piece, 0, 'hard AI chooses capturing move to avoid Hunters Law freeze');

    // Simulate all mode combinations to completion
    const configs = [
      { mode: 'vs-ai', humans: 1, difficulty: 'easy', expectedActive: 4 },
      { mode: 'vs-ai', humans: 2, difficulty: 'medium', expectedActive: 4 },
      { mode: 'vs-ai', humans: 3, difficulty: 'hard', expectedActive: 4 },
      { mode: 'pass-play', passCount: 2, expectedActive: 2 },
      { mode: 'pass-play', passCount: 3, expectedActive: 3 },
      { mode: 'pass-play', passCount: 4, expectedActive: 4 }
    ];

    for (const cfg of configs) {
      for (let match = 0; match < 8; match++) {
        api.fresh(cfg);
        assert.strictEqual(api.getState().activeTotal, cfg.expectedActive);
        let steps = 0;
        while (api.getState().finished.length < cfg.expectedActive && steps < 7000) {
          const cur = api.getState();
          const activeSeat = cur.players[cur.turn];
          assert.strictEqual(activeSeat.active, true, 'inactive seat must never receive turn');
          api.resolveRoll(1 + Math.floor(Math.random() * 6), { interactive: false });
          await wait();
          steps++;
        }
        const end = api.getState();
        assert.strictEqual(end.finished.length, cfg.expectedActive, `mode ${JSON.stringify(cfg)} failed to complete all active players`);
        // Inactive players must remain completely untouched in base
        end.players.forEach(pl => {
          if (pl.active === false) {
            assert.deepStrictEqual(Array.from(pl.pieces), [-1, -1, -1, -1], 'inactive player pieces must stay untouched');
          }
        });
      }
    }
    console.log('PASS: all vs-ai (1/2/3 humans, easy/medium/hard) and pass-play (2/3/4 players) complete cleanly');
  }

  // 4. Direct Pass-and-Play Turn Switch (Zero Turn Popups) + Dice Flight + Emojis
  {
    const { els, ctx, api } = createRichHarness();
    els['#diceFlightOverlay'] = new Elem();
    ctx.innerWidth = 932;
    ctx.innerHeight = 430;
    els['#dieStage'].animate = () => ({ cancel() {}, pause() {}, play() {} });
    els['#dieStage'].getBoundingClientRect = () => ({ left: 800, top: 340, width: 58, height: 58, right: 858, bottom: 398 });

    api.fresh({ mode: 'pass-play', passCount: 2 });
    api.showScreen('game');
    let st = api.getState();
    assert.strictEqual(st.passTurnLocked, undefined, 'passTurnLocked must not exist');
    assert.strictEqual(els['#screenPassTurn'], undefined, 'turn popup must not exist');

    // Human 0 rolls 3 -> no legal moves -> advances directly to active seat 2 without popup/lock!
    const r = await api.executeRollFlow(false, 3);
    assert.strictEqual(r, 3);
    const flight = api.getLastDiceFlight();
    assert(flight && flight.waypoints.length >= 6, 'dice flight must generate multi-waypoint trajectory');
    assert(flight.spanX > 200 && flight.spanY > 120, `dice flight must travel across viewport (${flight.spanX}x${flight.spanY})`);
    assert.strictEqual(flight.withinBounds, true, 'dice flight waypoints must stay inside viewport bounds');
    assert.strictEqual(flight.finalValue, 3);

    st = api.getState();
    assert.strictEqual(st.turn, 2, '2-player pass-play must alternate directly between seats 0 and 2');

    // Emoji release -> 😎 (first 6 auto-releases!) and win -> 👑 (single piece 108 auto-moves!) without any confirmation dialog!
    const r6 = await api.executeRollFlow(false, 6);
    assert.strictEqual(r6, 6);
    await wait();
    assert.strictEqual(api.getState().lastEmoji[2], '😎', 'first piece release sets cool emoji');

    st = api.getState();
    st.players[2].pieces = [111, 111, 111, 108];
    const r3 = await api.executeRollFlow(false, 3);
    assert.strictEqual(r3, 3);
    await wait();
    assert.strictEqual(api.getState().lastEmoji[2], '👑', 'winning sets crown emoji');
    console.log('PASS: direct pass-and-play turn transitions (zero popups), dice flight trajectory, and emoji progression verified');
  }

  // 5. Forbidden Six Rule: Human Board/UI Attempt Penalty + AI Avoidance Across All Difficulties
  {
    const { els, api } = createRichHarness();

    // Human rolls 6 with [100, 103, 20, 30] -> tries to select piece 0 (100+6=106) -> cancelled, piece 1 (103, most advanced) returned to base, turn advances
    api.fresh({ mode: 'pass-play', passCount: 4 });
    let st = api.getState();
    st.players[0].pieces = [100, 103, 20, 30];
    api.setAutoReleasedForTest(0, true);
    api.setTurnForTest(0);
    const rolled = await api.executeRollFlow(false, 6);
    assert.strictEqual(rolled, 6);
    st = api.getState();
    assert(st.pendingMove !== null, 'human must enter pendingMove when legal options exist');
    assert.strictEqual(st.pendingMove.options.some(m => m.piece === 0 || m.piece === 1), false, 'forbidden pieces must not be marked legal');

    const picked = api.selectPieceMove(0);
    assert.strictEqual(picked, false, 'forbidden move selection must reject and trigger penalty');
    st = api.getState();
    assert.strictEqual(st.pendingMove, null, 'pendingMove clears after violation');
    assert.strictEqual(st.players[0].pieces[0], 100, 'violating piece never enters haven');
    assert.strictEqual(st.players[0].pieces[1], -1, 'most advanced field piece (103) returns to base');
    assert.strictEqual(st.turn, 1, 'violating 6 does NOT grant bonus turn and passes to next player');

    // Also test direct board cell click on forbidden piece 0 -> penalty
    api.fresh({ mode: 'pass-play', passCount: 4 });
    st = api.getState();
    st.players[2].pieces = [98, 20, 30, -1];
    api.setAutoReleasedForTest(2, true);
    api.setTurnForTest(2);
    api.resolveRoll(6, { interactive: true });
    const abs98 = api.absIndex(2, 98);
    const cell98 = els['#board'].children.find(c => c.dataset && String(c.dataset.path) === String(abs98));
    assert(cell98, 'cell for player 2 pos 98 must exist');
    els['#board'].handlers.click({ target: cell98 });
    st = api.getState();
    assert.strictEqual(st.players[2].pieces[0], -1, 'clicking forbidden piece cell returns most advanced field piece (98) to base');
    assert.strictEqual(st.turn, 3, 'turn advances after board click violation');

    // AI Bots (easy, medium, hard) must NEVER pick forbidden 6 move, and must apply penalty if directly forced
    for (const diff of ['easy', 'medium', 'hard']) {
      api.fresh({ mode: 'vs-ai', humans: 1, difficulty: diff });
      const bs = api.getState();
      bs.players[1].pieces = [100, 102, 20, -1];
      api.setAutoReleasedForTest(1, true);
      for (let t = 0; t < 15; t++) {
        const chosen = api.pickSmartBotMove(1, 6, diff);
        assert(chosen && chosen.piece !== 0 && chosen.piece !== 1, `${diff} AI must avoid forbidden haven moves`);
      }
      // Bot with ONLY forbidden haven piece [100, 111, 111, 111] on roll 6 must skip turn cleanly
      bs.players[1].pieces = [100, 111, 111, 111];
      api.setTurnForTest(1);
      api.resolveRoll(6, { interactive: false });
      await wait();
      assert.strictEqual(api.getState().players[1].pieces[0], 100, `${diff} AI with only forbidden 6 stays at 100 without cheating`);

      // Direct engine enforcement on bot: forcing forbidden move still cancels & penalizes
      bs.players[1].pieces = [100, 103, 20, -1];
      api.setTurnForTest(1);
      const botAttempt = api.attemptPieceMove(1, 0, 6);
      assert.strictEqual(botAttempt.violated, true, `law applies equally to ${diff} bot`);
      assert.strictEqual(api.getState().players[1].pieces[1], -1);
    }
    console.log('PASS: Forbidden Six rule enforced on humans, board clicks, and all AI difficulties');
  }

  // 6. One-Touch Piece Selection (pointerdown -> pointerup single-tap + synthetic click dedup + .piece-hit-pad)
  {
    const { els, api } = createRichHarness();
    const board = els['#board'];
    const walk = (root, fn) => {
      for (const ch of root.children || []) {
        fn(ch);
        walk(ch, fn);
      }
    };
    const matchSel = (el, sel) => {
      const classes = String(el.className || '').split(/\s+/).filter(Boolean);
      for (const part of sel.split(',').map(s => s.trim())) {
        const dotParts = part.split('.').filter(Boolean);
        let ok = true;
        for (const dp of dotParts) {
          const m = dp.match(/^([^\[]+)\[data-player="(\d+)"\]$/);
          if (m) {
            if (!classes.includes(m[1]) || String(el.dataset?.player) !== m[2]) ok = false;
          } else if (!classes.includes(dp.replace(/\[.*\]$/, ''))) {
            ok = false;
          }
        }
        if (ok) return true;
      }
      return false;
    };
    const patchDomTree = el => {
      el.closest = sel => {
        let cur = el;
        while (cur) {
          if (matchSel(cur, sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      };
      el.querySelectorAll = sel => {
        const out = [];
        walk(el, ch => { if (matchSel(ch, sel)) out.push(ch); });
        return out;
      };
      el.getBoundingClientRect = () => {
        const left = parseFloat(el.style.left || el.parentNode?.style?.left || '50') * 4;
        const top = parseFloat(el.style.top || el.parentNode?.style?.top || '50') * 4;
        return { left, top, width: 22, height: 22, right: left + 22, bottom: top + 22 };
      };
    };

    const origAppend = board.appendChild.bind(board);
    const wrapOne = el => {
      patchDomTree(el);
      const oldAp = el.appendChild.bind(el);
      el.appendChild = child => {
        wrapOne(child);
        return oldAp(child);
      };
      walk(el, wrapOne);
    };
    wrapOne(board);
    board.appendChild = child => {
      wrapOne(child);
      return origAppend(child);
    };
    board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400 });

    api.fresh({ mode: 'pass-play', passCount: 2 });
    const st = api.getState();
    st.players[0].pieces = [4, 22, -1, -1];
    api.setAutoReleasedForTest(0, true);
    api.setTurnForTest(0);
    api.resolveRoll(3, { interactive: true });

    const legalEls = board.querySelectorAll('.piece.legal-piece');
    assert.strictEqual(legalEls.length, 2, 'exactly 2 legal pieces rendered for One-Touch tap');
    const targetPiece = legalEls.find(el => Number(el.dataset.piece) === 1);
    assert(targetPiece, 'legal piece 1 rendered on board');
    const rect = targetPiece.getBoundingClientRect();
    const tapX = rect.left + rect.width / 2;
    const tapY = rect.top + rect.height / 2;

    // A. Single pointer tap directly on legal piece (pointerdown -> pointerup)
    board.handlers.pointerdown({ isPrimary: true, button: 0, pointerId: 1, clientX: tapX, clientY: tapY, target: targetPiece });
    assert(targetPiece.className.includes('piece-touch-active'), 'pointerdown immediately marks piece-touch-active');
    board.handlers.pointerup({ isPrimary: true, button: 0, pointerId: 1, clientX: tapX + 2, clientY: tapY + 2, target: targetPiece });
    await wait();

    const afterTap = api.getState();
    assert.strictEqual(afterTap.players[0].pieces[1], 25, 'single pointer tap must move piece 1 exact 3 steps on first tap');
    assert.strictEqual(afterTap.pendingMove, null, 'pendingMove clears immediately after one tap');
    assert.strictEqual(afterTap.turn, 2, 'turn advances cleanly to seat 2 after single tap');

    // Trailing synthetic browser click after pointerup must be deduplicated without harming next player state
    board.handlers.click({ clientX: tapX + 2, clientY: tapY + 2, target: targetPiece });
    assert.strictEqual(api.getState().turn, 2, 'synthetic click after pointerup must not double-activate');

    // B. Off-center tap onto .piece-hit-pad child inside .piece.legal-piece triggers on first tap via closest/radius
    st.players[2].pieces = [6, 30, -1, -1];
    api.setAutoReleasedForTest(2, true);
    api.setTurnForTest(2);
    api.resolveRoll(4, { interactive: true });
    const p2Legal = board.querySelectorAll('.piece.legal-piece').find(el => Number(el.dataset.player) === 2 && Number(el.dataset.piece) === 0);
    assert(p2Legal, 'seat 2 legal piece 0 rendered');
    const hitPad = new (p2Legal.constructor)('span');
    hitPad.className = 'piece-hit-pad';
    p2Legal.appendChild(hitPad);
    const r2 = p2Legal.getBoundingClientRect();
    const offX = r2.left + r2.width / 2 + 10;
    const offY = r2.top + r2.height / 2 + 8;
    board.handlers.pointerdown({ isPrimary: true, button: 0, pointerId: 2, clientX: offX, clientY: offY, target: hitPad });
    assert(p2Legal.className.includes('piece-touch-active'), 'pointerdown on .piece-hit-pad marks piece-touch-active');
    board.handlers.pointerup({ isPrimary: true, button: 0, pointerId: 2, clientX: offX, clientY: offY, target: hitPad });
    await wait();
    assert.strictEqual(api.getState().players[2].pieces[0], 10, 'off-center .piece-hit-pad tap moves piece on first touch');
    console.log('PASS: One-Touch piece selection (.piece + .piece-hit-pad, pointerdown/pointerup, click dedup) verified');
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
