"""Visual prompts for productive component families, separate from etymology."""
SCENES = {
    '氵':'물방울 셋이 {other} 모양의 종이 위로 떨어진다. 물에 젖자 「{meaning}」이라는 글씨가 드러난다.',
    '扌':'커다란 손이 {other} 모양의 손잡이를 잡아당긴다. 문이 열리고 「{meaning}」 방이 나타난다.',
    '亻':'한 사람이 {other} 모양의 배낭을 메고 있다. 배낭의 이름표에는 「{meaning}」이라고 쓰여 있다.',
    '木':'나무에 {other} 모양 열매가 열렸다. 열매를 따며 「{meaning}」이라고 소리 내어 본다.',
    '口':'커다란 입이 {other} 모양 과자를 한입에 먹고 「{meaning}」이라고 외친다.',
    '忄':'심장이 뛸 때마다 {other} 모양 전구가 깜빡인다. 불이 켜지면 「{meaning}」이 보인다.',
    '言':'말풍선에서 {other} 모양의 글자가 튀어나온다. 말풍선 속 대사는 「{meaning}」이다.',
    '艹':'풀잎을 들추니 {other} 모양의 곤충이 숨어 있다. 관찰 일지에 「{meaning}」이라고 적는다.',
    '辶':'길을 따라 {other} 모양의 이정표까지 걸어간다. 도착지의 이름은 「{meaning}」이다.',
    '金':'금속판에 {other} 모양 도장을 찍는다. 뒷면에는 도장의 이름 「{meaning}」을 새긴다.',
    '宀':'지붕 아래에 {other} 모양 물건을 숨긴다. 찾을 때 쓸 암호는 「{meaning}」이다.',
    '糸':'실을 감아 {other} 모양 자수를 놓는다. 완성된 수건에 「{meaning}」이라는 꼬리표를 단다.',
    '日':'해가 {other} 모양 종이창을 비춘다. 벽에 「{meaning}」이라는 그림자가 맺힌다.',
    '火':'불꽃 속에 {other} 모양 부적을 넣는다. 불꽃이 「{meaning}」이라는 글씨로 변한다.',
    '虫':'벌레 한 마리가 {other} 모양 잎을 갉아 먹는다. 잎맥을 따라 「{meaning}」이라는 자국이 남는다.',
    '雨':'빗방울이 {other} 모양 웅덩이에 떨어진다. 수면에 비친 글씨는 「{meaning}」이다.',
    '門':'문에 {other} 모양 자물쇠가 걸려 있다. 「{meaning}」이라고 말하면 문이 열린다.',
    '貝':'커다란 조개를 여니 {other} 모양 진주가 들어 있다. 진주의 별명은 「{meaning}」이다.',
    '目':'눈을 꼭 감았다가 뜨면 {other} 모양 간판이 보인다. 간판에서 「{meaning}」을 읽는다.',
    '石':'돌에 {other} 모양 무늬를 새기고 그 아래에 「{meaning}」이라고 적는다.',
    '女':'한 여인이 {other} 모양 브로치를 달고 무대에 선다. 오늘 공연 제목은 「{meaning}」이다.',
    '足':'발로 {other} 모양 발판을 디디면 「{meaning}」이라고 적힌 문이 열린다.',
}
def scene(meaning, pieces, fallback):
    for part in pieces:
        if part in SCENES:
            other=next((p for p in pieces if p!=part),None)
            if other:
                return SCENES[part].format(other=other,meaning=meaning)
    return fallback

