const assert=require('node:assert/strict'),G=require('./engine.js');
let s=G.create();for(const i of [0,5,1,6,2,7,3]){const r=G.act(s,{type:'place',to:i});assert.ok(r.state);s=r.state;}assert.equal(s.winner,'O');assert.equal(s.moves,7);
assert.equal(G.adjacent(4,5),false);assert.equal(G.adjacent(4,9),true);
s=G.create();s.board[0]='O';s.order.O=[0];let r=G.act(s,{type:'guard',from:0});assert.equal(r.state.guard.cell,0);s=r.state;assert.match(G.act(s,{type:'push',from:0,to:1}).error,/防御/);r=G.act(s,{type:'place',to:5});assert.equal(r.state.guard,null);
s=G.create();s.order.O=[0,1,2,10,14,20];s.order.O.forEach(i=>s.board[i]='O');r=G.act(s,{type:'place',to:3});assert.equal(r.removed,0);assert.equal(r.state.winner,null);assert.equal(r.state.board[0],null);assert.equal(r.state.order.O.length,6);
s=G.create();s.order.O=[0,10];s.board[0]=s.board[10]='O';r=G.act(s,{type:'move',from:0,to:1});assert.deepEqual(r.state.order.O,[1,10]);assert.equal(r.state.skills.O.move,false);assert.equal(s.board[0],'O');
s=G.create();s.order.X=[0,1,2,8];s.order.X.forEach(i=>s.board[i]='X');r=G.act(s,{type:'push',from:8,to:3});assert.equal(r.state.winner,'X');
s=G.create();s.moves=99;r=G.act(s,{type:'place',to:0});assert.equal(r.state.draw,true);
assert.equal(G.wins(Array(25).fill(null),'O').length,0);console.log('PASS: victory, adjacency, guard expiry, protected push, removal before victory, move age, opponent victory, draw, immutable state');
