'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storeKey = 'jinha-kanji-study:v1';
const DAY = 86400000, LEVELS = [5,4,3,2,1];
const cards = window.CARDS || [];
const byChar = new Map(cards.map(c => [c.char, c]));
let state = {version:2, level:5, direction:'ja', open:false, progress:{}};
let decks = [], deck = null, list = [], pos = 0, flipped = false, tab = 'why', mode = 'card', limit = 60;
const marks = new Map();            // 이번 회차에 표시한 결과

/* ---------- 진도 ---------- */
function restore(obj) {
  const bad = () => { throw Error('진도 파일 형식을 확인해 주세요.'); };
  if (!obj || ![1,2].includes(obj.version) || !obj.progress || typeof obj.progress !== 'object' || Array.isArray(obj.progress)) bad();
  const progress = {};
  for (const [c,p] of Object.entries(obj.progress)) {
    if (!byChar.has(c) || !p || !Number.isInteger(p.box) || p.box<1 || p.box>5 || !Number.isSafeInteger(p.due) || p.due<0) bad();
    progress[c] = {box:p.box, due:p.due, ok: obj.version===1 ? p.box>1 : !!p.ok};
  }
  return {version:2, level:LEVELS.includes(obj.level)?obj.level:5, direction:obj.direction==='kr'?'kr':'ja', open:!!obj.open, progress};
}
function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); }
  catch { $('status').textContent = '이 브라우저에 진도를 저장할 수 없어요. 진도를 파일로 내보내 주세요.'; }
}
// 픽셀 스티커 (scripts/stickers.py 가 그린다)
const px = (name, cls='') => '<img class="px '+cls+'" src="assets/px/'+name+'.png" alt="">';
const OK = px('heart-s','mark'), NO = px('broken-s','mark');
const CHARM = {5:'heart', 4:'ribbon', 3:'cat', 2:'bunny', 1:'crown'};
const known = c => !!state.progress[c.char]?.ok;
const isDue = c => (state.progress[c.char]?.due ?? Infinity) <= Date.now();
function mark(card, ok) {
  const old = state.progress[card.char]?.box ?? 0;
  const box = ok ? Math.min(5, old+1) : 1;
  state.progress[card.char] = {box, ok, due: Date.now() + (ok ? [1,3,7,14,30][box-1]*DAY : 10*60000)};
  marks.set(card.char, ok); save();
}

/* ---------- 급수 > 부수 묶음 ---------- */
function buildDecks(level) {
  const groups = new Map();
  for (const c of cards) if (c.jlpt === level) {
    if (!groups.has(c.radical)) groups.set(c.radical, []);
    groups.get(c.radical).push(c);
  }
  const big = [], small = [];
  for (const [r,g] of groups) (g.length >= 4 ? big : small).push([r,g]);
  big.sort((a,b) => b[1].length-a[1].length); small.sort((a,b) => b[1].length-a[1].length);
  const out = [];
  for (const [r,g] of big) {
    // 같은 소리 부품끼리 붙여 놓는다
    const key = c => c.parts.find(p => p[2]==='s'||p[2]==='n')?.[0] ?? '\uffff';
    g.sort((a,b) => key(a)<key(b)?-1:key(a)>key(b)?1:0);
    const n = Math.ceil(g.length/20), size = Math.ceil(g.length/n);
    for (let i=0;i<n;i++) out.push({glyphs:forms(g), name:g[0].radical_name+(n>1?' '+(i+1):''), cards:g.slice(i*size,(i+1)*size)});
  }
  let pool = [];
  const flush = () => { if (pool.length) out.push({glyphs:[...new Set(pool.map(c=>c.radical_form))], name:'여러 부수', mixed:true, cards:pool}); pool=[]; };
  for (const [,g] of small) { if (pool.length+g.length>14) flush(); pool.push(...g); }
  flush();
  return out;
}
function forms(g) {
  const count = {};
  g.forEach(c => count[c.radical_form]=(count[c.radical_form]||0)+1);
  return Object.keys(count).sort((a,b)=>count[b]-count[a]).slice(0,2);
}
function showHome() {
  decks = buildDecks(state.level);
  $('levels').innerHTML = LEVELS.map(l => {
    const g = cards.filter(c => c.jlpt===l), k = g.filter(known).length;
    return '<button data-level="'+l+'" aria-pressed="'+(l===state.level)+'">'+px(CHARM[l])+'<b>N'+l+'</b><span>'+k+' / '+g.length.toLocaleString()+'</span></button>';
  }).join('');
  const due = cards.filter(c => c.jlpt===state.level && isDue(c));
  $('summary').innerHTML = '<h2>N'+state.level+' 부수별 묶음</h2>'+(due.length?'<a class="primary" href="#N'+state.level+'/review">복습할 카드 '+due.length+'장</a>':'');
  $('decks').innerHTML = decks.map((d,i) => {
    const k = d.cards.filter(known).length;
    return '<a class="tile'+(k===d.cards.length?' full':'')+'" href="#N'+state.level+'/'+(i+1)+'"><span class="cell rad n'+Math.min(4,d.glyphs.length)+'" lang="ja">'+d.glyphs.slice(0,4).map(g=>'<b>'+esc(g)+'</b>').join('')+(k===d.cards.length?OK:'')+'</span>'+
      '<span class="tname">'+esc(d.name)+'</span><span class="preview" lang="ja">'+esc(d.cards.slice(0,6).map(c=>c.char).join(''))+'</span><span class="gauge"><i style="width:'+k/d.cards.length*100+'%"></i></span><span class="tcount">'+k+' / '+d.cards.length+'</span></a>';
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
function face(c) {
  return state.direction==='kr' ? '<div class="front kr">'+esc(c.kr_hunum)+'</div>' : '<div class="cell front" lang="ja">'+esc(c.char)+'</div>';
}
const TABS = {why:'원리', read:'읽는 법', write:'쓰는 법'};
const ruby = e => '<span class="word" lang="ja">'+e.map(([b,r]) => r ? '<ruby>'+esc(b)+'<rt>'+esc(r)+'</rt></ruby>' : esc(b)).join('')+'</span>';
function pane(c) {
  if (tab==='why') return (equation(c) || '<p class="whole">나누지 않고 통째로 외우는 글자</p>')+(c.story?'<p class="story">'+esc(c.story)+'</p>':'')+family(c);
  if (tab==='read') return '<dl class="readings"><dt>음독</dt><dd lang="ja">'+(esc(c.on.join(', '))||'없음')+'</dd><dt>훈독</dt><dd lang="ja">'+kun(c)+'</dd></dl>'+
    '<h3>단어</h3><div class="words">'+c.examples.map(ruby).join('')+'</div>';
  return '<p class="story">'+esc(c.caution)+'</p>'+(c.origin?'<p class="story">어원: '+esc(c.origin)+' <a href="'+esc(c.origin_source)+'" target="_blank" rel="noopener">출처</a></p>':'');
}
function backside(c) {
  return '<div class="top"><div class="cell glyph" lang="ja">'+esc(c.char)+'</div><h2>'+esc(c.kr_hunum)+' '+trad(c)+'</h2></div>'+
    '<div class="tabs" role="group" aria-label="볼 내용">'+Object.entries(TABS).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</div>'+
    '<div class="pane">'+pane(c)+'</div>';
}

/* ---------- 카드 넘기기 ---------- */
function openDeck(d, title) {
  deck = d; list = [...d.cards]; pos = 0; flipped = state.open; marks.clear();
  $('deckTitle').innerHTML = title; $('direction').value = state.direction; $('open').checked = state.open;
  setMode('card');
}
function setMode(m) {
  mode = m; const t = m==='table';
  $('player').hidden = t; $('table').hidden = !t;
  $('cardMode').setAttribute('aria-pressed', !t); $('tableMode').setAttribute('aria-pressed', t);
  if (t) renderTable(); else render();
}
function render(dir) {
  const done = pos >= list.length, c = list[pos], el = $('card');
  $('counter').textContent = done ? '끝' : (pos+1)+' / '+list.length;
  el.className = done ? 'done' : flipped ? 'back' : 'front-side';
  $('prev').disabled = pos===0; $('next').disabled = done;
  if (done) {
    const no = list.filter(x => marks.get(x.char)===false), yes = list.filter(x => marks.get(x.char)===true).length;
    const i = decks.indexOf(deck), nxt = i>=0 ? decks[i+1] : null;
    el.innerHTML = '<div class="clear">'+px(yes===list.length?'bunny':'cat')+'<h2>'+(yes===list.length?'전부 외웠어요!':yes+' / '+list.length)+'</h2></div>'+
      '<div class="hearts">'+list.map(x=>px(marks.get(x.char)===true?'heart-s':marks.get(x.char)===false?'broken-s':'empty-s')).join('')+'</div><p>'+
      (yes===list.length?'다음 묶음으로 가 볼까요?':no.length?'모르는 글자가 '+no.length+'자 남았어요':yes?'채점하지 않은 글자가 '+(list.length-yes)+'자 있어요':'채점하지 않고 다 넘겨 봤어요')+'</p><div class="after">'+
      (no.length?'<button class="primary" id="retry">모르는 '+no.length+'장만 다시</button>':'')+
      '<button class="plain" id="again">처음부터 다시</button>'+(nxt?'<a class="plain" href="#N'+state.level+'/'+(i+2)+'">다음 묶음: '+esc(nxt.glyphs.slice(0,3).join(' ')+' '+nxt.name)+'</a>':'')+'</div>';
    const restart = l => { list=l; pos=0; flipped=state.open; marks.clear(); render(); };
    if (no.length) $('retry').onclick = () => restart(no);
    $('again').onclick = () => restart([...deck.cards]);
    $('middle').innerHTML = '';
  } else {
    el.innerHTML = flipped ? backside(c) : face(c)+'';
    $('middle').innerHTML = flipped
      ? '<button id="no">'+px('broken-s')+'모르겠어요</button><button id="yes">'+px('heart-s')+'외웠어요</button>'
      : '<button id="flip" class="primary">뒤집기</button>';
    if (flipped) { $('no').onclick=()=>answer(false); $('yes').onclick=()=>answer(true); } else $('flip').onclick=flip;
  }
  if (dir) { el.classList.add(dir>0?'from-right':'from-left'); }
  $('strip').innerHTML = list.map((x,i) => { const m = marks.has(x.char)?marks.get(x.char):state.progress[x.char]?.ok;
    return '<button lang="ja" data-i="'+i+'"'+(i===pos?' aria-current="true"':'')+' class="'+(m===true?'ok':m===false?'no':'')+'">'+esc(x.char)+(m===true?OK:m===false?NO:'')+'</button>'; }).join('');
}
// 누를 때마다 앞면 → 원리 → 읽는 법 → 앞면. 펼친 채로 넘길 때는 원리와 읽는 법만 오간다
function flip() {
  if (pos>=list.length) return;
  if (!flipped) { flipped=true; tab='why'; }
  else if (tab==='why') tab='read';
  else { tab='why'; flipped=state.open; }
  render();
}
function go(d) {
  const to = pos+d; if (to<0 || to>list.length) return;
  pos = to; flipped = state.open; if (!flipped || tab==='write') tab = 'why'; render(d);
}
function answer(ok) { if (!flipped || pos>=list.length) return; mark(list[pos], ok); go(1);
  // 채점 자국을 잠깐 보여 준다. 다음 카드 조작을 막지 않는다
  const t = $('stamp'); t.innerHTML = px(ok?'heart':'broken')+(ok?px('spark','s1')+px('spark','s2')+px('spark','s3'):''); t.className=''; void t.offsetWidth; t.className='go';
}

$('prev').onclick=()=>go(-1); $('next').onclick=()=>go(1);
$('strip').onclick=e=>{ const b=e.target.closest('[data-i]'); if(b){ const i=+b.dataset.i, d=i-pos; pos=i; flipped=state.open; render(d); } };
$('direction').onchange=e=>{ state.direction=e.target.value; save(); render(); };
$('open').onchange=e=>{ state.open=e.target.checked; flipped=state.open; save(); render(); };
$('cardMode').onclick=()=>setMode('card'); $('tableMode').onclick=()=>setMode('table');

document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('deck').hidden || mode!=='card' || e.target.closest('input,select,summary')) return;
  if (e.key==='ArrowRight') go(1);
  else if (e.key==='ArrowLeft') go(-1);
  else if (e.code==='Space' && !e.target.closest('a,button')) flip();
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
cardEl.addEventListener('click', e => { if (dragged) { dragged=false; return; } const t=e.target.closest('[data-tab]'); if (t) { tab=t.dataset.tab; render(); return; } if (e.target.closest('a,button') || String(getSelection())) return; flip(); });

/* ---------- 표로 보기 ---------- */
function rows(cs) {
  return '<table><thead><tr><th>한자</th><th>훈음과 읽기</th><th>원리</th></tr></thead><tbody>'+cs.map(c =>
    '<tr><td class="g" lang="ja">'+esc(c.char)+'</td><td class="h"><strong>'+esc(c.kr_hunum)+'</strong> '+trad(c)+'<div lang="ja">'+esc(c.on.join(', '))+'</div><div lang="ja">'+(c.kun.length?kun(c,3):'')+'</div></td>'+
    '<td>'+equation(c)+(c.story?'<p class="story">'+esc(c.story)+'</p>':'')+'</td></tr>').join('')+'</tbody></table>';
}
function renderTable() {
  if (!deck.mixed) { $('table').innerHTML = rows(deck.cards); return; }
  const g = new Map();
  deck.cards.forEach(c => { if(!g.has(c.radical)) g.set(c.radical,[]); g.get(c.radical).push(c); });
  $('table').innerHTML = [...g.values()].map(cs => '<h2 class="rh"><span lang="ja">'+esc(cs[0].radical_form)+'</span> '+esc(cs[0].radical_name)+'</h2>'+rows(cs)).join('');
}
function fillPrint() {
  if (!deck) return;
  if (mode==='table') { $('printout').innerHTML = '<h1>'+$('deckTitle').innerHTML+'</h1>'+$('table').innerHTML; return; }
  let h='';
  for (let i=0;i<deck.cards.length;i+=4) h += '<section class="sheet">'+deck.cards.slice(i,i+4).map(d =>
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
$('levels').onclick=e=>{const b=e.target.closest('[data-level]');if(b){state.level=+b.dataset.level;save();history.replaceState(null,'','#N'+state.level);showHome();}};
function route() {
  $('stamp').className='';
  const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^N([1-5])(?:\/(\d+|review))?$/), k = h.match(/^k\/(.)$/u);
  let view = 'home'; $('status').textContent='';
  if (m) { state.level=+m[1]; save(); }
  if (m && m[2]) {
    decks = buildDecks(state.level);
    const review = m[2]==='review', d = review ? {cards:cards.filter(c=>c.jlpt===state.level&&isDue(c)), mixed:true, glyphs:[], name:'복습'} : decks[m[2]-1];
    if (d && d.cards.length) { view='deck'; openDeck(d, review ? 'N'+state.level+' 복습' : '<span lang="ja">'+esc(d.glyphs.slice(0,4).join(' '))+'</span> '+esc(d.name)+' <small>N'+state.level+'</small>'); }
  } else if (k && byChar.has(k[1])) { view='deck'; const c=byChar.get(k[1]); openDeck({cards:[c],glyphs:[],name:''}, '<span lang="ja">'+esc(c.char)+'</span> <small>N'+c.jlpt+'</small>'); flipped=true; render(); }
  else if (h==='search') { view='search'; }
  for (const v of ['home','deck','search']) $(v).hidden = v!==view;
  $('back').href = k ? '#search' : '#N'+state.level; $('back').textContent = k ? '← 검색' : '← 목록';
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
