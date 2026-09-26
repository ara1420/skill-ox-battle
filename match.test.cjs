const assert=require('node:assert/strict'),G=require('./engine.js'),M=require('./match.js');
let m=M.create(),s=M.round(m);assert.equal(s.turn,'O');assert.equal(M.next(m,s),null);
for(const i of [0,5,1,6,2,7,3])s=G.act(s,{type:'place',to:i}).state;
assert.deepEqual(M.summary(m,s).score,{O:1,X:0});assert.deepEqual(M.summary(m,s).score,{O:1,X:0});
assert.deepEqual(M.summary(m,G.create()).score,{O:0,X:0}); // undo winning move removes provisional point
let next=M.next(m,s);m=next.match;s=next.state;assert.equal(s.turn,'X');assert.equal(s.moves,0);assert.ok(s.skills.O.push);
s.draw=true;next=M.next(m,s);assert.deepEqual(M.summary(next.match,next.state).score,{O:1,X:0});assert.equal(next.state.turn,'O');
m=next.match;s=next.state;s.winner='X';next=M.next(m,s);m=next.match;s=next.state;assert.deepEqual(M.summary(m,s).score,{O:1,X:1});
s.winner='O';assert.equal(M.summary(m,s).champion,'O');assert.equal(M.next(m,s),null);
assert.equal(M.round(M.create('X')).turn,'X');console.log('PASS: alternating starters, 2 wins, draw replay, no double counting, undo scoring, round reset');
