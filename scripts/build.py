"""Build cards from cached source files (Python 3.10+)."""
import argparse
import gzip
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

from fetch import SOURCES, download
from editorial import GLOSSES, NOTES, SHAPES
from notes import LABELS
from strokes import load_shapes
from imagery import scene

ROOT = Path(__file__).resolve().parents[1]
SOURCES['jp.txt'] = 'https://raw.githubusercontent.com/BYVoid/OpenCC/ver.1.1.9/data/dictionary/JPVariants.txt'

def examples(path, characters):
    choices = defaultdict(dict)
    for line in gzip.open(path, 'rt', encoding='euc_jp'):
        head, _, senses = line.partition(' /')
        match = re.fullmatch(r'(.+) \[(.+)\]', head)
        if not match:
            continue
        for spelling in match[1].split(';')[:1]:
            word = spelling.removesuffix('(P)')
            if '(' in word or not 2 <= len(word) <= 8:
                continue
            for kana in match[2].split(';'):
                kana = kana.removesuffix('(P)')
                if not re.fullmatch(r'[ぁ-ゖァ-ヺー]+', kana):
                    continue
                for char in set(word) & characters:
                    score = ('/(P)/' not in senses, word[0] != char, len(word), len(kana), word)
                    previous = choices[char].get(word)
                    if not previous or score < previous[0]:
                        choices[char][word] = (score, {'word': word, 'reading': kana})
                break
    return {c: [v for _, v in sorted(words.values())[:3]] for c, words in choices.items()}

def build(raw):
    SOURCES['strokes.gz'] = 'https://github.com/KanjiVG/kanjivg/releases/download/r20220427/kanjivg-20220427.xml.gz'
    download(raw)
    dictionary = ET.parse(gzip.open(raw/'kanjidic.gz'))
    entries = {e.findtext('literal'): e for e in dictionary.findall('character')
               if e.findtext('misc/grade') in '1 2 3 4 5 6 8'.split()}
    korean = {}
    hanja = (raw/'hanja.txt').read_text('utf8')
    (ROOT/'assets/libhangul-license.txt').write_text(hanja.split('\n\n')[0], 'utf8')
    for line in hanja.splitlines():
        fields = line.split(':', 2)
        if len(fields) == 3 and len(fields[1]) == 1 and fields[2]:
            gloss = fields[2].split(',')[0].strip()
            if ' ' not in gloss:
                gloss += ' ' + fields[0]
            korean.setdefault(fields[1], gloss)
    variants = {}
    korean_forms = set()
    joyo = set()
    with zipfile.ZipFile(raw/'Unihan.zip') as archive:
        for filename in ['Unihan_Variants.txt', 'Unihan_Readings.txt', 'Unihan_OtherMappings.txt']:
            for line in archive.read(filename).decode().splitlines():
                if not line.startswith('U+'):
                    continue
                code, field, value = line.split('\t')
                c = chr(int(code[2:], 16))
                if field == 'kTraditionalVariant':
                    variants[c] = [chr(int(v[2:],16)) for v in value.split()]
                elif field == 'kHangul' and re.search(r':[012EN]*[01]', value):
                    korean_forms.add(c)
                elif field == 'kJoyoKanji' and value == '2010':
                    joyo.add(c)
    assert set(entries) == joyo, (set(entries)-joyo, joyo-set(entries))
    jp = {b:a for a,*forms in (s.split() for s in (raw/'jp.txt').read_text('utf8').splitlines()
                           if s and not s.startswith('#')) for b in forms}
    def traditional(c):
        if c in SHAPES:
            return SHAPES[c]
        if c in jp and jp[c] in korean:
            return jp[c]
        candidates = [v for v in variants.get(c, []) if v in korean_forms and v in korean]
        if c not in korean_forms and len(candidates) == 1:
            return candidates[0]
        return c
    parts = {}
    with zipfile.ZipFile(raw/'parts.zip') as archive:
        for file in ['kradfile','kradfile2']:
            for line in archive.read(file).decode('euc_jp').splitlines():
                if ' : ' in line and not line.startswith('#'):
                    c, elements = line.split(' : ',1)
                    parts[c] = elements.split()
    words = examples(raw/'edict.gz', set(entries))
    shapes = load_shapes(raw/"strokes.gz",entries)
    cards = []
    for c, entry in entries.items():
        t = traditional(c)
        gloss = GLOSSES.get(c) or korean.get(t) or korean.get(c)
        parts_list = []
        for token in parts.get(c, [c]):
            symbol, label = LABELS.get(token,(token, GLOSSES.get(token) or korean.get(traditional(token))))
            parts_list.append({'char':symbol,'kr_hunum':label})
        custom = NOTES.get(c,{})
        parts_list = custom.get('components',parts_list)
        def readings(kind):
            return [r.text for r in entry.findall(f'.//reading[@r_type="ja_{kind}"]')]
        strokes = entry.findtext('misc/stroke_count')
        labels = ' · '.join(p['char'] for p in parts_list)
        objects = [p['kr_hunum'].split()[0] if p['kr_hunum'] else p['char'] for p in parts_list]
        mnemonic = f'「{gloss}」 팻말을 떠올린다. 팻말에 {" → ".join(objects)} 순서로 그림을 그려 {c}의 모양을 기억한다.'
        cue, pieces = shapes.get(c, ('', []))
        if len(pieces) >= 2:
            landmarks = []
            for position, element in pieces[:3]:
                name = GLOSSES.get(element) or korean.get(traditional(element)) or element
                landmarks.append(f'{position}에 {element}({name})')
            mnemonic = f'「{gloss}」이라고 쓴 상자를 연다. 안에는 {", ".join(landmarks)} 모양의 조각이 놓여 있다. 자리를 가리고 다시 맞춰 본다.'
        landmarks = [element for _, element in pieces] or [p['char'] for p in parts_list]
        mnemonic = scene(gloss, landmarks, mnemonic)
        cards.append(dict(char=c, kr_hunum=gloss, kr_traditional=t, on=readings('on'), kun=readings('kun'),
            examples=custom.get('examples',words.get(c,[])), components=parts_list, origin=custom.get('origin'),
            origin_source=custom.get('origin_source'), mnemonic=custom.get('mnemonic',mnemonic),
            caution=custom.get('caution',cue or f'총 {strokes}획. 견본에서 {labels}의 위치를 확인한 뒤 획수를 세어 본다.'),
            grade=int(entry.findtext('misc/grade')), old_jlpt=int(entry.findtext('misc/jlpt','0')) or None,
            reviewed=False))
    cards.sort(key=lambda d:(d['grade'], ord(d['char'])))
    (ROOT/'data/kanji.json').write_text(json.dumps(cards,ensure_ascii=False,indent=1)+'\n','utf8')
    print('Cards:', len(cards))
    print('Missing glosses:', ''.join(d['char'] for d in cards if not d['kr_hunum']))
    print('Missing parts:', ''.join(sorted({p['char'] for d in cards for p in d['components'] if not p['kr_hunum']})))
    print('Missing examples:', ''.join(d['char'] for d in cards if not d['examples']))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', type=Path)
    build(parser.parse_args().directory)






