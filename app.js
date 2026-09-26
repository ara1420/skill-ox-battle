'use strict';
const G=SkillGame,$=id=>document.getElementById(id);
const M=SkillMatch;
let match=M.create(),soundEnabled=false,audioContext=null,lastEffect=null;
let state=G.create(),history=[],mode='place',selected=null,message='○が先攻です。空いているマスに駒を置いてみましょう。',error=false;
const symbol=p=>p==='O'?'○':'×';
const names={place:'配置',move:'移動',push:'押し出し',guard:'防御'};
function render(){
 const ended=state.winner||state.draw;
 const series=M.summary(match,state);
 $('series-label').textContent=`第${match.results.length+1}試合 · 2勝先取`;
 $('score').textContent=`○ ${series.score.O} — ${series.score.X} ×`;
 $('series-status').textContent=series.champion?`${symbol(series.champion)} が総合優勝！`:series.score.O===1&&series.score.X===1?'最終決戦！ 次に勝った側が優勝':series.score.O===1||series.score.X===1?`${series.score.O===1?'○':'×'} が優勝に王手`:'試合ごとに先攻交代';
 $('result').hidden=!ended;
 $('result').classList.toggle('champion',!!series.champion);
 $('result-title').textContent=series.champion?`${symbol(series.champion)} の総合優勝！`:state.winner?`${symbol(state.winner)} がこの試合に勝利！`:'この試合は引き分け';
 $('result-detail').textContent=series.champion?'2勝達成！もう一度、勝負しよう。':state.draw?'得点はそのまま。先攻を交代して再戦します。':'次の試合は先攻交代。スキルもすべて回復します。';
 $('next-round').textContent=series.champion?'新しい3本勝負':'次の試合へ';
 $('turn').textContent=state.winner?`${symbol(state.winner)} の勝利！`:state.draw?'引き分け':`${symbol(state.turn)} のターン`;
 $('counter').textContent=`${String(state.moves).padStart(2,'0')} / 100 手`;
 for(const p of ['O','X']){$('player-'+p).classList.toggle('active',!ended&&state.turn===p);$('count-'+p).textContent=`盤面 ${state.order[p].length} / 6 個`;}
 $('board').replaceChildren();
 state.board.forEach((p,i)=>{const b=document.createElement('button');b.className='cell'+(p?' '+p:'');b.type='button';b.textContent=p?symbol(p):'';b.setAttribute('aria-label',`${Math.floor(i/5)+1}行${i%5+1}列 ${p?symbol(p):'空き'}`);b.disabled=!!ended;
 if(p){const age=document.createElement('span');age.className='age';age.textContent=state.order[p].indexOf(i)+1;b.append(age);if(state.order[p].length===6&&state.order[p][0]===i){b.classList.add('oldest');b.setAttribute('aria-label',b.getAttribute('aria-label')+' 次の配置で消える駒');}}
 if(state.guard?.cell===i)b.classList.add('guarded');if(i===selected)b.classList.add('selected');if(selected!==null&&!p&&G.adjacent(selected,i)&&['move','push'].includes(mode))b.classList.add('target');if(state.line.includes(i))b.classList.add('win');b.addEventListener('click',()=>cell(i));$('board').append(b);});
 if(lastEffect){const e=lastEffect;const target=$('board').children[e.cell];if(target)target.classList.add(e.type==='guard'?'shield-pop':'piece-pop');if(e.removed!==null&&e.removed!==undefined)$('board').children[e.removed].classList.add('vanish');lastEffect=null;}
 document.querySelectorAll('[data-mode]').forEach(b=>{const m=b.dataset.mode;b.disabled=!!ended||(m!=='place'&&!state.skills[state.turn][m]);b.classList.toggle('active',mode===m);b.setAttribute('aria-pressed',String(mode===m));b.querySelector('em').textContent=m==='place'?'通常':state.skills[state.turn][m]?'残り1回':'使用済';});
 $('message').textContent=message;$('message').classList.toggle('error',error);
 $('instruction').textContent=ended?'盤面の下のボタンから次へ進めます。':mode==='place'?'空いているマスを選んでください。':mode==='guard'?'守りたい自分の駒を選んでください。':selected!==null?'色の付いた移動先を選んでください。':mode==='move'?'動かす自分の駒を選んでください。':'押し出す相手の駒を選んでください。';
 $('cancel').hidden=mode==='place'||!!ended;$('undo').disabled=!history.length;
}
function cell(i){
 if(state.winner||state.draw)return;
 if(['move','push'].includes(mode)){const owner=mode==='move'?state.turn:G.other(state.turn);if(state.board[i]===owner){if(mode==='push'&&state.guard?.cell===i){message='この駒は防御されています。別の駒を選んでください。';error=true;}else{selected=i;message='上下左右の空きマスへ動かせます。';error=false;}render();return;}if(selected===null){message='まず動かす駒を選んでください。';error=true;render();return;}}
 const p=state.turn,result=G.act(state,{type:mode,from:mode==='guard'?i:selected,to:i});
 if(result.error){message=result.error;error=true;render();return;}
 lastEffect={type:mode,cell:i,removed:result.removed};
 playSound(result.state.winner?'win':mode);
 history.push(JSON.parse(JSON.stringify(state)));state=result.state;message=`${symbol(p)} が${names[mode]}しました。`;
 if(result.removed!==null)message+=' 一番古い駒が消えました。';
 if(state.winner)message=`${symbol(state.winner)} が4個そろえました！おめでとうございます。`;if(state.draw)message='100手に到達したため引き分けです。';
 mode='place';selected=null;error=false;render();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;selected=null;error=false;message=mode==='place'?'通常の配置を選びました。':`${names[mode]}を選びました。対象を選ぶまでは消費しません。`;render();}));
$('cancel').onclick=()=>{mode='place';selected=null;message='スキル選択をキャンセルしました。';error=false;render();};
$('undo').onclick=()=>{if(!history.length)return;state=history.pop();mode='place';selected=null;message='直前の1手を戻しました。';error=false;render();};
function resetSeries(){match=M.create(G.other(match.starter));state=M.round(match);history=[];mode='place';selected=null;lastEffect=null;message=`新しい3本勝負です。今回は${symbol(state.turn)}が先攻！`;error=false;render();}
$('restart').onclick=()=>{if((state.moves||match.results.length)&&!confirm('勝ち数を含めて3本勝負をリセットしますか？'))return;resetSeries();};
$('next-round').onclick=()=>{if(M.summary(match,state).champion){resetSeries();}else{const next=M.next(match,state);if(!next)return;match=next.match;state=next.state;history=[];mode='place';selected=null;lastEffect=null;error=false;message=`第${match.results.length+1}試合、${symbol(state.turn)}が先攻です。`;render();} $('board').querySelector('button').focus();};
function playSound(type){if(!soundEnabled)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audioContext??=new A();const ctx=audioContext;const schedule=()=>{if(!soundEnabled)return;const tones=type==='win'?[523,659,784,1047]:type==='push'?[330,220]:type==='move'?[440,660]:type==='guard'?[660,880]:[440];tones.forEach((hz,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.10;osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.07,t+.01);gain.gain.exponentialRampToValueAtTime(.001,t+.16);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.18);osc.onended=()=>{osc.disconnect();gain.disconnect();};});};if(ctx.state==='suspended')ctx.resume().then(schedule).catch(()=>{});else schedule();}catch{/* Sound must never interrupt play. */}}
$('sound').onclick=()=>{soundEnabled=!soundEnabled;$('sound').textContent=`効果音 ${soundEnabled?'ON':'OFF'}`;$('sound').setAttribute('aria-pressed',String(soundEnabled));if(soundEnabled)playSound('guard');else if(audioContext)audioContext.suspend().catch(()=>{});};
$('help').onclick=()=>$('rules').showModal();$('close-help').onclick=()=>$('rules').close();
render();
