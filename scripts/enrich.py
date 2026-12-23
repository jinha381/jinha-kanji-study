"""현행 JLPT 급수, 부수 묶음, 뜻·소리 부품, 한 줄 풀이를 카드에 더한다.

사용법: python scripts/enrich.py raw   (build.py 다음에 실행)
data/kanji.json 을 갱신하고, 앱이 읽는 data/cards.js 를 만든다.
"""
import collections, gzip, json, re, sys
from pathlib import Path
from urllib.request import urlopen
import xml.etree.ElementTree as ET
from part_names import N, SHOW

ROOT = Path(__file__).resolve().parents[1]
K = '{http://kanjivg.tagaini.net}'
SRC = {
    'kd.json': 'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json',
    'ids.txt': 'https://raw.githubusercontent.com/cjkvi/cjkvi-ids/master/ids.txt',
    'hanja.txt': 'https://raw.githubusercontent.com/libhangul/libhangul/master/data/hanja/hanja.txt',
    'strokes.gz': 'https://github.com/KanjiVG/kanjivg/releases/download/r20220427/kanjivg-20220427.xml.gz',
}
# 자료의 부수 표기가 묶음 이름으로 어색한 경우
RADICAL_KEY = {'曰': '日', '⺌': '小', '覀': '襾', '无': '旡', 'つ': '⺍', 'ト': '卜', '母': '毋', '氷': '冫'}
RADICAL_NAME = {'水': '물 수', '手': '손 수', '人': '사람 인', '肉': '고기 육 (육달월)', '艸': '풀 초', '辶': '쉬엄쉬엄 갈 착', '心': '마음 심',
 '阜': '언덕 부', '邑': '고을 읍', '刀': '칼 도', '火': '불 화', '玉': '구슬 옥', '犬': '개 견', '示': '보일 시', '衣': '옷 의', '网': '그물 망',
 '食': '밥 식', '攴': '칠 복', '襾': '덮을 아', '老': '늙을 로', '爪': '손톱 조', '巛': '내 천', '竹': '대 죽', '冫': '얼음 빙', '糸': '실 사',
 '毋': '말 무', '旡': '목멜 기', '齒': '이 치', '麥': '보리 맥', '黑': '검을 흑', '齊': '가지런할 제', '龍': '용 룡', '龜': '거북 귀',
 '⺍': '작을 소 머리', '臼': '절구 구', '羊': '양 양', '小': '작을 소', '士': '선비 사', '儿': '어진사람 인', '鬯': '울창주 창', '尢': '절름발이 왕',
 '屮': '왼손 좌', '彑': '돼지머리 계', '爻': '사귈 효', '气': '기운 기', '耒': '쟁기 뢰', '舛': '어그러질 천', '乙': '새 을', '亠':'돼지해머리',
 '宀':'집 면 (갓머리)','彳':'걸을 척','广':'집 엄','尸':'주검 시','囗':'에워쌀 위','疒':'병들 녁'}

def read(directory, name):
    path = directory/name
    if not path.exists():
        directory.mkdir(parents=True, exist_ok=True)
        path.write_bytes(urlopen(SRC[name], timeout=90).read())
    return path

def jamo(s):
    n = ord(s)-0xac00
    return n//588, n % 588//28, n % 28

def ro(s): return '로' if jamo(s)[2] in (0, 8) else '으로'
def i_ga(s): return '이' if jamo(s)[2] else '가'

KANJI = re.compile(r'[㐀-鿿𠀀-𯿿々]+')
def hira(s): return ''.join(chr(ord(x)-96) if 'ァ' <= x <= 'ヶ' else x for x in s)
VOICED = {**dict(zip('かきくけこさしすせそたちつてと', 'がぎぐげござじずぜぞだぢづでど')), **dict(zip('はひふへほ', 'ばびぶべぼ'))}
HALF = dict(zip('はひふへほ', 'ぱぴぷぺぽ'))

def furigana(word, reading, by):
    """[[글자, 후리가나 또는 '']] 목록. 한 글자씩 나눌 수 없으면 한자 묶음에 단다."""
    read = hira(reading)
    def options(c):
        out = set()
        d = by.get(c)
        for r in (d['on']+d['kun'] if d else []):
            stem, _, tail = hira(r).replace('-', '').partition('.')
            out |= {stem, stem+tail}
            if tail: out |= {stem+tail[:i] for i in range(1, len(tail))}
        for r in list(out):
            if not r: continue
            if r[0] in VOICED: out.add(VOICED[r[0]]+r[1:])
            if r[0] in HALF: out.add(HALF[r[0]]+r[1:])
        out |= {r[:-1]+'っ' for r in out if len(r) > 1 and r[-1] in 'つちくき'}
        return out - {''}
    def walk(i, j, last):
        if i == len(word): return [] if j == len(read) else None
        c = word[i]
        if not KANJI.fullmatch(c):
            if read[j:j+1] != hira(c): return None
            rest = walk(i+1, j+1, last)
            return None if rest is None else [[c, '']]+rest
        base = last if c == '々' else c
        for r in sorted(options(base), key=len, reverse=True):
            if read.startswith(r, j):
                rest = walk(i+1, j+len(r), base)
                if rest is not None: return [[c, reading[j:j+len(r)]]]+rest
        return None
    out = walk(0, 0, '')
    if out is None:
        runs = [x for x in re.split(r'([㐀-鿿𠀀-𯿿々]+)', word) if x]
        m = re.fullmatch(''.join('(.+?)' if KANJI.fullmatch(x) else '('+re.escape(hira(x))+')' for x in runs), read)
        if not m: return [[word, reading]]
        out = [[x, reading[m.start(k+1):m.end(k+1)] if KANJI.fullmatch(x) else ''] for k, x in enumerate(runs)]
    merged = []
    for b, r in out:
        if merged and not r and not merged[-1][1]: merged[-1][0] += b
        else: merged.append([b, r])
    return merged

def main(raw):
    cards = json.loads((ROOT/'data/kanji.json').read_text('utf8'))
    by = {c['char']: c for c in cards}
    here = Path(__file__).parent
    for line in (here/'gloss_fixes.txt').read_text('utf8').splitlines():
        c, g = line.split(' ', 1)
        by[c]['kr_hunum'] = g
    hand = {}
    for line in (here/'principles.txt').read_text('utf8').splitlines():
        if line and line[0] != '#':
            c, p, s = line.split('|')
            hand[c] = (p.strip(), s)
    # 예시 단어와 한국어 뜻 (직접 고치려면 examples.tsv)
    words = collections.defaultdict(list)
    for line in (here/'examples.tsv').read_text('utf8').splitlines():
        if line and line[0] != '#':
            c, w, r, m = line.split('\t')
            words[c].append({'word': w, 'reading': r, 'meaning': m})
    for d in cards: d['examples'] = words[d['char']] or d['examples']
    info = json.loads(read(raw, 'kd.json').read_text('utf8'))
    ids = {}
    for line in read(raw, 'ids.txt').read_text('utf8').splitlines():
        f = line.split('\t')
        if line[0] == '#' or len(f) < 3: continue
        pick = None
        for v in f[2:]:
            m = re.match(r'(.*?)(?:\[([A-Z]+)\])?$', v)
            if m[2] and 'J' in m[2]: pick = m[1]
        ids[f[1]] = pick or re.sub(r'\[.*', '', f[2])
    eum = collections.defaultdict(list)
    for line in read(raw, 'hanja.txt').read_text('utf8').splitlines():
        f = line.strip().split(':', 2)
        if len(f) == 3 and len(f[1]) == 1: eum[f[1]].append((f[0], f[2]))
    hun = {}
    for c, l in eum.items():
        s, g = l[0]; g = g.split(',')[0].strip()
        if g: hun[c] = g if g.split()[-1] == s else g+' '+s
    hun.update({c: d['kr_hunum'] for c, d in by.items()})
    name = lambda x: N.get(x) or hun.get(x)

    rad, phon = {}, {}
    for k in ET.parse(gzip.open(read(raw, 'strokes.gz'))).getroot():
        c = chr(int(k.get('id').split('_')[1], 16))
        if c not in by: continue
        found = {}
        for g in k.find('g').iter('g'):
            r = g.get(K+'radical')
            if r: found.setdefault(r, (g.get(K+'element'), g.get(K+'original')))
            if g.get(K+'phon'): phon[c] = g.get(K+'phon')
        e, o = found.get('general') or found.get('tradit') or found.get('nelson')
        key = '儿' if e == '儿' else o or e
        if e == '士': key = '士'
        rad[c] = (SHOW.get(e, e), RADICAL_KEY.get(key, key))

    def parse(s):
        if not s or not '⿰' <= s[0] <= '⿻': return None
        def one(i):
            if '⿰' <= s[i] <= '⿻':
                j = i+1
                for _ in range(3 if s[i] in '⿲⿳' else 2): j = one(j)
                return j
            return i+1
        out, i = [], 1
        for _ in range(3 if s[0] in '⿲⿳' else 2):
            j = one(i); out.append(s[i:j]); i = j
        return s[0], out
    def split(x, depth=0):
        if len(x) == 1:
            if name(x): return [x]
            q = parse(ids.get(x, ''))
            if not q or depth > 3: return ['?']
        else: q = parse(x)
        if q[0] == '⿻': return ['?']
        return [y for z in q[1] for y in split(z, depth+1)]
    OLD = {'㑒': '僉', '㦮': '戔', '兑': '兌', '俞': '兪', '𦰩': '堇'}
    def sounds(x):
        other = OLD.get(x) or SHOW.get(x)
        out = sounds(other) if other and other != x and other not in SHOW else set()
        out |= {s for s, _ in eum.get(x, [])}
        if x in by:
            out |= {by[x]['kr_hunum'][-1]} | {s for s, _ in eum.get(by[x]['kr_traditional'], [])}
        return out
    def near(a, b):
        a, b = jamo(a), jamo(b)
        return a[1:] == b[1:] or a[2] == b[2] and a[2] and a[0] == b[0] or a[:2] == b[:2]
    def show(p): return SHOW.get(p, p)
    def is_radical(p, c):
        e, key = rad[c]
        return show(p) == e or RADICAL_KEY.get(p, p) == key
    def label(p, c):
        e, key = rad[c]
        if is_radical(p, c):
            if key == '肉' and show(p) == '月': return '고기 육 (육달월)'
            if key == '玉' and show(p) == '王': return '구슬 옥 변'
            if key == '阜': return '언덕 부 변'
            if key == '邑': return '고을 읍 방'
        return name(p) or ''
    BOUND = set('亻氵扌忄犭艹⻏⻖阝灬礻衤罒飠糹攵宀囗广厂尸彳夂冖亠冂凵匚匸勹卩厶廴廾彡彐⺕疒辶一丨丿丶亅丷儿⺮𥫗')
    def auto(c):
        q = parse(ids.get(c, ''))
        if not q or q[0] == '⿻': return []
        raw_parts = [y for z in q[1] for y in split(z)]
        known = [p for p in raw_parts if p != '?' and p not in '丨丿丶亅']
        if not known or len(known) < 2 and len(raw_parts) > 1 and known[0] in '一亠': return []
        parts = [[show(p), label(p, c), '', p] for p in raw_parts if p != '?']
        if '?' in raw_parts: parts.append(['', '나머지 획', '', ''])
        return parts
    def assign(c, parts):
        s = by[c]['kr_hunum'][-1]
        radical_count = sum(is_radical(p[3], c) for p in parts if p[3])
        cand = [p for p in parts if p[3] and p[3] not in BOUND and not (is_radical(p[3], c) and radical_count == 1)]
        same = [p for p in cand if s in sounds(p[3])]
        if same: same[-1][2] = 's'
        else:
            close = [p for p in cand if (p[3] in phon.get(c, '') or OLD.get(p[3], '-') in phon.get(c, '') or p[0] and p[0] in phon.get(c, '')) and any(near(s, t) for t in sounds(p[3]))]
            if close: close[-1][2] = 'n'
    def spec(c, text):
        out = []
        # 한글로 시작하는 토막은 앞 부품 이름의 이어지는 말이다
        for t in re.findall(r'[^\s가-힣(]\S*(?: [가-힣(]\S*)*', text):
            m = re.match(r'([^=~*])(?:=(.*?))?([~*]?)$', t)
            if not m: raise ValueError(f'{c}: {t}')
            p, custom, mark = m.groups()
            title = custom or label(p, c)
            if not title: raise ValueError(f'{c}: {p} 이름 없음')
            out.append([show(p), title, {'*': 's', '~': 'n', '': ''}[mark], p])
        return out

    stats = collections.Counter()
    for d in cards:
        c = d['char']
        level = info.get(c, {}).get('jlpt_new')
        d['jlpt'] = level or {4: 5, 3: 4, 2: 2, 1: 1}.get(d['old_jlpt'], 1)
        d['jlpt_listed'] = bool(level)
        p, story = hand.get(c, ('', ''))
        parts = [] if p == '-' else spec(c, p) if p else auto(c)
        if not p: assign(c, parts)
        marked = False
        for x in parts:
            if x[3] and not x[2] and not marked and is_radical(x[3], c): x[2] = 'r'; marked = True
        if not story:
            r = next((x for x in parts if x[2] == 'r'), None)
            q = next((x for x in parts if x[2] in ('s', 'n')), None)
            e = d['kr_hunum'][-1]
            if q:
                said = q[1].split(' (')[0].split()[-1]
                head = f'{r[0]}의 뜻에 {q[0]}의 소리. ' if r else f'{q[0]}의 소리. '
                story = head + (f"{q[0]}도 {c}도 '{e}'{ro(e)} 읽는다." if said == e
                                else f"{q[0]}의 음 '{said}', {c}의 음 '{e}'.")
            elif d['kr_traditional'] != c:
                t = parse(ids.get(d['kr_traditional'], ''))
                if t:
                    hit = [x for z in t[1] for x in split(z) if x != '?' and x not in BOUND and e in sounds(x) and not is_radical(x, c)]
                    if hit: story = f"정자 {d['kr_traditional']}에서는 {hit[-1]}({name(hit[-1])}){i_ga(name(hit[-1])[-1])} 소리 부품이다. 일본 약자에서는 모양이 바뀌었다."
        d['parts'] = [x[:3] for x in parts]
        d['story'] = story
        d['story_by_hand'] = c in hand
        form, key = rad[c]
        d['radical'] = key
        d['radical_form'] = form
        d['radical_name'] = RADICAL_NAME.get(key) or name(key) or key
        stats[d['jlpt'], 'story' if story else 'parts' if parts else 'none'] += 1
    (ROOT/'data/kanji.json').write_text(json.dumps(cards, ensure_ascii=False, indent=1)+'\n', 'utf8')
    keep = 'char kr_hunum kr_traditional on kun examples origin origin_source caution grade jlpt parts story radical radical_form radical_name'.split()
    slim = [{k: d[k] for k in keep if d[k] is not None} for d in cards]
    for d in slim: d['examples'] = [[furigana(e['word'], e['reading'], by), e['meaning']] for e in d['examples']]
    (ROOT/'data/cards.js').write_text('window.CARDS='+json.dumps(slim, ensure_ascii=False, separators=(',', ':'))+';\n', 'utf8')
    print(sorted(stats.items()))

if __name__ == '__main__':
    main(Path(sys.argv[1]))
