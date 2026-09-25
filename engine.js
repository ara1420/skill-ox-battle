(function (root) {
  'use strict';
  const other = p => p === 'O' ? 'X' : 'O';
  function create() { return { board:Array(25).fill(null), order:{O:[],X:[]}, skills:{O:{move:true,push:true,guard:true},X:{move:true,push:true,guard:true}}, turn:'O', guard:null, moves:0, winner:null, line:[], draw:false }; }
  function adjacent(a,b) { return Number.isInteger(a) && Number.isInteger(b) && a>=0 && b>=0 && a<25 && b<25 && Math.abs(Math.floor(a/5)-Math.floor(b/5))+Math.abs(a%5-b%5)===1; }
  function wins(board,p) { for(let i=0;i<25;i++) for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]) { const cells=[]; for(let k=0;k<4;k++){const r=Math.floor(i/5)+dr*k,c=i%5+dc*k;if(r<0||r>=5||c<0||c>=5)break;cells.push(r*5+c);} if(cells.length===4&&cells.every(c=>board[c]===p))return cells; } return []; }
  function act(state, action) {
    if(state.winner||state.draw)return {error:'対戦は終了しています。もう一度遊びましょう。'};
    const s=JSON.parse(JSON.stringify(state)), p=s.turn, enemy=other(p), {type,from,to}=action;
    if(!['place','move','push','guard'].includes(type))return {error:'操作を選んでください。'};
    if(type!=='place'&&!s.skills[p][type])return {error:'このスキルは使用済みです。'};
    let removed=null;
    if(type==='place') {
      if(!Number.isInteger(to)||to<0||to>=25||s.board[to])return {error:'空いているマスを選んでください。'};
      s.board[to]=p;s.order[p].push(to);
      if(s.order[p].length>6){removed=s.order[p].shift();s.board[removed]=null;}
    } else if(type==='guard') {
      if(s.board[from]!==p)return {error:'自分の駒を選んでください。'};
      s.guard={owner:p,cell:from};s.skills[p].guard=false;
    } else {
      const owner=type==='move'?p:enemy;
      if(s.board[from]!==owner)return {error:type==='move'?'自分の駒を選んでください。':'相手の駒を選んでください。'};
      if(type==='push'&&s.guard?.cell===from&&s.guard.owner===enemy)return {error:'この駒は防御されています。'};
      if(!adjacent(from,to)||s.board[to])return {error:'上下左右の空きマスを選んでください。'};
      s.board[to]=owner;s.board[from]=null;s.order[owner]=s.order[owner].map(c=>c===from?to:c);s.skills[p][type]=false;
    }
    if(s.guard&&s.guard.owner!==p)s.guard=null;
    s.moves++;
    for(const owner of [p,enemy]){const line=wins(s.board,owner);if(line.length){s.winner=owner;s.line=line;break;}}
    if(!s.winner&&s.moves>=100)s.draw=true;
    if(!s.winner&&!s.draw)s.turn=enemy;
    return {state:s,removed};
  }
  const api={create,act,wins,adjacent,other};root.SkillGame=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
