'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jp = s => '<span lang="ja">'+esc(s)+'</span>';
const storeKey = 'jinha-kanji-study:v1';
const steps = ['훈음','읽기','한자','원리'];
const day = 86400000;
let cards = [], byChar, decks = [], queue = [], current, phase = 0, total = 0, single = false, limit = 60;
let state = {version:1, order:'grade', deck:0, direction:'kr', seed:Math.floor(Math.random()*2147483646)+1, progress:{}};
function restore(obj) {
  if (!obj || obj.version !== 1 || !['grade','jlpt','random'].includes(obj.order) || !['kr','ja'].includes(obj.direction) ||
      !Number.isInteger(obj.deck) || obj.deck<0 || obj.deck>42 || !Number.isInteger(obj.seed) || obj.seed<1 || obj.seed>=2147483647 ||
      !obj.progress || Array.isArray(obj.progress) || typeof obj.progress!=='object') throw Error('진도 파일 형식을 확인해 주세요.');
  const progress = {};
  for (const [c,p] of Object.entries(obj.progress)) {
    if (!byChar.has(c) || !p || !Number.isInteger(p.box) || p.box<1 || p.box>5 || !Number.isSafeInteger(p.due) || p.due<0) throw Error('카드 진도 값이 올바르지 않습니다.');
    progress[c]={box:p.box,due:p.due};
  }
  return {version:1,order:obj.order,deck:obj.deck,direction:obj.direction,seed:obj.seed,progress};
}
function save() {
  try {localStorage.setItem(storeKey,JSON.stringify(state));}
  catch { $('status').textContent='이 브라우저에 진도를 저장할 수 없습니다. 진도 백업에서 JSON으로 내보내 주세요.'; }
}
function prepare() {
  const sorted=[...cards];
  if(state.order==='jlpt') sorted.sort((a,b)=>(b.old_jlpt??0)-(a.old_jlpt??0)||a.grade-b.grade);
  if(state.order==='random') {
    let s=state.seed;
    for(let i=sorted.length-1;i>0;i--){s=s*16807%2147483647; const j=Math.floor(s/2147483647*(i+1)); [sorted[i],sorted[j]]=[sorted[j],sorted[i]];}
  }
  decks=[];
  for(let i=0;i<sorted.length;i+=50) decks.push(sorted.slice(i,i+50));
  $('order').value=state.order; $('direction').value=state.direction;
  $('deck').replaceChildren(...decks.map((d,i)=>new Option('덱 '+String(i+1).padStart(2,'0')+' · '+d.length+'자',i)));
  $('deck').value=state.deck;
  begin();
}
function begin(practice=false) {
  single=false;
  const deck=decks[state.deck],now=Date.now();
  queue=deck.filter(c=>practice || !state.progress[c.char] || state.progress[c.char].due<=now);
  if(!practice) queue.sort((a,b)=>(state.progress[a.char]?.due??Infinity)-(state.progress[b.char]?.due??Infinity));
  total=queue.length; next();
}
function next(){ current=queue.shift();phase=0;render(); }
function showSearch(on) {
  $('search').hidden=!on; $('study').hidden=on;
  $('searchTab').classList.toggle('active',on); $('studyTab').classList.toggle('active',!on);
  $('title').textContent=on?'한자 검색':'한자 학습실';
  if(on){find();$('query').focus();}
}
function readings(d){
  const kun=d.kun.map(s=>{const [k,ok]=s.split('.');return esc(k)+(ok?'<u>'+esc(ok)+'</u>':'');}).join(' · ');
  return '<div class="reading"><b>음독</b>'+jp(d.on.join(' · ')||'—')+'</div><div class="reading"><b>훈독</b><span lang="ja">'+(kun||'—')+'</span>'+(d.kun.some(k=>k.includes('.'))?' <small>밑줄은 오쿠리가나</small>':'')+'</div><div class="words">'+d.examples.map(e=>'<span class="word" lang="ja">'+esc(e.word)+'<small>'+esc(e.reading)+'</small></span>').join('')+'</div>';
}
function glyph(d){
  return '<span class="glyph" lang="ja">'+esc(d.char)+'</span>'+(d.kr_traditional!==d.char?'<span class="traditional" lang="ko">'+esc(d.kr_traditional)+' <small>한국 정자</small></span>':'');
}
function details(d){
  const parts=d.components.map(p=>jp(p.char)+' '+esc(p.kr_hunum)).join(' + ');
  return '<p class="note"><b>부품</b>'+parts+'</p>'+
    (d.origin?'<p class="note"><b>어원</b>'+esc(d.origin)+' <a href="'+esc(d.origin_source)+'" target="_blank" rel="noopener">출처</a></p>':'')+
    '<p class="note"><b>암기 연상</b>'+esc(d.mnemonic)+'</p><p class="note"><b>쓸 때 주의</b>'+esc(d.caution)+'</p>';
}
function render(){
  const i=total-queue.length;
  $('deckLabel').textContent=single?'검색한 카드':'덱 '+String(state.deck+1).padStart(2,'0');
  $('counter').textContent=current?i+' / '+total:'학습 완료';
  $('meter').style.width=(current?(i-1)/total*100:100)+'%';
  $('learned').textContent=Object.keys(state.progress).length.toLocaleString()+' / 2,136';
  const flow=state.direction==='kr'?steps:['한자','읽기','훈음','원리'];
  $('steps').innerHTML=flow.map((s,i)=>i===phase && current?'<b>'+s+'</b>':'<span>'+s+'</span>').join('');
  const actions=$('actions');
  if(!current){
    const due=Math.min(...decks[state.deck].map(c=>state.progress[c.char]?.due??Infinity));
    $('cardBody').innerHTML='<h2>이번 학습을 마쳤어요</h2><p class="small">'+(single?'다른 글자도 찾아볼 수 있어요.':Number.isFinite(due)?'다음 복습 '+esc(new Date(due).toLocaleString('ko-KR')):'현재 덱을 다시 연습할 수 있어요.')+'</p>';
    actions.innerHTML='<button class="primary" id="again">'+(single?'검색으로 돌아가기':'현재 덱 전체 연습')+'</button>';
    $('again').onclick=()=>single?showSearch(true):begin(true); return;
  }
  const d=current, reverse=state.direction==='ja';
  const prompt=reverse?glyph(d):esc(d.kr_hunum);
  let body='<span class="hint">'+flow[phase]+'</span>';
  if(phase===0) body+='<h2 class="face">'+prompt+'</h2>';
  else{
    body+='<div class="small">'+(reverse?jp(d.char):esc(d.kr_hunum))+'</div>'+readings(d);
    if(phase>=2) body+=reverse?'<h2>'+esc(d.kr_hunum)+'</h2>'+ (d.kr_traditional!==d.char?'<p>한국 정자 '+esc(d.kr_traditional)+'</p>':''):'<div>'+glyph(d)+'</div>';
    if(phase===3) body+=details(d);
  }
  body+='<div class="meta"><span>'+(d.grade===8?'중학교 이상':d.grade+'학년')+'</span><span>'+(d.old_jlpt?'구 JLPT '+d.old_jlpt+'급':'구 JLPT 미분류')+'</span>'+(d.reviewed?'':'<span class="seal">검수 전</span>')+'</div>';
  $('cardBody').innerHTML=body;
  if(phase<3){actions.innerHTML='<button class="primary" id="reveal">'+flow[phase+1]+' 펼치기 <small>Space</small></button>';$('reveal').onclick=advance;}
  else {actions.innerHTML='<div class="grades"><button class="grade" data-grade="0">몰랐음</button><button class="grade" data-grade="1">애매함</button><button class="grade" data-grade="2">알았음</button></div><p class="swipe">스와이프　← 몰랐음　↑ 애매함　→ 알았음</p>';
    actions.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>grade(Number(b.dataset.grade)));}
}
function advance(){if(current && phase<3){phase++;render();}}
function grade(value){
  if(!current || phase!==3)return;
  const old=state.progress[current.char]?.box??0;
  const box=value===0?1:value===1?Math.max(1,old):Math.min(5,old+1);
  const delay=value===0?10*60000:value===1?day:[1,3,7,14,30][box-1]*day;
  state.progress[current.char]={box,due:Date.now()+delay};save();next();
}
function normalize(s){return s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[.\s-]/g,'');}
let index=[];
function find(){
  const q=normalize($('query').value);
  const hits=index.filter(x=>!q||x.terms.some(t=>t.includes(q)));
  $('found').textContent=hits.length.toLocaleString()+'자';
  $('results').innerHTML=hits.slice(0,limit).map(({card:d})=>'<button class="result" data-char="'+esc(d.char)+'"><b lang="ja">'+esc(d.char)+'</b>'+esc(d.kr_hunum)+'</button>').join('');
  $('more').hidden=limit>=hits.length;
}
function printDeck(){
  const deck=decks[state.deck], pages=[];
  for(let i=0;i<deck.length;i+=4)pages.push('<section class="sheet">'+deck.slice(i,i+4).map(d=>'<div class="fold"><div lang="ja">'+esc(d.char)+'</div><div><strong><u>'+esc(d.kr_hunum)+'</u></strong><p>'+jp([...d.on,...d.kun].join(' · '))+'</p><p>'+d.examples.map(e=>jp(e.word+' '+e.reading)).join(' / ')+'</p><p><b>부품</b> '+d.components.map(p=>jp(p.char)+' '+esc(p.kr_hunum)).join(' + ')+'</p></div></div>').join('')+'</section>');
  $('printout').innerHTML=pages.join('');
}
$('card').onclick=e=>{if(!e.target.closest('a'))advance();};
document.addEventListener('keydown',e=>{if(!e.repeat&&!$('study').hidden && current && e.code==='Space' && !e.target.closest('input,select,button,a,summary')){e.preventDefault();advance();}});
let touch;
$('study').addEventListener('touchstart',e=>{touch=(e.target.closest('#card,.swipe') && e.touches.length===1)?[e.touches[0].clientX,e.touches[0].clientY,phase]:null;},{passive:true});
$('study').addEventListener('touchend',e=>{if(!touch||touch[2]!==3)return;const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1];touch=null;
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)){e.preventDefault();grade(dx>0?2:0);}
  else if(dy < -65 && Math.abs(dx)<35){e.preventDefault();grade(1);}
},{passive:false});
$('studyTab').onclick=()=>showSearch(false);$('searchTab').onclick=()=>{limit=60;showSearch(true);};
$('query').oninput=()=>{limit=60;find();};$('more').onclick=()=>{limit+=60;find();};
$('results').onclick=e=>{const b=e.target.closest('[data-char]');if(!b)return;single=true;queue=[byChar.get(b.dataset.char)];total=1;showSearch(false);next();window.scrollTo(0,0);};
$('order').onchange=e=>{state.order=e.target.value;state.deck=0;if(state.order==='random')state.seed=Math.floor(Math.random()*2147483646)+1;save();prepare();};
$('deck').onchange=e=>{state.deck=Number(e.target.value);save();begin();};
$('direction').onchange=e=>{state.direction=e.target.value;phase=0;save();render();};
$('exportBtn').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='글자첩-진도.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('importBtn').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>1000000)throw Error('1MB 이하의 진도 파일을 선택해 주세요.');const restored=restore(JSON.parse(await f.text()));if(!confirm('현재 진도를 이 파일의 진도로 바꿀까요?'))return;state=restored;$('status').textContent='진도를 불러왔습니다.';save();prepare();}catch{$('status').textContent='진도 파일을 읽을 수 없습니다. 글자첩에서 내보낸 JSON을 확인해 주세요.';}finally{e.target.value='';}};
$('printBtn').onclick=()=>{printDeck();window.print();};window.addEventListener('beforeprint',()=>{if(decks.length)printDeck();});
async function init(){
  const response=await fetch('data/kanji.json');if(!response.ok)throw Error();
  cards=await response.json();byChar=new Map(cards.map(c=>[c.char,c]));$('status').textContent='';
  try{const saved=localStorage.getItem(storeKey);if(saved)state=restore(JSON.parse(saved));}catch{$('status').textContent='저장된 진도를 읽지 못했습니다. 기본 설정으로 시작합니다.';}
  index=cards.map(card=>({card,terms:[card.char,card.kr_traditional,card.kr_hunum,...card.on,...card.kun].map(normalize)}));
  prepare();showSearch(false);
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{$('status').textContent='오프라인 저장을 완료하지 못했습니다. 온라인에서 다시 열어 주세요.';});
}
init().catch(()=>{$('status').textContent='카드 데이터를 열지 못했습니다. 연결을 확인한 뒤 새로고침해 주세요.';});


