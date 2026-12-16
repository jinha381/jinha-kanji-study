"""KanjiVG stroke types and spatial groups used for writing cues."""
import gzip
import re
import xml.etree.ElementTree as ET

K = '{http://kanjivg.tagaini.net}'
NAMES = {'㇐':'가로획','㇑':'세로획','㇒':'왼삐침','㇔':'점','㇏':'오른쪽 파임','㇀':'올려긋기','㇚':'세로 갈고리'}
POSITIONS = {'left':'왼쪽','right':'오른쪽','top':'위','bottom':'아래','nyo':'바깥','kamae':'바깥','tare':'바깥','kamaec':'안쪽'}
def load_shapes(path, cards):
    shapes={}
    for entry in ET.parse(gzip.open(path)).getroot():
        ident=entry.get('id','').split('_')[-1]
        if not re.fullmatch('[a-f0-9]{5}',ident):continue
        c=chr(int(ident,16))
        if c not in cards:continue
        group=entry.find('g')
        if group is None:continue
        paths=list(group.iter('path'))
        def stroke(p):
            val=p.get(K+'type','')[:1]
            return NAMES.get(val, f'꺾임과 방향({val})' if '㇀'<=val<='㇯' else '')
        cue=''
        if paths and stroke(paths[0]) and stroke(paths[-1]):
            cue=f'일본식 필순 {len(paths)}획. 첫 획은 {stroke(paths[0])}, 끝 획은 {stroke(paths[-1])}.'
        pieces=[(POSITIONS.get(g.get(K+'position')),g.get(K+'element')) for g in group.findall('g')]
        shapes[c]=(cue,[(p,e) for p,e in pieces if p and e])
    return shapes

