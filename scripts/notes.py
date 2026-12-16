"""Korean editorial notes. Generated glosses remain pending human review."""
SHAPES = dict(両='兩', 円='圓', 弁='辨', 芸='藝', 余='余', 后='后', 里='里', 干='干', 台='臺', 御='御')
GLOSSES = dict(選='가릴 선',一='한 일')
LABELS = {row.split()[0]:(row.split()[1],' '.join(row.split()[2:])) for row in """
化 亻 사람 인 변
个 𠆢 사람 인 머리
并 丷 여덟 팔 머리
刈 刂 칼 도 방
乞 𠂉 누운 사람 인
込 辶 쉬엄쉬엄 갈 착
尚 ⺌ 작을 소 머리
忙 忄 마음 심 변
扎 扌 손 수 변
汁 氵 물 수 변
犯 犭 개 견 변
艾 艹 풀 초 머리
邦 阝 고을 읍 방
阡 阝 언덕 부 변
老 耂 늙을 로 머리
杰 灬 불 화 발
礼 礻 보일 시 변
疔 疒 병들 녁
禹 禸 발자국 유
初 衤 옷 의 변
買 罒 그물 망 머리
滴 啇 밑동 적
｜ 丨 뚫을 곤
ノ 丿 삐침 별
ハ 八 여덟 팔 모양
マ マ 마 모양
ユ ユ 유 모양
ヨ 彐 돼지머리 계
ム 厶 사사 사
""".strip().splitlines()}
NOTES = {
 '一': dict(mnemonic='손가락 하나로 허공에 선을 한 번 긋는다. 한 줄, 하나, 한 일.',
            caution='왼쪽에서 오른쪽으로 한 획에 긋는다.'),
 '木': dict(origin='옛 글자는 나무 위쪽의 가지와 땅속으로 뻗은 뿌리를 그렸다.',
            origin_source='https://en.wiktionary.org/wiki/木#Glyph_origin',
            mnemonic='가로획에 새 한 마리가 앉고, 그 아래로 두 뿌리가 벌어지는 나무를 떠올린다.',
            caution='가운데 세로획이 가로획 위로 나온다. 아래쪽에 가로획을 더하면 本이 된다.'),
 '選': dict(components=[{'char':'辶','kr_hunum':'쉬엄쉬엄 갈 착'},{'char':'巳巳','kr_hunum':'뱀 사 둘을 닮은 윗부분'},{'char':'共','kr_hunum':'함께 공'}],
            examples=[{'word':'選ぶ','reading':'えらぶ'},{'word':'選手','reading':'せんしゅ'}],
            mnemonic='무대(共)에 두 참가자가 서 있다. 심사위원이 걸어가서(辶) 한 명을 고른다.',
            caution='오른쪽 巽을 먼저 쓰고 마지막에 책받침 辶을 붙인다.'),
 '両': dict(mnemonic='양쪽에 짐을 하나씩 싣는 수레를 떠올린다. 가운데 선이 두 칸을 가른다.',
            caution='일본식 両의 안쪽과 한국 정자 兩의 안쪽을 나란히 보고 쓴다.')
}

