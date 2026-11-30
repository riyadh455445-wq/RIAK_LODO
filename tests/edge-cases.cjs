const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const {makeHarness}=require('./mock-dom.cjs');
const {els,ctx}=makeHarness();vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','game.js'),'utf8'),ctx);const api=ctx.window.RIAKLudoRules;
const wait=()=>Promise.resolve().then(()=>Promise.resolve());
(async()=>{
 let st=api.getState();st.players[0].pieces=[1,-1,-1,-1];st.players[1].pieces=[79,-1,-1,-1];assert.strictEqual(api.captureAt(0,1),true);assert.strictEqual(st.players[1].pieces[0],-1);console.log('PASS: capture returns opponent piece to base');
 st.players[1].pieces=[79,-1,-1,-1];st.royalCell[1]=1;st.royalPiece[1]=0;assert.strictEqual(api.captureAt(0,1),false);console.log('PASS: royal-protected piece cannot be captured');
 const freezeMsg=api.freezePenalty(1);assert.strictEqual(st.players[1].frozen,false);assert.strictEqual(st.royalCell[1],null);console.log('PASS: royal reward consumed instead of freeze:',freezeMsg);
 st.players[0].pieces=[2,4,-1,-1];st.players[1].pieces=[81,-1,-1,-1];st.players[0].frozen=true;assert.strictEqual(api.hasCaptureOpportunity(0,1),true);assert.strictEqual(api.unfreezeAllowed(0,1),true);console.log('PASS: frozen player can thaw when capture opportunity exists');
 api.setTurnForTest(2);st.players[2].pieces=[-1,-1,-1,-1];st.players[2].frozen=true;st.finished=[];st.sixStreak=[0,0,0,0];api.resolveRoll(6);await wait();assert.strictEqual(st.players[2].pieces.some(x=>x>=0),true);assert.strictEqual(st.players[2].frozen,false);console.log('PASS: six releases frozen player with all pieces in base');
 api.setTurnForTest(3);st.players[3].pieces=[5,-1,-1,-1];st.players[3].frozen=true;st.finished=[];st.sixStreak=[0,0,0,0];api.resolveRoll(2);await wait();assert.strictEqual(st.players[3].frozen,false);assert.notStrictEqual(st.players[3].pieces[0],5);console.log('PASS: frozen player with one active piece can resume movement');
 console.log('PASS: edge-case tests complete');
})().catch(e=>{console.error(e);process.exit(1)});
