# 글자첩 · 상용한자 플래시카드

한국어 훈음으로 시작하는 일본 상용한자 2,136자 학습장입니다. [학습 사이트 열기](https://jinha381.github.io/jinha-kanji-study/)

## 학습 방법

카드를 탭하거나 스페이스를 눌러 훈음 → 음독·훈독과 예시 단어 → 일본 한자와 한국 정자 → 부품·어원·암기 연상·쓰기 주의 순으로 펼칩니다. 읽기에서 밑줄은 오쿠리가나입니다. 반대 방향은 한자부터 시작합니다. 마지막 단계에서 왼쪽·위·오른쪽 스와이프 또는 버튼으로 몰랐음·애매함·알았음을 기록합니다.

학년순, 구 JLPT 4→1급순(미분류는 마지막), 무작위 순서를 제공합니다. 50자 덱 42개와 마지막 36자 덱이 있습니다. 각 덱에서는 복습 시각이 된 카드와 새 카드를 제시합니다. Leitner 상자 1~5를 사용합니다. 알았음은 한 상자 승급 후 1·3·7·14·30일 뒤 복습, 애매함은 같은 상자에서 하루 뒤 복습, 몰랐음은 첫 상자로 돌아가 10분 뒤 복습합니다. 완료한 덱도 다시 연습할 수 있습니다.

진도와 설정은 브라우저 localStorage에 보관합니다. 진도 백업에서 JSON을 내려받아 다른 기기에 가져올 수 있습니다. 첫 온라인 방문에서 서비스 워커가 자료와 일본어 글꼴을 저장하면 오프라인 학습이 가능합니다. 현재 덱 인쇄는 A4 세로 한 면에 최대 네 줄을 배치하며 가운데 점선을 따라 접습니다.

## 자료와 라이선스

가공한 [카드 데이터](data/kanji.json)는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 배포합니다. 필드별 자료를 결합·선별하고 한국어 설명, 배열 구조, 주석을 추가했습니다.

| 자료 | 사용 범위와 고지 |
|---|---|
| [EDRDG KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html), [EDICT2](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) | © Electronic Dictionary Research and Development Group. 상용한자 및 학년, 일본어 음훈, **구** JLPT 급수, 어휘와 읽기. [EDRDG 라이선스 · CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html). |
| [KRADFILE / RADKFILE](https://www.edrdg.org/krad/kradinf.html) | Michael Raine, Jim Breen, EDRDG 외 기여자. KRADFILE 및 KRADFILE2의 시각적 검색 부품을 추출하고 대용 부호를 변환했습니다. 부품 목록에는 중첩된 모양도 있습니다. 일부 표제자는 편집한 분해를 씁니다. [EDRDG 라이선스](https://www.edrdg.org/edrdg/licence.html). |
| [libhangul 한자 사전](https://github.com/libhangul/libhangul/blob/master/data/hanja/hanja.txt) | © 2005, 2006 Choe Hwanjin. 한국 훈음을 선별하고 일부 대표 훈음과 부품 이름을 보완했습니다. [파일에 적용된 BSD 3-Clause 고지](assets/libhangul-license.txt). |
| [Unicode Unihan 17.0](https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip) | © Unicode, Inc. kJoyoKanji의 2010 집합 대조, kTraditionalVariant와 kHangul로 한국 대응자 후보 선별. [Unicode 라이선스](assets/Unicode-License.txt). |
| [OpenCC 1.1.9](https://github.com/BYVoid/OpenCC/blob/ver.1.1.9/data/dictionary/JPVariants.txt) | 일본 신자체와 구자체 후보를 보완하고 한국 훈음 사전과 결합. [Apache 2.0](assets/OpenCC-License.txt). 합쳐진 글자는 대표 대응자 한 자를 표시하므로 단어의 뜻에 따라 다른 정자가 쓰일 수 있습니다. |
| [영어 Wiktionary](https://en.wiktionary.org/) | Wiktionary 기여자의 Glyph origin을 한국어로 요약. 원문 링크는 각 카드의 origin_source에 있습니다. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). 한국어 위키낱말사전의 [枠](https://ko.wiktionary.org/wiki/枠) 항목도 국자 훈음 보완에 참고했습니다. |
| [KanjiVG](https://github.com/KanjiVG/kanjivg/releases/tag/r20220427) | © Ulrich Apel 및 기여자. 일본식 첫·끝 획과 부품 위치를 한국어 쓰기 단서로 가공했습니다. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). |
| [Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp) | 학습 자료에 필요한 글리프를 추려 로컬 글꼴로 제공합니다. [SIL Open Font License 1.1](assets/OFL.txt). |

## 정확성과 검수

KANJIDIC2의 grade 1~6 및 8에서 추출한 **글자 집합 전체**를 Unihan의 2010년 상용한자 집합과 대조합니다. KANJIDIC2에 기재된 일본어 독음에는 상용한자표 밖의 독음도 포함됩니다. 구 JLPT 급수와 현재 시험 N1~N5는 별개입니다.

출처를 대조해 수록한 항목만 어원을 표시합니다. 암기 연상은 창작한 장면이며, 다수의 카드는 부품이나 위치를 활용한 공통 형식으로 생성했습니다. 모든 카드는 개별 인적 검수 전이므로 reviewed 값이 false입니다. 정자, 다의자 훈음, 예시의 대표성은 [무작위 30자 검수 리포트](review_sample.md)에서 대조할 수 있습니다.

## 원자료에서 다시 만들기

Python 3.10 이상에서 저장소 루트를 기준으로 실행합니다. 데이터 가공에는 표준 라이브러리를 사용합니다.

```sh
python scripts/build.py raw
python scripts/validate.py
python -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다. 첫 명령은 누락된 원자료를 raw에 받고 data/kanji.json을 생성합니다. KANJIDIC2와 EDICT2 등 배포처가 원본을 갱신하면 새 결과가 달라질 수 있습니다. 검증 스크립트는 중복, 개수, 학년 분포, 필드, 예시와 어원 출처를 확인하고 30자 리포트를 다시 씁니다. 다른 표본은 `python scripts/validate.py --seed 42`로 만들 수 있습니다.

main 브랜치에 푸시하면 GitHub Actions가 데이터를 검증하고 정적 파일을 Pages로 배포합니다. 앱은 서버 API 없이 동작합니다.

