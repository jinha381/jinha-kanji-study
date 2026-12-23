# 글자첩 · 상용한자 플래시카드

한국어 훈음으로 시작하는 일본 상용한자 2,136자 학습장입니다. [학습 사이트 열기](https://jinha381.github.io/jinha-kanji-study/)

## 학습 방법

N5~N1 급수를 고르면 그 급수의 한자 전체가 한 덱으로 열립니다. 지난번에 보던 카드부터 이어지고, 섞기와 안 외운 것만 보기, 복습할 것만 보기를 고를 수 있습니다.

- 카드: 앞면에는 한자만 나옵니다. 누르거나 Space로 뒤집으면 훈음, 읽는 법, 단어가 보이고, 카드 안에서 아래로 내리면 원리가 나옵니다. 카드 크기와 버튼 위치는 바뀌지 않습니다. ← → 키, 화면 버튼, 좌우 스와이프로 앞뒤 카드를 오갑니다. 뒤집은 뒤 1(모르겠어요), 2(외웠어요)로 표시하면 다음 카드로 넘어갑니다.
- 표: 급수 전체를 부수별로 묶어 부품, 원리와 함께 봅니다. 인쇄 버튼은 카드에서는 아래에 보이는 20장을, 표에서는 표 전체를 인쇄합니다.
- 원리: 검은 이름표는 뜻을 나타내는 부수, 자주색 이름표는 한국 한자음이 같거나 비슷한 부품입니다. 같은 소리 부품을 쓰는 한자를 '소리 가족'으로 묶어 보여 줍니다.

외웠어요는 1·3·7·14·30일 뒤, 모르겠어요는 10분 뒤 '복습할 것만'에 나타납니다. 진도와 설정은 브라우저 localStorage에 보관하며 JSON으로 내보내고 불러올 수 있습니다. 예전 형식의 진도도 읽습니다. `index.html`을 더블클릭해도 열리고, 웹에서는 첫 방문 뒤 오프라인으로도 쓸 수 있습니다.

## 자료와 라이선스

가공한 [카드 데이터](data/kanji.json)는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 배포합니다. 필드별 자료를 결합·선별하고 한국어 설명, 배열 구조, 주석을 추가했습니다.

| 자료 | 사용 범위와 고지 |
|---|---|
| [EDRDG KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html), [EDICT2](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) | © Electronic Dictionary Research and Development Group. 상용한자 및 학년, 일본어 음훈, **구** JLPT 급수, 어휘와 읽기. 예시 단어는 JMdict의 상용 표시와 [wordfreq](https://github.com/rspeer/wordfreq) 빈도로 골랐습니다. [EDRDG 라이선스 · CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html). |
| [KRADFILE / RADKFILE](https://www.edrdg.org/krad/kradinf.html) | Michael Raine, Jim Breen, EDRDG 외 기여자. KRADFILE 및 KRADFILE2의 시각적 검색 부품을 추출하고 대용 부호를 변환했습니다. 부품 목록에는 중첩된 모양도 있습니다. 일부 표제자는 편집한 분해를 씁니다. [EDRDG 라이선스](https://www.edrdg.org/edrdg/licence.html). |
| [libhangul 한자 사전](https://github.com/libhangul/libhangul/blob/master/data/hanja/hanja.txt) | © 2005, 2006 Choe Hwanjin. 한국 훈음을 선별하고 일부 대표 훈음과 부품 이름을 보완했습니다. [파일에 적용된 BSD 3-Clause 고지](assets/libhangul-license.txt). |
| [Unicode Unihan 17.0](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip) | © Unicode, Inc. kJoyoKanji의 2010 집합 대조, kTraditionalVariant와 kHangul로 한국 대응자 후보 선별. [Unicode 라이선스](assets/Unicode-License.txt). |
| [OpenCC 1.1.9](https://github.com/BYVoid/OpenCC/blob/ver.1.1.9/data/dictionary/JPVariants.txt) | 일본 신자체와 구자체 후보를 보완하고 한국 훈음 사전과 결합. [Apache 2.0](assets/OpenCC-License.txt). 합쳐진 글자는 대표 대응자 한 자를 표시하므로 단어의 뜻에 따라 다른 정자가 쓰일 수 있습니다. |
| [영어 Wiktionary](https://en.wiktionary.org/) | Wiktionary 기여자의 Glyph origin을 한국어로 요약. 원문 링크는 각 카드의 origin_source에 있습니다. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 한국어 위키낱말사전의 [枠](https://ko.wiktionary.org/wiki/枠) 항목도 국자 훈음 보완에 참고했습니다. |
| [KanjiVG](https://github.com/KanjiVG/kanjivg/releases/tag/r20220427) | © Ulrich Apel 및 기여자. 일본식 첫·끝 획과 부품 위치를 한국어 쓰기 단서로 가공했습니다. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). |
| [kanji-data](https://github.com/davidluzgouveia/kanji-data) | © 2019 David Gouveia, MIT. Jonathan Waller의 [JLPT Resources](http://www.tanos.co.uk/jlpt/)에 바탕을 둔 N5~N1 급수. |
| [CJKVI IDS](https://github.com/cjkvi/cjkvi-ids) | 한자 구조(IDS)에서 부품을 추출. |
| [Klee One](https://github.com/google/fonts/tree/main/ofl/kleeone), [Galmuri](https://github.com/quiple/galmuri), [Gothic A1](https://github.com/google/fonts/tree/main/ofl/gothica1) | 한자·가나, 한글 제목, 한글 본문 글꼴. 필요한 글리프만 추렸습니다. SIL Open Font License 1.1. |
| [Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp) | 학습 자료에 필요한 글리프를 추려 로컬 글꼴로 제공합니다. [SIL Open Font License 1.1](assets/OFL.txt). |

## 정확성과 검수

KANJIDIC2의 grade 1~6 및 8에서 추출한 **글자 집합 전체**를 Unihan의 2010년 상용한자 집합과 대조합니다. KANJIDIC2에 기재된 일본어 독음에는 상용한자표 밖의 독음도 포함됩니다. 현행 JLPT는 공식 한자 목록을 공개하지 않으므로 N5~N1 급수는 널리 쓰이는 비공식 목록입니다. 그 목록에 없는 172자는 구 급수를 참고해 넣었고, 근거가 없으면 N1에 넣었습니다(jlpt_listed: false).

출처를 대조해 수록한 항목만 어원으로 표시합니다. 한 줄 풀이는 외우기 위한 설명이며 학술적 어원과 다를 수 있습니다. N5~N3은 대부분 `scripts/principles.txt`에 직접 썼고, 나머지는 소리 부품이 있을 때만 자동으로 만들었습니다. 소리 표시는 한국 한자음 비교로 정한 것입니다. 훈음 보완은 `scripts/gloss_fixes.txt`에 있습니다. 예시 단어의 한국어 뜻은 새로 쓴 것이며 `scripts/examples.tsv`에서 고칠 수 있습니다. 모든 카드는 개별 인적 검수 전이므로 reviewed 값이 false입니다. 정자, 다의자 훈음, 예시의 대표성은 [무작위 30자 검수 리포트](review_sample.md)에서 대조할 수 있습니다.

## 원자료에서 다시 만들기

Python 3.10 이상에서 저장소 루트를 기준으로 실행합니다. 데이터 가공에는 표준 라이브러리를 사용합니다.

```sh
python scripts/build.py raw
python scripts/enrich.py raw
python scripts/validate.py
python -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다. 첫 명령은 누락된 원자료를 raw에 받고 data/kanji.json을 생성합니다. 두 번째 명령은 급수·부수·원리를 더하고 앱이 읽는 data/cards.js를 만듭니다. KANJIDIC2와 EDICT2 등 배포처가 원본을 갱신하면 새 결과가 달라질 수 있습니다. 검증 스크립트는 중복, 개수, 학년 분포, 필드, 예시와 어원 출처를 확인하고 30자 리포트를 다시 씁니다. 다른 표본은 `python scripts/validate.py --seed 42`로 만들 수 있습니다.

main 브랜치에 푸시하면 GitHub Actions가 데이터를 검증하고 정적 파일을 Pages로 배포합니다. 앱은 서버 API 없이 동작합니다.

