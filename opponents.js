'use strict';
// Both peers run the same engine; only legal, in-sequence actions are accepted.
let opponent='local',mySide='O',peer=null,connection=null,ready=false,cpuTimer=null,connectionAttempt=0;
const baseRender=render,baseCell=cell,baseNext=$('next-round').onclick,baseReset=$('restart').onclick;
const panel=document.createElement('section');panel.className='opponents';
panel.innerHTML='<label>対戦モード <select id="opponent"><option value="local">同じ端末で2人</option><option value="cpu">CPU対戦</option><option value="online">オンライン対戦（試験版）</option></select></label> <label id="cpu-options">CPUの強さ <select id="cpu-level"><option value="1">やさしい</option><option value="2" selected>ふつう</option></select></label><div id="online-options" hidden><label>合言葉 <input id="room-code" placeholder="例：ねこ22" autocomplete="off" autocapitalize="off" spellcheck="false"></label> <button id="host-room">部屋を作る</button> <button id="join-room">参加する</button><button id="leave-room" hidden>退出する</button><p>2人で同じ合言葉（1〜16文字）を入力し、○が部屋を作ってから×が参加します。合言葉を知っている人は参加できるので、普段のパスワードは使わないでください。</p></div><p id="opponent-status" role="status"></p>';
document.querySelector('.series').before(panel);
function statusText(t){$('opponent-status').textContent=t;}
function canPlay(){return opponent==='local'||(opponent==='cpu'?state.turn==='O':ready&&state.turn===mySide);}
function fresh(){clearTimeout(cpuTimer);cpuTimer=null;match=M.create();state=M.round(match);history=[];mode='place';selected=null;lastEffect=null;error=false;message='新しい対戦を開始します。';render();}
render=function(){baseRender();if(!canPlay()){$('board').querySelectorAll('button').forEach(b=>b.disabled=true);document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=true);}
 $('undo').disabled=opponent==='online'||!history.length;$('restart').disabled=opponent==='online';$('next-round').disabled=opponent==='online'&&(!ready||mySide!=='O');
 if(opponent==='cpu'&&state.turn==='X'&&!state.winner&&!state.draw&&!cpuTimer){statusText('CPUが考えています…');cpuTimer=setTimeout(()=>{cpuTimer=null;if(opponent!=='cpu'||state.turn!=='X')return;const a=SkillCPU.choose(state,Math.random,Number($('cpu-level').value),[]);if(a)applyAction(a);statusText('あなたは○、CPUは×です。');},350);}
};
function applyAction(a){const result=G.act(state,a);if(result.error)return false;history.push(JSON.parse(JSON.stringify(state)));state=result.state;lastEffect={type:a.type,cell:a.to??a.from,removed:result.removed};mode='place';selected=null;error=false;message=state.winner?`${symbol(state.winner)} の勝利！`:`${names[a.type]}しました。`;playSound(state.winner?'win':a.type);render();return true;}
cell=function(i){if(!canPlay())return;const before=state.moves,a={type:mode,from:mode==='guard'?i:selected,to:i};baseCell(i);if(opponent==='online'&&state.moves!==before)connection.send({kind:'action',round:match.results.length,moves:before,action:a});};
$('undo').onclick=()=>{if(opponent==='online'||!history.length)return;clearTimeout(cpuTimer);cpuTimer=null;state=history.pop();if(opponent==='cpu'&&state.turn==='X'&&history.length)state=history.pop();mode='place';selected=null;render();};
$('next-round').onclick=()=>{if(opponent==='online'){if(!ready||mySide!=='O')return;connection.send({kind:'next',round:match.results.length,moves:state.moves});}baseNext();};
$('restart').onclick=()=>{if(opponent!=='online'){clearTimeout(cpuTimer);cpuTimer=null;baseReset();render();}};
function disconnect(){roomBusy(false);connectionAttempt++;ready=false;const oldConnection=connection,oldPeer=peer;connection=null;peer=null;oldConnection?.close();oldPeer?.destroy();}
$('opponent').onchange=()=>{disconnect();opponent=$('opponent').value;$('cpu-options').hidden=opponent!=='cpu';$('online-options').hidden=opponent!=='online';statusText(opponent==='cpu'?'あなたは○、CPUは×です。':opponent==='online'?'友達と合言葉を決めてください。':'同じ端末で交互に操作します。');fresh();};
async function loadPeer(){if(window.Peer)return;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';s.onload=resolve;s.onerror=()=>reject(Error('通信ライブラリを読み込めませんでした。'));document.head.append(s);});}
function bind(c,host){connection=c;c.on('open',()=>{if(connection!==c)return;clearTimeout(timer);ready=true;fresh();statusText(`接続しました。あなたは${symbol(mySide)}です。次の試合へ進めるのは部屋の作成者です。`);});c.on('data',d=>{if(!ready||connection!==c||!d||d.round!==match.results.length||d.moves!==state.moves)return;if(d.kind==='action'&&state.turn!==mySide&&d.action&&typeof d.action==='object'){try{applyAction(d.action);}catch{statusText('不正な操作を受信しました。');}}else if(d.kind==='next'&&!host&&(state.winner||state.draw))baseNext();});c.on('close',()=>{if(connection!==c)return;endRoom('相手との接続が切れました。部屋を作り直してください。');});c.on('error',()=>{if(connection!==c)return;endRoom('通信に失敗しました。部屋を作り直してください。');});}

let timer;
function roomBusy(active){
  clearTimeout(timer);
  $('room-code').disabled=active;
  $('host-room').hidden=$('join-room').hidden=active;
  $('leave-room').hidden=!active;
}
function endRoom(reason){
  disconnect();
  statusText(reason);
  render();
}
async function connect(host){
  const word=$('room-code').value.normalize('NFKC').trim().toLowerCase();
  if(!word||Array.from(word).length>16)return statusText('合言葉は1〜16文字で入力してください。');
  disconnect();
  const attempt=connectionAttempt;
  roomBusy(true);
  fresh();
  statusText('接続を準備しています…');
  timer=setTimeout(()=>endRoom('接続がタイムアウトしました。もう一度お試しください。'),20000);
  try{
    await loadPeer();
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(word));
    const id='skillox-v1-'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    if(attempt!==connectionAttempt||opponent!=='online')return;
    mySide=host?'O':'X';
    const current=peer=host?new Peer(id):new Peer();
    current.on('error',e=>{
      if(peer!==current)return;
      endRoom(e.type==='unavailable-id'?'この合言葉は使用中です。別の合言葉で作成してください。':
        e.type==='peer-unavailable'?'部屋が見つかりません。合言葉と、相手が部屋を作ったか確認してください。':
        '接続できませんでした。通信環境を確認してください。');
    });
    current.on('open',()=>{
      if(peer!==current)return;
      if(host){
        clearTimeout(timer);
        statusText('部屋を作りました。同じ合言葉で友達が参加するのを待っています。');
      }else bind(current.connect(id,{reliable:true}),false);
    });
    current.on('connection',c=>{
      if(peer!==current||!host||connection){c.on('open',()=>c.close());return;}
      bind(c,true);
    });
  }catch(e){if(attempt===connectionAttempt)endRoom('接続を準備できませんでした。通信環境を確認してください。');}
}
$('host-room').onclick=()=>connect(true);
$('join-room').onclick=()=>connect(false);
$('leave-room').onclick=()=>endRoom('退出しました。新しい部屋を作成・参加できます。');
$('cpu-options').hidden=true;render();
