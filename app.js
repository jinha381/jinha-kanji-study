'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storeKey = 'jinha-kanji-study:v1';
const DAY = 86400000, LEVELS = [5,4,3,2,1];
const cards = window.CARDS || [];
const byChar = new Map(cards.map(c => [c.char, c]));
let state = {version:2, open:false, shuffle:0, range:'all', at:{}, progress:{}};
const CHUNK = 20;                   // 아래 글자 줄에 한 번에 보여 줄 장수
let deck = null, list = [], pos = 0, flipped = false, mode = 'card', limit = 60;

/* ---------- 진도 ---------- */
function restore(obj) {
  const bad = () => { throw Error('진도 파일 형식을 확인해 주세요.'); };
  if (!obj || ![1,2].includes(obj.version) || !obj.progress || typeof obj.progress !== 'object' || Array.isArray(obj.progress)) bad();
  const progress = {};
  for (const [c,p] of Object.entries(obj.progress)) {
    if (!byChar.has(c) || !p || !Number.isInteger(p.box) || p.box<1 || p.box>5 || !Number.isSafeInteger(p.due) || p.due<0) bad();
    progress[c] = {box:p.box, due:p.due, ok: obj.version===1 ? p.box>1 : !!p.ok};
  }
const at = {};
  for (const l of LEVELS) if (byChar.has(obj.at?.[l])) at[l] = obj.at[l];
  return {version:2, open:!!obj.open, shuffle:Number.isInteger(obj.shuffle)&&obj.shuffle>0?obj.shuffle:0, range:['all','new','due'].includes(obj.range)?obj.range:'all', at, progress};
}
function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); }
  catch { $('status').textContent = '이 브라우저에 진도를 저장할 수 없어요. 진도를 파일로 내보내 주세요.'; }
}
// 픽셀 스티커 (scripts/stickers.py 가 그린다)
const px = (name, cls='') => '<img class="px '+cls+'" src="assets/px/'+name+'.png" alt="">';
const OK = px('heart-s','mark'), NO = px('broken-s','mark');
const CHARM = {5:'heart-s', 4:'ribbon', 3:'cat', 2:'bunny', 1:'crown'};
const known = c => !!state.progress[c.char]?.ok;
const isDue = c => (state.progress[c.char]?.due ?? Infinity) <= Date.now();
function mark(card, ok) {
  const old = state.progress[card.char]?.box ?? 0;
  const box = ok ? Math.min(5, old+1) : 1;
  state.progress[card.char] = {box, ok, due: Date.now() + (ok ? [1,3,7,14,30][box-1]*DAY : 10*60000)};
  save();
}

/* ---------- 급수별 덱 ---------- */
const ofLevel = l => cards.filter(c => c.jlpt===l);   // 자료가 쉬운 학년부터 정렬돼 있다
function shuffled(a, seed) {
  a = [...a];
  for (let i=a.length-1;i>0;i--) { seed = seed*16807%2147483647; const j = Math.floor(seed/2147483647*(i+1)); [a[i],a[j]] = [a[j],a[i]]; }
  return a;
}
function showHome() {
  $('levels').innerHTML = LEVELS.map(l => {
    const g = ofLevel(l), k = g.filter(known).length, d = g.filter(isDue).length;
    return '<a class="level" data-l="'+l+'" href="#N'+l+'">'+px(CHARM[l])+'<b>N'+l+'</b><span class="gauge"><i style="width:'+k/g.length*100+'%"></i></span>'+
      '<span class="tcount">'+k.toLocaleString()+' / '+g.length.toLocaleString()+'</span><span class="due">'+(d?'복습 '+d+'장':state.at[l]?'이어서 하기':'시작하기')+'</span></a>';
  }).join('');
}

/* ---------- 카드 내용 ---------- */
const families = new Map();
for (const c of cards) for (const p of c.parts) if (p[2]==='s'||p[2]==='n') {
  if (!families.has(p[0])) families.set(p[0], []);
  families.get(p[0]).push(c);
}
const ROLE = {r:'뜻', s:'소리', n:'비슷한 소리'};
function equation(c) {
  if (!c.parts.length) return '';
  return '<div class="eq">'+c.parts.map(([g,name,role]) =>
    '<span class="part '+(role?'r-'+role:'')+'">'+(g?'<b class="cell" lang="ja">'+esc(g)+'</b>':'<b class="cell blank">?</b>')+(role?'<em>'+ROLE[role]+'</em>':'')+'<small>'+esc(name)+'</small></span>').join('<span class="op">+</span>')+'</div>';
}
function family(c) {
  const p = c.parts.find(p => p[2]==='s'||p[2]==='n'); if (!p) return '';
  const g = families.get(p[0]).filter(x => x!==c).sort((a,b)=>b.jlpt-a.jlpt).slice(0,8);
  if (!g.length) return '';
  return '<div class="family"><h3><span lang="ja">'+esc(p[0])+'</span> 소리 가족</h3>'+g.map(x=>'<span><b lang="ja">'+esc(x.char)+'</b>'+esc(x.kr_hunum)+'</span>').join('')+'</div>';
}
function kun(c, max=6) {
  return [...new Set(c.kun.map(s => s.replace(/-/g,'')))].slice(0,max).map(s => { const [k,o]=s.split('.'); return '<span class="nb">'+esc(k)+(o?'<i>'+esc(o)+'</i>':'')+'</span>'; }).join(', ') || '없음';
}
const trad = c => c.kr_traditional!==c.char ? '<span class="trad">정자 <b>'+esc(c.kr_traditional)+'</b></span>' : '';
const face = c => '<div class="cell front" lang="ja">'+esc(c.char)+'</div>';
const ruby = ([w,m]) => '<div class="word"><span lang="ja">'+w.map(([b,r]) => r ? '<ruby>'+esc(b)+'<rt>'+esc(r)+'</rt></ruby>' : esc(b)).join('')+'</span><small>'+esc(m)+'</small></div>';
// 뒷면: 읽는 법이 먼저 보이고, 카드 안에서 내리면 원리가 나온다
function backside(c) {
  const why = equation(c)+(c.story?'<p class="story">'+esc(c.story)+'</p>':'')+family(c);
  return '<div class="pane"><section class="reading"><div class="top"><div class="cell glyph" lang="ja">'+esc(c.char)+'</div>'+
    '<div class="info"><h2>'+esc(c.kr_hunum)+'</h2><dl class="readings"><dt>음독</dt><dd lang="ja">'+(esc(c.on.join(', '))||'없음')+'</dd><dt>훈독</dt><dd lang="ja">'+kun(c)+'</dd></dl></div></div>'+
    '<div class="words">'+c.examples.map(ruby).join('')+'</div></section>'+
    '<section class="why"><button class="more">원리 <span aria-hidden="true">↓</span></button>'+(why||'<p class="whole">나누지 않고 통째로 외우는 글자</p>')+'</section></div>';
}

/* ---------- 카드 넘기기 ---------- */
function openLevel(l) {
  const all = ofLevel(l);
  let g = state.range==='new' ? all.filter(c=>!known(c)) : state.range==='due' ? all.filter(isDue) : all;
  if (state.shuffle) g = shuffled(g, state.shuffle);
  openDeck({level:l, cards:g}, px(CHARM[l])+'N'+l);
  pos = Math.max(0, list.findIndex(c => c.char===state.at[l]));   // 지난번에 보던 카드부터
  setMode(mode);
}
function openDeck(d, title) {
  deck = d; list = [...d.cards]; pos = 0; flipped = state.open;
  $('deckTitle').innerHTML = title; $('open').checked = state.open; $('shuffle').checked = !!state.shuffle; $('range').value = state.range;
  for (const id of ['rangeBox','shuffleBox']) $(id).hidden = !d.level;
}
function setMode(m) {
  mode = m; const t = m==='table';
  $('player').hidden = t; $('table').hidden = !t;
  $('cardMode').setAttribute('aria-pressed', !t); $('tableMode').setAttribute('aria-pressed', t);
  if (t) { renderTable(); $('printBtn').textContent='표 인쇄'; $('printBtn').hidden=false; } else render();
}
function render(dir) {
  const done = pos >= list.length, c = list[pos], el = $('card');
  $('counter').textContent = done ? '끝' : (pos+1).toLocaleString()+' / '+list.length.toLocaleString();
  if (deck.level) { if (done) delete state.at[deck.level]; else state.at[deck.level] = c.char; save(); }
  el.className = done ? 'done' : flipped ? 'back' : 'front-side';
  $('prev').disabled = pos===0; $('next').disabled = done;
  if (done) {
    const seen = x => state.progress[x.char], n = list.length, no = list.filter(x => seen(x) && !known(x)), yes = list.filter(known).length;
    const l = deck.level, nxt = l>1 ? l-1 : 0, all = n>0 && yes===n;
    el.innerHTML = !n
      ? '<div class="clear">'+px('bunny')+'<h2>'+(state.range==='due'?'지금 복습할 카드가 없어요':'이 급수를 전부 외웠어요!')+'</h2></div><div class="after"><button class="plain" id="again">전체 카드 보기</button></div>'
      : '<div class="clear">'+px(all?'bunny':'cat')+'<h2>'+(all?'전부 외웠어요!':yes.toLocaleString()+' / '+n.toLocaleString())+'</h2></div>'+
        (n<=40?'<div class="hearts">'+list.map(x=>px(known(x)?'heart-s':seen(x)?'broken-s':'empty-s')).join('')+'</div>':'<div class="gauge big"><i style="width:'+yes/n*100+'%"></i></div>')+
        '<p>'+(all?(nxt?'다음 급수로 가 볼까요?':'끝까지 왔어요. 정말 대단해요!'):no.length?'모르는 글자가 '+no.length.toLocaleString()+'자 남았어요':'채점하지 않은 글자가 '+(n-yes).toLocaleString()+'자 있어요')+'</p><div class="after">'+
        (no.length?'<button class="primary" id="retry">모르는 '+no.length.toLocaleString()+'장만 다시</button>':'')+
        '<button class="plain" id="again">처음부터 다시</button>'+(nxt?'<a class="plain" href="#N'+nxt+'">N'+nxt+'로 가기</a>':'')+'</div>';
    if (no.length) $('retry').onclick = () => { list=no; pos=0; flipped=state.open; render(); };
    $('again').onclick = () => { if (!n) { state.range='all'; save(); openLevel(l); } else { list=[...deck.cards]; pos=0; flipped=state.open; render(); } };
    $('middle').innerHTML = '';
  } else {
    el.innerHTML = flipped ? backside(c) : face(c)+'';
    $('middle').innerHTML = flipped
      ? '<button id="no">'+px('broken-s')+'모르겠어요</button><button id="yes">'+px('heart-s')+'외웠어요</button>'
      : '<button id="flip" class="primary">뒤집기</button>';
    if (flipped) { $('no').onclick=()=>answer(false); $('yes').onclick=()=>answer(true); } else $('flip').onclick=flip;
  }
  if (dir) { el.classList.add(dir>0?'from-right':'from-left'); }
  const from = Math.floor(Math.min(pos, Math.max(0,list.length-1))/CHUNK)*CHUNK;
  $('strip').innerHTML = list.slice(from,from+CHUNK).map((x,k) => { const i = from+k, m = state.progress[x.char]?.ok;
    return '<button lang="ja" data-i="'+i+'"'+(i===pos?' aria-current="true"':'')+' class="'+(m===true?'ok':m===false?'no':'')+'">'+esc(x.char)+(m===true?OK:m===false?NO:'')+'</button>'; }).join('');
  $('jump').hidden = list.length<=CHUNK; $('jump').max = list.length; $('jump').value = Math.min(pos+1, list.length);
  $('jump').setAttribute('aria-valuetext', (pos+1)+'번째 카드');
  const shown = Math.min(CHUNK, list.length-from); $('printBtn').textContent = '아래 '+shown+'장 인쇄'; $('printBtn').hidden = !shown;
}
function flip() { if (pos<list.length) { flipped=!flipped; render(); } }
function go(d) {
  const to = pos+d; if (to<0 || to>list.length) return;
  pos = to; flipped = state.open; render(d);
}
function answer(ok) { if (!flipped || pos>=list.length) return; mark(list[pos], ok); go(1);
  // 채점 자국을 잠깐 보여 준다. 다음 카드 조작을 막지 않는다
  const t = $('stamp'); t.innerHTML = px(ok?'heart':'broken')+(ok?px('spark','s1')+px('spark','s2')+px('spark','s3'):''); t.className=''; void t.offsetWidth; t.className='go';
}

$('prev').onclick=()=>go(-1); $('next').onclick=()=>go(1);
$('strip').onclick=e=>{ const b=e.target.closest('[data-i]'); if(b){ const i=+b.dataset.i, d=i-pos; pos=i; flipped=state.open; render(d); } };
$('jump').oninput=e=>{ pos=+e.target.value-1; flipped=state.open; render(); };
$('range').onchange=e=>{ state.range=e.target.value; save(); openLevel(deck.level); };
$('shuffle').onchange=e=>{ state.shuffle=e.target.checked?1+Math.floor(Math.random()*2147483645):0; delete state.at[deck.level]; save(); openLevel(deck.level); };
$('open').onchange=e=>{ state.open=e.target.checked; flipped=state.open; save(); render(); };
$('cardMode').onclick=()=>setMode('card'); $('tableMode').onclick=()=>setMode('table');

document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('deck').hidden || mode!=='card' || e.target.closest('input,select,summary')) return;
  if (e.key==='ArrowRight') go(1);
  else if (e.key==='ArrowLeft') go(-1);
  else if (e.code==='Space' && !e.target.closest('a,button')) flip();
  else if ((e.key==='ArrowDown' || e.key==='ArrowUp') && flipped && pos<list.length) document.querySelector('#card .pane').scrollBy({top: e.key==='ArrowDown'?160:-160, behavior:'smooth'});
  else if (e.key==='1') answer(false);
  else if (e.key==='2') answer(true);
  else return;
  e.preventDefault();
});

// 손가락을 따라 카드가 움직이고, 충분히 밀면 넘어간다
let drag = null, dragged = false;
const cardEl = $('card');
cardEl.addEventListener('pointerdown', e => { dragged=false; if (e.pointerType==='mouse' || !e.isPrimary) return; drag={x:e.clientX,y:e.clientY,dx:0}; });
cardEl.addEventListener('pointermove', e => {
  if (!drag) return;
  drag.dx = e.clientX-drag.x;
  if (Math.abs(drag.dx)>10) { dragged=true; cardEl.style.transition='none'; cardEl.style.transform='translateX('+drag.dx+'px)'; }
});
function drop(cancel) {
  if (!drag) return; const dx=drag.dx; drag=null;
  cardEl.style.transition=''; cardEl.style.transform='';
  if (!cancel && Math.abs(dx)>60) go(dx<0?1:-1);
}
cardEl.addEventListener('pointerup', ()=>drop(false)); cardEl.addEventListener('pointercancel', ()=>drop(true));
cardEl.addEventListener('click', e => { if (dragged) { dragged=false; return; } const m=e.target.closest('.more'); if (m) { const q=m.closest('.pane'); q.scrollTo({top: q.scrollTop>20 ? 0 : m.offsetTop, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); return; } if (e.target.closest('a,button') || String(getSelection())) return; flip(); });

/* ---------- 표로 보기 ---------- */
function rows(cs) {
  return '<table><thead><tr><th>한자</th><th>훈음과 읽기</th><th>원리</th></tr></thead><tbody>'+cs.map(c =>
    '<tr><td class="g" lang="ja">'+esc(c.char)+'</td><td class="h"><strong>'+esc(c.kr_hunum)+'</strong> '+trad(c)+'<div lang="ja">'+esc(c.on.join(', '))+'</div><div lang="ja">'+(c.kun.length?kun(c,3):'')+'</div></td>'+
    '<td>'+equation(c)+(c.story?'<p class="story">'+esc(c.story)+'</p>':'')+'</td></tr>').join('')+'</tbody></table>';
}
function renderTable() {
  if (deck.cards.length<2) { $('table').innerHTML = rows(deck.cards); return; }
  const g = new Map();
  deck.cards.forEach(c => { if(!g.has(c.radical)) g.set(c.radical,[]); g.get(c.radical).push(c); });
  $('table').innerHTML = [...g.values()].map(cs => '<h2 class="rh"><span lang="ja">'+esc(cs[0].radical_form)+'</span> '+esc(cs[0].radical_name)+'</h2>'+rows(cs)).join('');
}
function fillPrint() {
  if (!deck) return;
  if (mode==='table') { $('printout').innerHTML = '<h1>'+$('deckTitle').innerHTML+'</h1>'+$('table').innerHTML; return; }
  let h='';
  const from = Math.floor(Math.min(pos,list.length-1)/CHUNK)*CHUNK, part = list.slice(from,from+CHUNK);
  for (let i=0;i<part.length;i+=4) h += '<section class="sheet">'+part.slice(i,i+4).map(d =>
    '<div class="fold"><div lang="ja">'+esc(d.char)+'</div><div><strong>'+esc(d.kr_hunum)+'</strong><p lang="ja">'+esc(d.on.join(', '))+' / '+kun(d)+'</p><p>'+d.parts.map(p=>'<span lang="ja">'+esc(p[0])+'</span> '+esc(p[1])).join(' + ')+'</p><p>'+esc(d.story)+'</p></div></div>').join('')+'</section>';
  $('printout').innerHTML = h;
}
$('printBtn').onclick=()=>window.print(); window.addEventListener('beforeprint', fillPrint);

/* ---------- 검색 ---------- */
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[.\s-]/g,'');
let index;
function find() {
  index ??= cards.map(card => ({card, terms:[card.char,card.kr_traditional,card.kr_hunum,...card.on,...card.kun].map(norm)}));
  const q = norm($('query').value), hits = q ? index.filter(x => x.terms.some(t=>t.includes(q))) : index;
  $('found').textContent = hits.length ? hits.length.toLocaleString()+'자' : '찾는 한자가 없어요. 한자 한 글자나 음만 넣어 보세요.';
  $('results').innerHTML = hits.slice(0,limit).map(({card:d})=>'<a class="result" href="#k/'+encodeURIComponent(d.char)+'"><b lang="ja">'+esc(d.char)+'</b><span>'+esc(d.kr_hunum)+'</span><small>N'+d.jlpt+'</small></a>').join('');
  $('more').hidden = limit>=hits.length;
}
$('query').oninput=()=>{limit=60;find();}; $('more').onclick=()=>{limit+=60;find();};

/* ---------- 백업 ---------- */
$('exportBtn').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='글자첩-진도.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('importBtn').onclick=()=>$('file').click();
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>2000000)throw Error();const r=restore(JSON.parse(await f.text()));if(!confirm('지금 진도를 이 파일의 진도로 바꿀까요?'))return;state=r;save();showHome();$('status').textContent='진도를 불러왔어요.';}catch{$('status').textContent='진도 파일을 읽을 수 없어요. 글자첩에서 내보낸 파일인지 확인해 주세요.';}finally{e.target.value='';}};

/* ---------- 화면 이동 (브라우저 뒤로 가기가 그대로 동작) ---------- */
function route() {
  $('stamp').className='';
  const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^N([1-5])(?:\/.*)?$/), k = h.match(/^k\/(.)$/u);
  let view = 'home'; $('status').textContent=''; mode = 'card';
  if (m) { view='deck'; openLevel(+m[1]); }
  else if (k && byChar.has(k[1])) { view='deck'; const c=byChar.get(k[1]); openDeck({cards:[c]}, '<span lang="ja">'+esc(c.char)+'</span> <small>N'+c.jlpt+'</small>'); flipped=true; setMode('card'); }
  else if (h==='search') { view='search'; }
  for (const v of ['home','deck','search']) $(v).hidden = v!==view;
  $('back').href = k ? '#search' : '#'; $('back').textContent = k ? '← 검색' : '← 목록';
  $('studyTab').toggleAttribute('aria-current', view!=='search' && !k); $('searchTab').toggleAttribute('aria-current', view==='search' || !!k);
  if (view==='home') showHome();
  if (view==='search') { find(); $('query').focus(); }
  scrollTo(0,0);
}
if (!cards.length) $('status').textContent='카드 자료를 열지 못했어요. 새로고침해 주세요.';
else {
  try { const s=localStorage.getItem(storeKey); if (s) state=restore(JSON.parse(s)); } catch { $('status').textContent='저장된 진도를 읽지 못해 처음부터 시작해요.'; }
  addEventListener('hashchange', route); route();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
