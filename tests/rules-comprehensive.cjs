const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const {makeHarness}=require('./mock-dom.cjs');
const { els, ctx: baseCtx } = makeHarness();
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8'),baseCtx);
const api=baseCtx.window.RIAKLudoRules, st=api.getState(), map=api.getBoardMap();
// Geometry and route integrity.
assert.strictEqual(map.path.length,104,'main loop must contain 104 squares');
assert.strictEqual(new Set(map.path.map(p=>p.join(','))).size,104,'main loop coordinates must be unique');
assert(map.path.every(([x,y])=>x>=0&&x<=100&&y>=0&&y<=100),'main path must stay inside 0..100 arena');
assert.strictEqual(map.lanes.length,4);assert(map.lanes.every(l=>l.length===7),'each player must have seven final-lane cells');
assert.deepStrictEqual(Array.from(map.starts),[0,26,52,78]);
assert.strictEqual(map.safe.length,8);assert.strictEqual(map.public.length,4);
assert.strictEqual(map.arenaPath.length,104,'technological maze must expose 104 path points');
assert.strictEqual(map.arenaLanes.length,4,'technological maze must expose 4 victory causeways');
assert(map.arenaLanes.every(l=>l.length===7),'each arena victory causeway must have 7 steps');
assert.strictEqual(map.arenaPalaces.length,4,'technological maze must expose 4 kingdom citadels');

// 90-degree rotational symmetry & step continuity check
const rot90=([x,y])=>[100-y,x];
for(let i=0;i<26;i++){
  const a=map.arenaPath[i],b=map.arenaPath[26+i],c=map.arenaPath[52+i],d=map.arenaPath[78+i];
  const ra=rot90(a),rb=rot90(b),rc=rot90(c);
  assert(Math.hypot(b[0]-ra[0],b[1]-ra[1])<0.05,`sector 1 node ${i} must match 90deg rotation`);
  assert(Math.hypot(c[0]-rb[0],c[1]-rb[1])<0.05,`sector 2 node ${i} must match 90deg rotation`);
  assert(Math.hypot(d[0]-rc[0],d[1]-rc[1])<0.05,`sector 3 node ${i} must match 90deg rotation`);
}
for(let i=0;i<104;i++){
  const nxt=(i+1)%104;
  const dist=Math.hypot(map.arenaPath[nxt][0]-map.arenaPath[i][0],map.arenaPath[nxt][1]-map.arenaPath[i][1]);
  assert(dist>=4.5&&dist<=7.2,`step ${i}->${nxt} spacing (${dist.toFixed(2)}%) must be readable and continuous`);
}
const allNodes=[...map.arenaPath,...map.arenaLanes.flat()];
for(let i=0;i<allNodes.length;i++){
  for(let j=i+1;j<allNodes.length;j++){
    const d=Math.hypot(allNodes[i][0]-allNodes[j][0],allNodes[i][1]-allNodes[j][1]);
    assert(d>=4.3,`board nodes ${i} and ${j} overlap too closely (${d.toFixed(2)}%)`);
  }
}
for(let i=0;i<map.arenaPath.length;i++){
  for(let p=0;p<map.arenaPalaces.length;p++){
    const dx=map.arenaPath[i][0]-map.arenaPalaces[p][0],dy=map.arenaPath[i][1]-map.arenaPalaces[p][1];
    assert(Math.hypot(dx,dy)>=12.0,`arena path cell ${i} must maintain architectural clearance from palace ${p}`);
  }
  const coreDist=Math.hypot(map.arenaPath[i][0]-50,map.arenaPath[i][1]-50);
  assert(coreDist>=16.5,`arena path cell ${i} must stay outside central RIAK CORE (${coreDist.toFixed(2)}%)`);
}

// DOM-to-engine strict match & zero decorative non-playable cells
const boardChildren=els['#board'].children||[];
const domCells=boardChildren.filter(c=>c.classList&&c.classList.contains('cell'));
const domPathCells=domCells.filter(c=>c.classList.contains('path'));
const domLaneCells=domCells.filter(c=>c.classList.contains('home-lane'));
assert.strictEqual(domPathCells.length,104,'DOM #board must render exactly 104 playable path cells');
assert.strictEqual(domLaneCells.length,28,'DOM #board must render exactly 28 victory lane cells');
assert.strictEqual(domCells.length,132,'zero decorative non-playable .cell elements may exist on #board');
for(let i=0;i<104;i++){
  const el=domPathCells.find(c=>Number(c.dataset.path)===i);
  assert(el,`DOM path cell ${i} must exist`);
  assert.strictEqual(el.style.left,map.arenaPath[i][0]+'%',`DOM cell ${i} left matches engine`);
  assert.strictEqual(el.style.top,map.arenaPath[i][1]+'%',`DOM cell ${i} top matches engine`);
  assert.strictEqual(el.classList.contains('safe'),map.safe.includes(i),`safe class exact match at ${i}`);
  assert.strictEqual(el.classList.contains('public-square'),map.public.includes(i),`public class exact match at ${i}`);
  assert.strictEqual(el.classList.contains('start-square'),map.starts.includes(i),`start class exact match at ${i}`);
}
let laneCursor=0;
for(let pi=0;pi<4;pi++){
  for(let j=0;j<7;j++){
    const lc=domLaneCells[laneCursor++];
    assert.strictEqual(lc.style.left,map.arenaLanes[pi][j][0]+'%',`lane ${pi}[${j}] left matches engine`);
    assert.strictEqual(lc.style.top,map.arenaLanes[pi][j][1]+'%',`lane ${pi}[${j}] top matches engine`);
  }
}

// Path-lighting illumination check during piece movement (manual timer capture)
{
  const { els: ltEls, ctx: ltCtx } = makeHarness();
  const ltQueue = [];
  ltCtx.setTimeout = (fn, d = 0) => { ltQueue.push({ fn, d, done: false }); return ltQueue.length; };
  ltCtx.clearTimeout = () => {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8'),ltCtx);
  const ltApi = ltCtx.window.RIAKLudoRules;
  ltApi.fresh({ mode: 'pass-play', passCount: 2 });
  const stLt = ltApi.getState();
  const p0Color = stLt.players[0].color;
  stLt.players[0].pieces = [2, -1, -1, -1];
  ltApi.setTurnForTest(0);
  const res = ltApi.attemptPieceMove(0, 0, 3);
  assert.strictEqual(res.ok, true, 'path-lighting test move succeeds');

  const pathCellsLt = ltEls['#board'].children.filter(c => c.classList && c.classList.contains('path'));
  const startCellIdx = ltApi.absIndex(0, 2);
  assert(pathCellsLt[startCellIdx].classList.contains('path-lit'), 'starting cell lights up when step begins');
  assert(pathCellsLt[startCellIdx].classList.contains('lit-' + p0Color), 'lit cell uses active player color');

  let guard = 0;
  while (guard++ < 40) {
    let ran = false;
    for (const item of ltQueue) {
      if (!item.done && item.d <= 200) {
        item.done = true;
        ran = true;
        item.fn();
        break;
      }
    }
    if (!ran) break;
  }
  for (const pos of [3, 4, 5]) {
    const c = pathCellsLt[ltApi.absIndex(0, pos)];
    assert(c.classList.contains('path-lit'), `traversed cell at pos ${pos} lights up`);
    assert(c.classList.contains('lit-' + p0Color), `traversed cell at pos ${pos} matches player color`);
  }
  for (const item of ltQueue) {
    if (!item.done) { item.done = true; item.fn(); }
  }
  for (const pos of [2, 3, 4, 5]) {
    const c = pathCellsLt[ltApi.absIndex(0, pos)];
    assert.strictEqual(c.classList.contains('path-lit'), false, `traversed cell at pos ${pos} clears path-lit after fade`);
  }
}
console.log('PASS: 104 unique track cells, four seven-cell causeways, 90deg symmetry, DOM parity & RIAK Technological Maze clearances');
// Legal move generation, entry and exact finish.
st.players[0].pieces=[-1,-1,-1,-1];
assert.strictEqual(api.moves(0,5).length,0,'a piece cannot leave base without six');
assert.strictEqual(api.moves(0,6).length,4,'six must release any one of four pieces');
st.players[0].pieces=[109,-1,-1,-1];
assert.strictEqual(api.moves(0,2)[0].to,111,'exact roll must reach finish');
assert.strictEqual(api.moves(0,3).length,0,'overshoot must be forbidden');
console.log('PASS: base release, exact finish, and overshoot restrictions');
// Every safe and public square is protected from capture for different player offsets.
for(const square of [...map.safe,...map.public]){
 const p0=square, p1=(square-map.starts[1]+104)%104;
 st.players[0].pieces=[p0,-1,-1,-1];st.players[1].pieces=[p1,-1,-1,-1];
 assert.strictEqual(api.absIndex(0,p0),square);assert.strictEqual(api.absIndex(1,p1),square);
 assert.strictEqual(api.captureAt(0,p0),false,`protected square ${square} cannot be captured`);
}
console.log('PASS: all eight safe and four public squares reject captures');
// Royal protection follows an eligible friendly piece on its selected square.
st.players[0].pieces=[2,4,-1,-1];st.royalCell[0]=4;st.royalPiece[0]=0;
api.syncRoyalProtection(0);assert.strictEqual(st.royalPiece[0],1,'protection should bind to the piece already on the royal square');
st.players[0].pieces=[2,5,-1,-1];api.syncRoyalProtection(0);assert.strictEqual(st.royalPiece[0],null,'protection clears when no friendly piece occupies the square');
console.log('PASS: royal protection follows occupancy and clears when vacated');
// Completion is registered once and in the order players finish.
st.players[2].pieces=[111,111,111,111];st.finished.length=0;
assert.strictEqual(api.finishIfWon(2),true);assert.strictEqual(api.finishIfWon(2),false);assert.deepStrictEqual(Array.from(st.finished),[2]);
console.log('PASS: final placement is recorded once');
assert.throws(()=>api.resolveRoll(0),/بين 1 و6/);assert.throws(()=>api.resolveRoll(7),/بين 1 و6/);
console.log('PASS: invalid dice values are rejected');

// Forbidden Six Haven Entry Rule & Penalty across ALL 4 players / 4 victory lanes
for(let pi=0;pi<4;pi++){
  api.fresh({mode:'pass-play',passCount:4});
  const s=api.getState();
  // 97 + 6 = 103 (still on main track) must be allowed; 98..103 + 6 and 105 + 6 must be forbidden
  assert.strictEqual(api.isForbiddenSixHavenEntry(97,6),false,`player ${pi}: pos 97+6 stays on main track`);
  for(const pos of [98,99,100,101,102,103,105]){
    assert.strictEqual(api.isForbiddenSixHavenEntry(pos,6),true,`player ${pi}: pos ${pos}+6 enters safe haven and must be forbidden`);
    s.players[pi].pieces=[pos,-1,-1,-1];
    assert.strictEqual(api.moves(pi,6).some(m=>m.piece===0),false,`player ${pi}: moves() must exclude pos ${pos} on roll 6`);
    assert.strictEqual(api.forbiddenSixMoves(pi,6).some(m=>m.piece===0),true,`player ${pi}: forbiddenSixMoves() must flag pos ${pos} on roll 6`);
    for(const r of [1,2,3,4,5]){
      if(pos+r<=111){
        assert.strictEqual(api.isForbiddenSixHavenEntry(pos,r),false,`player ${pi}: roll ${r} from ${pos} must be allowed`);
        assert.strictEqual(api.moves(pi,r).some(m=>m.piece===0&&m.to===pos+r),true,`player ${pi}: roll ${r} from ${pos} must enter/advance safely`);
      }
    }
  }
  // Attempting forbidden 6 when another field piece is more advanced -> cancels move and returns most advanced field piece to base
  s.players[pi].pieces=[99,102,25,-1];
  api.setTurnForTest(pi);
  const res1=api.attemptPieceMove(pi,0,6);
  assert.strictEqual(res1.violated,true,`player ${pi}: attempting 99+6 must violate`);
  assert.strictEqual(res1.cancelled,true,`player ${pi}: attempting 99+6 must cancel`);
  assert.strictEqual(res1.penalizedPiece,1,`player ${pi}: most advanced field piece (102 at idx 1) must be returned`);
  assert.strictEqual(s.players[pi].pieces[0],99,`player ${pi}: violating piece must not enter victory lane`);
  assert.strictEqual(s.players[pi].pieces[1],-1,`player ${pi}: most advanced field piece must return to base`);
  assert.strictEqual(s.players[pi].pieces[2],25,`player ${pi}: less advanced piece must stay`);

  // Attempting forbidden 6 when no piece exists on main track -> cancels move without returning any piece
  api.fresh({mode:'pass-play',passCount:4});
  const s2=api.getState();
  s2.players[pi].pieces=[105,111,-1,-1];
  api.setTurnForTest(pi);
  const res2=api.attemptPieceMove(pi,0,6);
  assert.strictEqual(res2.violated,true);
  assert.strictEqual(res2.cancelled,true);
  assert.strictEqual(res2.penalizedPiece,null,`player ${pi}: no field piece -> no piece returned`);
  assert.deepStrictEqual(Array.from(s2.players[pi].pieces),[105,111,-1,-1]);
}
console.log('PASS: Forbidden Six rule & penalty verified across all 4 players and 4 victory lanes');
console.log('PASS: comprehensive rule checks complete');
