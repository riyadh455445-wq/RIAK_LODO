const fs = require('fs');
const vm = require('vm');
const path = require('path');
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { makeHarness } = require('./mock-dom.cjs');

const wait = () => Promise.resolve().then(() => Promise.resolve());

async function runWorkerBatch(matchCount) {
  const { els, ctx } = makeHarness();
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), ctx);
  const api = ctx.window.RIAKLudoRules;
  const board = els['#board'];

  const outcomes = {
    complete: 0,
    stuck: 0,
    totalTurns: 0,
    minTurns: Infinity,
    maxTurns: 0,
    freezeEvents: 0,
    royalAwards: 0,
    ruleViolations: 0
  };

  for (let g = 0; g < matchCount; g++) {
    els['#new'].handlers.click();
    let turns = 0;
    while (api.getState().finished.length < 4 && turns < 7000) {
      const st = api.getState();
      if (st.players[st.turn].frozen) outcomes.freezeEvents++;
      for (let pi = 0; pi < 4; pi++) {
        for (const pos of st.players[pi].pieces) {
          if (!Number.isInteger(pos) || pos < -1 || pos > 111) outcomes.ruleViolations++;
        }
      }
      if (new Set(st.finished).size !== st.finished.length) outcomes.ruleViolations++;
      api.resolveRoll(1 + Math.floor(Math.random() * 6));
      await wait();
      if (els['#status'].textContent.includes('مكافأة ملكية')) {
        outcomes.royalAwards++;
        const cell = board.children.find(c => c.dataset && c.dataset.path !== undefined);
        if (cell) board.handlers.click({ target: cell });
        await wait();
      }
      turns++;
    }
    const endState = api.getState();
    const count = endState.finished.length;
    if (count === 4 && endState.players.every(p => p.pieces.every(v => v === 111))) outcomes.complete++;
    else outcomes.stuck++;
    outcomes.totalTurns += turns;
    outcomes.minTurns = Math.min(outcomes.minTurns, turns);
    outcomes.maxTurns = Math.max(outcomes.maxTurns, turns);
  }
  return outcomes;
}

if (!isMainThread) {
  runWorkerBatch(workerData.matchCount)
    .then(res => parentPort.postMessage(res))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
} else {
  (async () => {
    const { ctx } = makeHarness();
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8'), ctx);
    const api = ctx.window.RIAKLudoRules;

    const faces = api.diceFaces, targets = api.diceTargets;
    if (Object.keys(faces).length !== 6 || new Set(Object.values(faces)).size !== 6) {
      throw new Error('Dice face values must cover unique 1..6');
    }
    for (const n of [1, 2, 3, 4, 5, 6]) {
      if (!targets[n] || targets[n].length !== 2) throw new Error('Missing final cube orientation for value ' + n);
    }
    const expectedPips = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };
    for (const n of [1, 2, 3, 4, 5, 6]) {
      if (api.dicePips[n].length !== expectedPips[n]) throw new Error('Wrong pip count for face ' + n);
    }
    const normals = { front: [0, 0, 1], back: [0, 0, -1], right: [1, 0, 0], left: [-1, 0, 0], top: [0, -1, 0], bottom: [0, 1, 0] };
    for (const [face, n] of Object.entries(faces)) {
      const [x, y] = targets[n], rad = Math.PI / 180;
      let [a, b, c] = normals[face];
      let cy = Math.cos(y * rad), sy = Math.sin(y * rad);
      [a, b, c] = [a * cy + c * sy, b, -a * sy + c * cy];
      let cx = Math.cos(x * rad), sx = Math.sin(x * rad);
      [a, b, c] = [a, b * cx - c * sx, b * sx + c * cx];
      if (Math.round(c) !== 1) throw new Error('Face ' + n + ' rotation does not orient it toward the viewer');
    }
    if (api.getState().pathCount !== 104) throw new Error('Track must be exactly 104 cells');
    console.log('PASS: dice has six unique face values and a settling rotation for each');

    const totalMatches = 1000;
    const workerCount = Math.max(2, Math.min(4, os.cpus().length || 4));
    const perWorker = Math.floor(totalMatches / workerCount);
    const remainder = totalMatches % workerCount;

    const results = await Promise.all(
      Array.from({ length: workerCount }, (_, idx) => new Promise((resolve, reject) => {
        const count = perWorker + (idx === 0 ? remainder : 0);
        const w = new Worker(__filename, { workerData: { matchCount: count } });
        w.on('message', resolve);
        w.on('error', reject);
        w.on('exit', code => {
          if (code !== 0) reject(new Error(`Worker exited with code ${code}`));
        });
      }))
    );

    const summary = results.reduce((acc, r) => ({
      complete: acc.complete + r.complete,
      stuck: acc.stuck + r.stuck,
      totalTurns: acc.totalTurns + r.totalTurns,
      minTurns: Math.min(acc.minTurns, r.minTurns),
      maxTurns: Math.max(acc.maxTurns, r.maxTurns),
      freezeEvents: acc.freezeEvents + r.freezeEvents,
      royalAwards: acc.royalAwards + r.royalAwards,
      ruleViolations: acc.ruleViolations + r.ruleViolations
    }), { complete: 0, stuck: 0, totalTurns: 0, minTurns: Infinity, maxTurns: 0, freezeEvents: 0, royalAwards: 0, ruleViolations: 0 });

    if (summary.complete !== totalMatches || summary.stuck !== 0 || summary.ruleViolations !== 0) {
      throw new Error('Match simulation failed: ' + JSON.stringify(summary));
    }
    console.log(`PASS: ${totalMatches} simulated full matches finish without lockup or rule violation`, summary);
  })().catch(e => {
    console.error(e);
    process.exit(1);
  });
}
