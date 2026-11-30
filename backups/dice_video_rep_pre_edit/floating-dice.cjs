const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const { Elem, makeHarness } = require('./mock-dom.cjs');

const js = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'algerian-royal.css'), 'utf8');

function createFloatingDiceHarness(initialViewport = { vw: 390, vh: 844 }, reducedMotion = false) {
  const { els, ctx } = makeHarness();
  const extraIds = [
    'screenSplash', 'screenHome', 'screenSetup', 'screenProfiles', 'gameView', 'screenHow', 'screenSettings', 'screenAbout',
    'screenPause', 'screenResults', 'resultsRanking', 'resultsWinnerNote', 'btnModeVsAi', 'btnModePassPlay',
    'setupAiOptions', 'setupPassOptions', 'setupPlayersPreview', 'setupSummaryNote', 'musicBtn', 'pauseBtn',
    'pauseConfirmBox', 'pauseConfirmText', 'diceFlightOverlay', 'btnResumeSaved'
  ];
  for (const id of extraIds) {
    els['#' + id] = new Elem();
  }

  let vw = initialViewport.vw;
  let vh = initialViewport.vh;
  let boardBox = { left: 6, top: 220, right: 384, bottom: 598, width: 378, height: 378 };
  let hudBoxes = {
    '#pauseBtn': { left: 12, top: 12, right: 64, bottom: 58, width: 52, height: 46 },
    '#musicBtn': { left: 70, top: 12, right: 122, bottom: 58, width: 52, height: 46 },
    '#sound': { left: 128, top: 12, right: 180, bottom: 58, width: 52, height: 46 },
    '#new': { left: 186, top: 12, right: 248, bottom: 58, width: 62, height: 46 }
  };
  let pieceBoxes = [];
  let centerBox = { left: 155, top: 370, right: 235, bottom: 450, width: 80, height: 80 };
  let reduced = !!reducedMotion;

  const enhance = el => {
    el.attrs = el.attrs || {};
    el.setAttribute = (k, v) => { el.attrs[k] = String(v); };
    el.getAttribute = k => el.attrs[k] ?? null;
    el.animate = () => ({ cancel() {}, pause() {}, play() {} });
    return el;
  };
  Object.values(els).forEach(enhance);

  const boardWrapEl = enhance(new Elem('div'));
  boardWrapEl.classList.add('board-wrap');
  boardWrapEl.getBoundingClientRect = () => ({ ...boardBox });
  els['.board-wrap'] = boardWrapEl;

  const centerEl = enhance(new Elem('div'));
  centerEl.classList.add('center-mark');
  centerEl.getBoundingClientRect = () => ({ ...centerBox });
  els['.center-mark'] = centerEl;

  els['#board'].getBoundingClientRect = () => ({ ...boardBox });
  const origBoardQsa = els['#board'].querySelectorAll.bind(els['#board']);
  els['#board'].querySelectorAll = sel => {
    if (sel === '.piece') {
      if (pieceBoxes.length) {
        return pieceBoxes.map((b, i) => {
          const p = enhance(new Elem('div'));
          p.classList.add('piece');
          if (b.legal) p.classList.add('legal-piece');
          if (b.finished) p.classList.add('finished-piece');
          p.dataset.piece = String(i);
          p.getBoundingClientRect = () => ({ ...b });
          return p;
        });
      }
      return origBoardQsa(sel);
    }
    return origBoardQsa(sel);
  };

  for (const [sel, boxGetter] of Object.entries({
    '#pauseBtn': () => hudBoxes['#pauseBtn'],
    '#musicBtn': () => hudBoxes['#musicBtn'],
    '#sound': () => hudBoxes['#sound'],
    '#new': () => hudBoxes['#new']
  })) {
    els[sel].getBoundingClientRect = boxGetter;
  }

  els['#die'].offsetWidth = 80;
  els['#die'].offsetHeight = 80;
  els['#die'].getBoundingClientRect = () => ({
    left: Math.max(10, vw - 94),
    top: Math.max(10, vh - 94),
    right: Math.max(90, vw - 14),
    bottom: Math.max(90, vh - 14),
    width: 80,
    height: 80
  });
  els['#dieStage'].offsetWidth = 58;
  els['#dieStage'].offsetHeight = 58;
  els['#dieStage'].getBoundingClientRect = () => ({
    left: Math.max(20, vw - 84),
    top: Math.max(20, vh - 84),
    right: Math.max(78, vw - 26),
    bottom: Math.max(78, vh - 26),
    width: 58,
    height: 58
  });

  const origCreate = ctx.document.createElement;
  ctx.document.createElement = tag => enhance(origCreate(tag));
  ctx.document.querySelector = s => els[s] || null;

  const docListeners = {};
  const winListeners = {};
  ctx.document.addEventListener = (n, fn) => { docListeners[n] = docListeners[n] || []; docListeners[n].push(fn); };
  ctx.document.hidden = false;
  ctx.window.addEventListener = (n, fn) => { winListeners[n] = winListeners[n] || []; winListeners[n].push(fn); };

  let rafSeq = 0;
  const rafQueue = new Map();
  ctx.requestAnimationFrame = fn => {
    const id = ++rafSeq;
    rafQueue.set(id, fn);
    return id;
  };
  ctx.cancelAnimationFrame = id => { rafQueue.delete(id); };
  ctx.matchMedia = q => ({ matches: q.includes('reduce') ? reduced : false });

  Object.defineProperty(ctx, 'innerWidth', { get: () => vw, configurable: true });
  Object.defineProperty(ctx, 'innerHeight', { get: () => vh, configurable: true });

  vm.runInNewContext(js, ctx);
  const api = ctx.window.RIAKLudoRules;

  return {
    els,
    ctx,
    api,
    setViewport(nextVw, nextVh, nextBoardBox, nextHudBoxes, nextPieceBoxes = [], nextCenterBox = null) {
      vw = nextVw;
      vh = nextVh;
      boardBox = nextBoardBox;
      if (nextHudBoxes) hudBoxes = nextHudBoxes;
      pieceBoxes = nextPieceBoxes;
      if (nextCenterBox) centerBox = nextCenterBox;
    },
    setReducedMotion(val) { reduced = !!val; },
    triggerResize() {
      (winListeners.resize || []).forEach(fn => fn());
    },
    flushRaf(ticks = 60, dtMs = 25) {
      let now = 1000;
      for (let i = 0; i < ticks; i++) {
        const entries = Array.from(rafQueue.entries());
        rafQueue.clear();
        now += dtMs;
        for (const [, fn] of entries) fn(now);
      }
    }
  };
}

function overlaps(a, b) {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

(async () => {
  // 1. CSS verification for floating gold+emerald 3D die
  assert(css.includes('#die.is-roaming'), 'CSS must define #die.is-roaming style');
  assert(css.includes('@keyframes riakDicePulse'), 'CSS must define @keyframes riakDicePulse');
  assert(css.includes('prefers-reduced-motion: reduce'), 'CSS must respect reduced motion');

  // 2. Viewport safety across Portrait, Landscape, Desktop (outer-bands) + Compact Square fallback
  {
    const h = createFloatingDiceHarness({ vw: 390, vh: 844 }, false);
    h.api.fresh({ mode: 'pass-play', passCount: 2 });
    h.api.showScreen('game');

    const scenarios = [
      {
        name: 'portrait-390x844',
        vw: 390, vh: 844,
        board: { left: 6, top: 230, right: 384, bottom: 608, width: 378, height: 378 },
        hud: {
          '#pauseBtn': { left: 10, top: 12, right: 62, bottom: 56, width: 52, height: 44 },
          '#musicBtn': { left: 68, top: 12, right: 120, bottom: 56, width: 52, height: 44 },
          '#sound': { left: 126, top: 12, right: 178, bottom: 56, width: 52, height: 44 },
          '#new': { left: 184, top: 12, right: 244, bottom: 56, width: 60, height: 44 }
        },
        expectMode: 'outer-bands'
      },
      {
        name: 'landscape-932x430',
        vw: 932, vh: 430,
        board: { left: 260, top: 12, right: 672, bottom: 424, width: 412, height: 412 },
        hud: {
          '#pauseBtn': { left: 14, top: 12, right: 64, bottom: 56, width: 50, height: 44 },
          '#musicBtn': { left: 70, top: 12, right: 120, bottom: 56, width: 50, height: 44 },
          '#sound': { left: 126, top: 12, right: 176, bottom: 56, width: 50, height: 44 },
          '#new': { left: 182, top: 12, right: 242, bottom: 56, width: 60, height: 44 }
        },
        expectMode: 'outer-bands'
      },
      {
        name: 'desktop-1440x900',
        vw: 1440, vh: 900,
        board: { left: 320, top: 50, right: 1120, bottom: 850, width: 800, height: 800 },
        hud: {
          '#pauseBtn': { left: 20, top: 18, right: 74, bottom: 64, width: 54, height: 46 },
          '#musicBtn': { left: 82, top: 18, right: 136, bottom: 64, width: 54, height: 46 },
          '#sound': { left: 144, top: 18, right: 198, bottom: 64, width: 54, height: 46 },
          '#new': { left: 206, top: 18, right: 270, bottom: 64, width: 64, height: 46 }
        },
        expectMode: 'outer-bands'
      },
      {
        name: 'compact-square-420x420',
        vw: 420, vh: 420,
        board: { left: 4, top: 58, right: 416, bottom: 416, width: 412, height: 358 },
        hud: {
          '#pauseBtn': { left: 8, top: 8, right: 56, bottom: 52, width: 48, height: 44 },
          '#musicBtn': { left: 62, top: 8, right: 110, bottom: 52, width: 48, height: 44 },
          '#sound': { left: 116, top: 8, right: 164, bottom: 52, width: 48, height: 44 },
          '#new': { left: 170, top: 8, right: 226, bottom: 52, width: 56, height: 44 }
        },
        pieces: [
          { left: 30, top: 80, right: 54, bottom: 104, width: 24, height: 24, legal: true },
          { left: 340, top: 340, right: 364, bottom: 364, width: 24, height: 24, legal: false }
        ],
        center: { left: 170, top: 190, right: 250, bottom: 270, width: 80, height: 80 },
        expectMode: 'clear-corridors'
      }
    ];

    for (const sc of scenarios) {
      h.setViewport(sc.vw, sc.vh, sc.board, sc.hud, sc.pieces || [], sc.center || null);
      const zones = h.api.computeDiceSafeZones();
      assert.strictEqual(zones.mode, sc.expectMode, `${sc.name} should pick mode ${sc.expectMode}`);
      assert(zones.candidates.length >= 4, `${sc.name} must have >=4 safe candidate spots`);

      h.api.syncFloatingDice();
      const st0 = h.api.getFloatingDiceState();
      assert.strictEqual(st0.roaming, true, `${sc.name} must start roaming on human turn`);
      assert(h.els['#die'].classList.contains('is-roaming'), `${sc.name} #die must have is-roaming class`);

      const positions = [[st0.x, st0.y]];
      for (let step = 0; step < 260; step++) {
        h.api.stepFloatingDice(25);
        const cur = h.api.getFloatingDiceState();
        positions.push([cur.x, cur.y]);

        // Must always stay strictly inside viewport margins
        assert(cur.x >= zones.minX - 0.5 && cur.x <= zones.maxX + 0.5, `${sc.name} x=${cur.x} out of bounds [${zones.minX}, ${zones.maxX}]`);
        assert(cur.y >= zones.minY - 0.5 && cur.y <= zones.maxY + 0.5, `${sc.name} y=${cur.y} out of bounds [${zones.minY}, ${zones.maxY}]`);

        const dieBox = { left: cur.x, top: cur.y, right: cur.x + cur.w, bottom: cur.y + cur.h };
        for (const [hudSel, hb] of Object.entries(sc.hud)) {
          assert.strictEqual(overlaps(dieBox, hb), false, `${sc.name} floating die overlapped HUD button ${hudSel}`);
        }
        if (sc.expectMode === 'outer-bands') {
          assert.strictEqual(overlaps(dieBox, sc.board), false, `${sc.name} outer-bands die overlapped board-wrap`);
        }
        if (sc.expectMode === 'clear-corridors') {
          for (const pb of sc.pieces) {
            assert.strictEqual(overlaps(dieBox, pb), false, `${sc.name} fallback die overlapped board piece`);
          }
          assert.strictEqual(overlaps(dieBox, sc.center), false, `${sc.name} fallback die overlapped center crest`);
        }
      }

      const uniqueSpots = new Set(positions.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`)).size;
      assert(uniqueSpots >= 20, `${sc.name} floating die must actively roam across screen (visited ${uniqueSpots} distinct px spots)`);

      // Resize/orientationchange must reclamp if viewport shrinks
      h.triggerResize();
      const postResize = h.api.getFloatingDiceState();
      assert(postResize.x >= 9 && postResize.y >= 9, `${sc.name} resize preserves safe bounds`);
    }
    console.log('PASS: RIAK Floating Dice safe-zone roaming verified across portrait, landscape, desktop & compact fallback');
  }

  // 3. Lifecycle state machine: freeze on pointerdown -> keep coords -> click/executeRollFlow -> lock -> resume on next human turn
  {
    const h = createFloatingDiceHarness({ vw: 390, vh: 844 }, false);
    h.api.fresh({ mode: 'pass-play', passCount: 2 });
    h.api.showScreen('game');
    for (let i = 0; i < 40; i++) h.api.stepFloatingDice(30);
    const liveBeforeTap = h.api.getFloatingDiceState();
    assert.strictEqual(liveBeforeTap.roaming, true);

    // Tap pointerdown -> freezes immediately in place so die doesn't slip under finger
    h.els['#die'].handlers.pointerdown({ isPrimary: true, button: 0 });
    const afterDown = h.api.getFloatingDiceState();
    assert.strictEqual(afterDown.roaming, false, 'pointerdown stops roaming immediately');
    assert.strictEqual(afterDown.frozenOnTap, true, 'pointerdown sets frozenOnTap');
    assert(Math.abs(afterDown.x - liveBeforeTap.x) < 0.01 && Math.abs(afterDown.y - liveBeforeTap.y) < 0.01, 'pointerdown preserves exact live coords');

    // pointercancel without click -> resumes roaming cleanly
    h.els['#die'].handlers.pointercancel({});
    const afterCancel = h.api.getFloatingDiceState();
    assert.strictEqual(afterCancel.frozenOnTap, false);
    assert.strictEqual(afterCancel.roaming, true, 'pointercancel resumes roaming');

    // Roll via executeRollFlow -> locks during roll and returns result cleanly
    const sInit = h.api.getState();
    sInit.players[0].pieces = [0, 10, -1, -1];
    h.api.setAutoReleasedForTest(0, true);
    h.els['#die'].handlers.pointerdown({ isPrimary: true, button: 0 });
    const rolled = await h.api.executeRollFlow(false, 4);
    assert.strictEqual(rolled, 4, 'executeRollFlow must return exact forced roll value');
    assert.strictEqual(h.els['#die'].getAttribute('aria-disabled'), 'true', 'die locked while pendingMove active');
    assert.strictEqual(h.api.getFloatingDiceState().roaming, false, 'roaming must stay off during pendingMove');

    // Complete move -> advances to seat 2 (also human in pass-play 2p) -> roaming resumes!
    assert.strictEqual(h.api.selectPieceMove(0), true);
    h.flushRaf(20, 20);
    await Promise.resolve();
    await Promise.resolve();
    const afterTurn = h.api.getState();
    assert.strictEqual(afterTurn.turn, 2);
    assert.strictEqual(h.els['#die'].getAttribute('aria-disabled'), 'false', 'die unlocked for next human turn');
    assert.strictEqual(h.api.getFloatingDiceState().roaming, true, 'roaming automatically resumes for next human turn');

    // Paused stops roaming; resume restarts roaming
    h.api.pauseGame();
    assert.strictEqual(h.api.getFloatingDiceState().roaming, false, 'roaming stops on pause');
    h.api.resumeGame();
    assert.strictEqual(h.api.getFloatingDiceState().roaming, true, 'roaming resumes on unpause');

    // Non-game screen docks cleanly & stops roaming
    h.api.showScreen('home');
    assert.strictEqual(h.api.getFloatingDiceState().roaming, false, 'roaming stops outside game view');
    assert.strictEqual(h.els['#die'].classList.contains('is-roaming'), false);
    h.api.showScreen('game');
    assert.strictEqual(h.api.getFloatingDiceState().roaming, true, 'roaming restarts on returning to game');

    // Bot turn never roams
    h.api.fresh({ mode: 'vs-ai', humans: 1, difficulty: 'hard' });
    h.api.showScreen('game');
    h.api.setTurnForTest(1); // bot seat
    h.api.syncFloatingDice();
    assert.strictEqual(h.api.getFloatingDiceState().roaming, false, 'roaming stays off on bot turn');

    console.log('PASS: RIAK Floating Dice lifecycle, pointerdown freeze, pause, screen switch & bot-turn gates verified');
  }

  // 4. Reduced motion disables roaming while keeping click-to-roll working
  {
    const h = createFloatingDiceHarness({ vw: 390, vh: 844 }, true);
    h.api.fresh({ mode: 'pass-play', passCount: 2 });
    h.api.showScreen('game');
    assert.strictEqual(h.api.getFloatingDiceState().roaming, false, 'reduced motion must disable roaming');
    const r = await h.api.executeRollFlow(false, 6);
    assert.strictEqual(r, 6, 'reduced-motion die must still roll normally');
    console.log('PASS: reduced-motion compliance verified');
  }

  // 5. RNG / fairness invariant check: 600 random executeRollFlow calls stay uniform in [1..6]
  {
    const h = createFloatingDiceHarness({ vw: 390, vh: 844 }, false);
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 600; i++) {
      h.api.fresh({ mode: 'pass-play', passCount: 2 });
      h.api.showScreen('game');
      const v = await h.api.executeRollFlow(false);
      assert(Number.isInteger(v) && v >= 1 && v <= 6, 'roll must always be integer 1..6');
      counts[v]++;
    }
    for (let face = 1; face <= 6; face++) {
      assert(counts[face] >= 65 && counts[face] <= 145, `face ${face} count ${counts[face]} out of expected fairness range`);
    }
    console.log('PASS: Floating Dice RNG fairness across 600 rolls verified:', counts.slice(1));
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
