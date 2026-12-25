# 화면의 숫자를 원자료에서 다시 센 표

`node scripts/recount.mjs`가 그려진 화면(`index.html`, `room.html`)에서 숫자를 읽고, 화면을 만드는 코드와 따로 원자료에서 다시 세어 견줍니다. **88줄 가운데 88줄 일치.** 북미 2026-11-29 판, 출처 GenRank.com과 UN Comtrade.

답변 원문 전체는 저장소에 넣지 않았습니다. `scripts/fetch-answers.mjs`로 받으면 같은 표를 다시 만들 수 있습니다. 근거 문헌의 숫자(0.7초, 0.21초, 28명 등)는 논문 원문을 인용한 것이라 여기서 세지 않습니다. 침묵 띠의 초(1.7, 1.4, 4.0, 1.7, 다시 1.2)는 통화 녹화에서 잰 값입니다(docs/tape.md).

| 자리 | 화면 | 다시 센 값 | 원자료 | 결과 |
|---|---|---|---|---|
| 첫 화면: Round Lab, 「Korean」이 든 질문 | 6 / 4 | 6 / 4 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Round Lab, 그 말이 없는 질문 | 42 / 0 | 42 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 그 말이 없는 스킨케어 질문 수 | 7 | 7 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Round Lab, 선케어 및 자외선 차단제 답 | 54 / 4 | 54 / 4 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Round Lab, 토너 및 패드 답 | 24 / 2 | 24 / 2 | 답변 원문(questions/results) | 일치 |
| 첫 화면 표: Sulwhasoo 스킨케어 | 5 / 1 | 5 / 1 | 답변 원문(questions/results) | 일치 |
| 첫 화면 표: Torriden 스킨케어 | 4 / 0 | 4 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면 표: Aestura 스킨케어 | 3 / 2 | 3 / 2 | 답변 원문(questions/results) | 일치 |
| 첫 화면 표: Illiyoon 스킨케어 | 1 / 0 | 1 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Dr.G, IOPE 양쪽 0편 | 0 / 0 | 0 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 센 답변 수, 품목, 질문 | 1162 / 24 / 194 | 1162 / 24 / 194 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 「Korean」이 든 질문 수 | 1 | 1 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, 구글 AI 개요 답 | 0 / 8 | 0 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, MS Copilot 답 | 0 / 8 | 0 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, ChatGPT 답 | 1 / 8 | 1 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, Claude 답 | 1 / 8 | 1 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, Gemini 답 | 1 / 8 | 1 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면 1번: Round Lab, 구글 AI 모드 답 | 1 / 8 | 1 / 8 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Hetbahn, 라면·간편식 답 | 60 / 0 | 60 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Cuckoo, 소형 주방가전 답 | 72 / 6 | 72 / 6 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 신라면·농심이 나온 답 | 14 | 14 | 답변 원문(questions/results) | 일치 |
| 통화: 읽어 주는 AI 답변이 원문과 같은 것 | 75 | 75 | 답변 원문(questions/results) | 일치 |
| 첫 화면 표: 베이비 스킨케어 및 목욕용품 답 가운데 한국 브랜드가 나온 답 | 0 / 48 | 0 / 48 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 베이스 메이크업 답 가운데 한국 브랜드가 나온 답 | 0 / 42 | 0 / 42 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 배스 및 바디케어 답 가운데 한국 브랜드가 나온 답 | 0 / 54 | 0 / 54 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 클렌징 답 가운데 한국 브랜드가 나온 답 | 10 / 36 | 10 / 36 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 헤어케어 답 가운데 한국 브랜드가 나온 답 | 7 / 60 | 7 / 60 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 립 메이크업 답 가운데 한국 브랜드가 나온 답 | 6 / 30 | 6 / 30 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 마스크팩 답 가운데 한국 브랜드가 나온 답 | 22 / 24 | 22 / 24 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 크림 및 로션 답 가운데 한국 브랜드가 나온 답 | 4 / 36 | 4 / 36 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 두피 및 탈모 케어 답 가운데 한국 브랜드가 나온 답 | 2 / 36 | 2 / 36 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 세럼 및 앰플 답 가운데 한국 브랜드가 나온 답 | 15 / 36 | 15 / 36 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 스킨케어 답 가운데 한국 브랜드가 나온 답 | 15 / 48 | 15 / 48 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 선케어 및 자외선 차단제 답 가운데 한국 브랜드가 나온 답 | 14 / 54 | 14 / 54 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 토너 및 패드 답 가운데 한국 브랜드가 나온 답 | 17 / 24 | 17 / 24 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 소스 및 조미료 답 가운데 한국 브랜드가 나온 답 | 1 / 59 | 1 / 59 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 에너지 및 스포츠 음료 답 가운데 한국 브랜드가 나온 답 | 0 / 54 | 0 / 54 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 아이스크림 및 빙과 답 가운데 한국 브랜드가 나온 답 | 0 / 48 | 0 / 48 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 라면 및 간편식 답 가운데 한국 브랜드가 나온 답 | 17 / 60 | 17 / 60 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 스낵 및 과자 답 가운데 한국 브랜드가 나온 답 | 1 / 60 | 1 / 60 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 차(티) 답 가운데 한국 브랜드가 나온 답 | 0 / 54 | 0 / 54 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 공기청정기 및 냉난방 가전 답 가운데 한국 브랜드가 나온 답 | 24 / 59 | 24 / 59 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 소형 주방가전 답 가운데 한국 브랜드가 나온 답 | 10 / 72 | 10 / 72 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 조리도구 및 베이킹용품 답 가운데 한국 브랜드가 나온 답 | 0 / 66 | 0 / 66 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 청소기 및 로봇청소기 답 가운데 한국 브랜드가 나온 답 | 5 / 66 | 5 / 66 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 표: 정수기 답 가운데 한국 브랜드가 나온 답 | 0 / 36 | 0 / 36 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면 제목: 마스크팩 / 한국 브랜드가 0편인 화장품 품목의 답 | 24 / 22 / 96 | 24 / 22 / 96 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면: 한국 브랜드가 0편인 품목 / 그 답 수 | 8 / 402 | 8 / 402 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면: 찾은 한국 브랜드 수 | 131 | 131 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 내려받는 집계표: 줄 수 | 1162 | 1162 | 답변 원문(questions/results), 이름 목록은 js/names.js | 일치 |
| 첫 화면: 신라면 답 / 틀린 답 | 14 / 3 | 14 / 3 | 답변 원문과 data/wrong_answers.json | 일치 |
| 첫 화면 고르기 아래: Round Lab, 스킨케어 답 전체 | 48 / 4 | 48 / 4 | 답변 원문(questions/results) | 일치 |
| 통화·메일: 「이 AI에는 없다」고 적었는데 그 AI의 원문에 이름이 있는 것 | 0 | 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면 고르기 아래 한 줄: 브랜드·품목마다 답 수와 이름이 나온 답이 원문과 같은 것 | 86 | 86 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Round Lab 한국 순위 / 북미 순위 / 북미 목록 수 | 3 / 25 / 245 | 3 / 25 / 245 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 첫 화면: Round Lab 도장(이름을 댄 AI 수) | 4 | 4 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 첫 화면 1·2번: Round Lab 한국 순위 | 3 / 3 | 3 / 3 | 저장된 순위(data/categories) | 일치 |
| 첫 화면 4번: 메일에 남는 줄의 AI, 언급 수, 답 수, 비중(%) | GoogleAIOverviews / 0 / 8 / 28 / MicrosoftCopilot / 0 / 8 / 8 | GoogleAIOverviews / 0 / 8 / 28 / MicrosoftCopilot / 0 / 8 / 8 | 저장된 순위(data/categories) | 일치 |
| 첫 화면: Hetbahn 한국 순위 / 북미 목록 수 | 4 / 358 | 4 / 358 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 첫 화면: Cuckoo 한국 순위 / 북미 순위 / 목록 수 | 2 / 67 / 348 | 2 / 67 / 348 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 메일: Cosrx 북미 순위 / 이름을 댄 AI | 8 / 6 | 8 / 6 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 메일: Beauty of Joseon 북미 순위 / 이름을 댄 AI | 10 / 6 | 10 / 6 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 메일: 한국 AI가 인용한 곳(네이버 블로그 / 올리브영 / 유튜브) | 8 / 8 / 7 | 8 / 8 / 7 | 인용 출처(citations) | 일치 |
| 메일: 미국 AI가 인용한 곳(구글 쇼핑 / 얼타) | 11 / 10 | 11 / 10 | 인용 출처(citations) | 일치 |
| 첫 화면: 브랜드 수 / 찾지 못한 곳 | 54 / 32 | 54 / 32 | 브랜드 대조(data/brand_check.json, docs/BRAND_CHECK.md) | 일치 |
| 첫 화면: 있음 / 없음 / 판정 불가 | 21 / 32 / 1 | 21 / 32 / 1 | 브랜드 대조(data/brand_check.json, docs/BRAND_CHECK.md) | 일치 |
| 첫 화면: 대조한 품목 / 이름 수 | 38 / 8875 | 38 / 8875 | 브랜드 대조(data/brand_check.json, docs/BRAND_CHECK.md) | 일치 |
| 첫 화면: 기초 화장품 품목 / 브랜드 / 찾지 못한 곳 | 6 / 13 / 5 | 6 / 13 / 5 | 브랜드 대조(data/brand_check.json, docs/BRAND_CHECK.md) | 일치 |
| 첫 화면: 기초 화장품 대미 수출(억 달러) | 13.1 | 13.1 | UN Comtrade 2024(data/trade_us.json) | 일치 |
| 첫 화면: 그 품목 목록에 한국 상위 브랜드가 0곳인 품목 / 수출(억 달러) | 4 / 2.5 | 4 / 2.5 | UN Comtrade 2024(data/trade_us.json) | 일치 |
| 자료실: 여권 / 자기 품목 목록에 이름 없음 | 86 / 69 | 86 / 69 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 한국 1위 여권 / 그중 이름 없음 | 17 / 14 | 17 / 14 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 도장 수, 구글 AI 개요 / Copilot / ChatGPT | 4 / 5 / 7 | 4 / 5 / 7 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 도장 수, Gemini / 구글 AI 모드 / Claude | 9 / 8 / 11 | 9 / 8 / 11 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 품목당 측정 목록 크기 | 102 / 422 | 102 / 422 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 품목 카드 / HS가 대응하는 품목 | 36 / 25 | 36 / 25 | UN Comtrade 2024(data/trade_us.json) | 일치 |
| 첫 화면: 이번 주 한국 순위가 바뀐 브랜드 / 연습할 수 있는 곳 | 43 / 86 | 43 / 86 | 지난주와 이번 주 한국 순위(data/index.json) | 일치 |
| 첫 화면: Coway가 나온 답 / 한국을 밝힌 답 | 14 / 0 | 14 / 0 | 답변 원문(questions/results) | 일치 |
| 한국을 밝힌 답: Winix | 0 / 11 | 0 / 11 | 답변 원문(questions/results) | 일치 |
| 한국을 밝힌 답: LG | 0 / 10 | 0 / 10 | 답변 원문(questions/results) | 일치 |
| 한국을 밝힌 답: Cosrx | 10 / 26 | 10 / 26 | 답변 원문(questions/results) | 일치 |
| 한국을 밝힌 답: Laneige | 5 / 21 | 5 / 21 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 한국 브랜드가 나온 답 / 한국을 밝히지 않은 답 | 164 / 122 | 164 / 122 | 집계표(data/answers_index.csv) | 일치 |
| 첫 화면: 한국 브랜드가 나온 가전 답 / 한국을 밝힌 답 | 39 / 1 | 39 / 1 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 그 가전 답 가운데 쌀 품종(Korean short-grain)을 말한 문장 | 1 | 1 | 답변 원문(questions/results) | 일치 |
| 첫 화면: La Roche-Posay 답 / 프랑스를 밝힌 답 | 110 / 5 | 110 / 5 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 화장품 답 편수 Biodance / Beauty of Joseon / 한국 10위 안 | 20 / 18 / 0 | 20 / 18 / 0 | 답변 원문과 저장된 순위(data/categories) | 일치 |
| 첫 화면: 늦다고 알리는 초 / 멈추는 초 | 2.5 / 15 | 2.5 / 15 | 기다리는 시간 설정(js/states.js) | 일치 |
