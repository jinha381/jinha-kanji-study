"""Validate the complete deck and write a reproducible random review sample."""
import argparse
import json
import random
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = set('char kr_hunum kr_traditional on kun examples components origin origin_source mnemonic caution grade old_jlpt reviewed'.split())
def validate(cards):
    if len(cards)!=2136 or len({c['char'] for c in cards})!=2136:
        raise ValueError('Expected 2,136 unique cards')
    counts=Counter(c['grade'] for c in cards)
    if counts!={1:80,2:160,3:200,4:202,5:193,6:191,8:1110}:
        raise ValueError(f'Unexpected grade counts: {counts}')
    for d in cards:
        c=d.get('char','?')
        def check(valid, field):
            if not valid: raise ValueError(f'{c}: invalid {field}')
        check(REQUIRED<=d.keys(),REQUIRED-d.keys())
        check(len(c)==1 and len(d['kr_traditional'])==1,'character')
        for f in ('kr_hunum','mnemonic','caution'):
            check(isinstance(d[f],str) and d[f].strip() and 'None' not in d[f],f)
        for f in ('on','kun'):
            check(isinstance(d[f],list) and all(isinstance(r,str) and r for r in d[f]),f)
        check(d['on'] or d['kun'],'readings')
        check(d['old_jlpt'] in (1,2,3,4,None),'old_jlpt')
        check(type(d['reviewed']) is bool,'reviewed')
        check(isinstance(d['components'],list) and d['components'] and all(p.get('char') and p.get('kr_hunum') for p in d['components']),'components')
        check(1<=len(d['examples'])<=3 and all(c in e['word'] and re.fullmatch(r'[ぁ-ゖァ-ヺー]+',e['reading']) for e in d['examples']),'examples')
        check((d['origin'] is None and d['origin_source'] is None) or (d['origin'] and (d['origin_source'] or '').startswith('https://')),'origin attribution')

        check(d['jlpt'] in (1,2,3,4,5),'jlpt')
        check(all(e.get('meaning') for e in d['examples']),'example meaning')
        check(d['radical'] and d['radical_name'],'radical')
        check(all(len(p)==3 and p[1] and p[2] in ('','r','s','n') for p in d['parts']),'parts')
        check(d['jlpt']<3 or d['story'] or d['parts'],'story')
    app=json.loads((ROOT/'data/cards.js').read_text('utf8').removeprefix('window.CARDS=').strip().rstrip(';'))
    if [(a['char'],a['kr_hunum'],a['story']) for a in app]!=[(d['char'],d['kr_hunum'],d['story']) for d in cards]:
        raise ValueError('data/cards.js is out of date: run scripts/enrich.py')

def report(cards,seed):
    lines=['# 상용한자 검수 표본','',f'무작위 30자 · 시드 {seed} · 전체 {len(cards):,}자 · 검수 전 {sum(not c["reviewed"] for c in cards):,}자',
           '', '각 카드의 한국 훈음과 정자, 읽기와 단어, 부품과 어원 출처를 대조한 뒤 확인란을 표시합니다.','']
    for d in random.Random(seed).sample(cards,30):
        words=' / '.join(e['word']+' '+e['reading']+' '+e['meaning'] for e in d['examples'])
        parts=' + '.join((p[0]+' '+p[1]).strip() for p in d['parts']) or '통글자'
        lines.extend([f"## {d['char']} · {d['kr_hunum']}",'',f"- 정자 {d['kr_traditional']} · 학년 {d['grade']} · JLPT N{d['jlpt']}",
                f"- 음독 {' · '.join(d['on']) or '—'} / 훈독 {' · '.join(d['kun']) or '—'}",f'- 단어 {words}',f'- 부품 {parts}',
                '- 어원 '+((d['origin']+' [출처]('+d['origin_source']+')') if d['origin'] else '미수록'),'- 풀이 '+(d['story'] or '없음'),'- 주의 '+d['caution'],'- [ ] 대조 완료',''])
    (ROOT/'review_sample.md').write_text('\n'.join(lines),encoding='utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--seed',type=int,default=2136)
    args=parser.parse_args()
    cards=json.loads((ROOT/'data/kanji.json').read_text('utf8'))
    validate(cards)
    report(cards,args.seed)
    print(f'PASS: {len(cards)} unique characters; {sum(not c["reviewed"] for c in cards)} awaiting review; 30 sampled.')

