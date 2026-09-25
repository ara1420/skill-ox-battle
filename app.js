'use strict';
const G=SkillGame,$=id=>document.getElementById(id);
let state=G.create(),history=[],mode='place',selected=null,message='○が先攻です。空いているマスに駒を置いてみましょう。',error=false;
const symbol=p=>p==='O'?'○':'×';
const names={place:'配置',move:'移動',push:'押し出し',guard:'防御'};
function render(){
 const ended=state.winner||state.draw;
 $('turn').textContent=state.winner?`${symbol(state.winner)} の勝利！`:state.draw?'引き分け':`${symbol(state.turn)} のターン`;
 $('counter').textContent=`${String(state.moves).padStart(2,'0')} / 100 手`;
 for(const p of ['O','X']){$('player-'+p).classList.toggle('active',!ended&&state.turn===p);$('count-'+p).textContent=`盤面 ${state.order[p].length} / 6 個`;}
 $('board').replaceChildren();
 state.board.forEach((p,i)=>{const b=document.createElement('button');b.className='cell'+(p?' '+p:'');b.type='button';b.textContent=p?symbol(p):'';b.setAttribute('aria-label',`${Math.floor(i/5)+1}行${i%5+1}列 ${p?symbol(p):'空き'}`);b.disabled=!!ended;
 if(p){const age=document.createElement('span');age.className='age';age.textContent=state.order[p].indexOf(i)+1;b.append(age);if(state.order[p].length===6&&state.order[p][0]===i){b.classList.add('oldest');b.setAttribute('aria-label',b.getAttribute('aria-label')+' 次の配置で消える駒');}}
 if(state.guard?.cell===i)b.classList.add('guarded');if(i===selected)b.classList.add('selected');if(selected!==null&&!p&&G.adjacent(selected,i)&&['move','push'].includes(mode))b.classList.add('target');if(state.line.includes(i))b.classList.add('win');b.addEventListener('click',()=>cell(i));$('board').append(b);});
 document.querySelectorAll('[data-mode]').forEach(b=>{const m=b.dataset.mode;b.disabled=!!ended||(m!=='place'&&!state.skills[state.turn][m]);b.classList.toggle('active',mode===m);b.setAttribute('aria-pressed',String(mode===m));b.querySelector('em').textContent=m==='place'?'通常':state.skills[state.turn][m]?'残り1回':'使用済';});
 $('message').textContent=message;$('message').classList.toggle('error',error);
 $('instruction').textContent=ended?'「最初から」で、もう一度対戦できます。':mode==='place'?'空いているマスを選んでください。':mode==='guard'?'守りたい自分の駒を選んでください。':selected!==null?'色の付いた移動先を選んでください。':mode==='move'?'動かす自分の駒を選んでください。':'押し出す相手の駒を選んでください。';
 $('cancel').hidden=mode==='place'||!!ended;$('undo').disabled=!history.length;
}
function cell(i){
 if(['move','push'].includes(mode)){const owner=mode==='move'?state.turn:G.other(state.turn);if(state.board[i]===owner){if(mode==='push'&&state.guard?.cell===i){message='この駒は防御されています。別の駒を選んでください。';error=true;}else{selected=i;message='上下左右の空きマスへ動かせます。';error=false;}render();return;}if(selected===null){message='まず動かす駒を選んでください。';error=true;render();return;}}
 const p=state.turn,result=G.act(state,{type:mode,from:mode==='guard'?i:selected,to:i});
 if(result.error){message=result.error;error=true;render();return;}
 history.push(JSON.parse(JSON.stringify(state)));state=result.state;message=`${symbol(p)} が${names[mode]}しました。`;
 if(result.removed!==null)message+=' 一番古い駒が消えました。';
 if(state.winner)message=`${symbol(state.winner)} が4個そろえました！おめでとうございます。`;if(state.draw)message='100手に到達したため引き分けです。';
 mode='place';selected=null;error=false;render();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;selected=null;error=false;message=mode==='place'?'通常の配置を選びました。':`${names[mode]}を選びました。対象を選ぶまでは消費しません。`;render();}));
$('cancel').onclick=()=>{mode='place';selected=null;message='スキル選択をキャンセルしました。';error=false;render();};
$('undo').onclick=()=>{if(!history.length)return;state=history.pop();mode='place';selected=null;message='直前の1手を戻しました。';error=false;render();};
$('restart').onclick=()=>{if(state.moves&&!confirm('現在の対戦をリセットしますか？'))return;state=G.create();history=[];mode='place';selected=null;message='新しい対戦です。○から始めましょう。';error=false;render();};
$('help').onclick=()=>$('rules').showModal();$('close-help').onclick=()=>$('rules').close();
render();
