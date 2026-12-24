# 화면의 숫자를 원자료에서 다시 센 표

`node scripts/recount.mjs`가 그려진 화면(`index.html`, `room.html`)에서 숫자를 읽고, 화면을 만드는 코드와 따로 원자료에서 다시 세어 견줍니다. **36줄 가운데 36줄 일치.** 북미 2026-11-29 판, 출처 GenRank.com과 UN Comtrade.

답변 원문 전체는 저장소에 넣지 않았습니다. `scripts/fetch-answers.mjs`로 받으면 같은 표를 다시 만들 수 있습니다. 근거 문헌의 숫자(0.7초, 0.21초, 28명 등)는 논문 원문을 인용한 것이라 여기서 세지 않습니다. 침묵 띠의 초(1.7, 1.4, 4.0, 1.7, 다시 1.2)는 통화 영상에서 잰 값입니다.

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
| 첫 화면: Hetbahn, 라면·간편식 답 | 60 / 0 | 60 / 0 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Cuckoo, 소형 주방가전 답 | 72 / 6 | 72 / 6 | 답변 원문(questions/results) | 일치 |
| 첫 화면: 신라면·농심이 나온 답 | 14 | 14 | 답변 원문(questions/results) | 일치 |
| 통화: 읽어 주는 AI 답변이 원문과 같은 것 | 75 | 75 | 답변 원문(questions/results) | 일치 |
| 첫 화면: Round Lab 한국 순위 / 북미 순위 / 북미 목록 수 | 3 / 25 / 245 | 3 / 25 / 245 | 순위(rankings), AI별 언급(matrix) | 일치 |
| 첫 화면: Round Lab 도장(이름을 댄 AI 수) | 4 | 4 | 순위(rankings), AI별 언급(matrix) | 일치 |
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
| 자료실: 도장 수, 구글 AI 개요 / Copilot / ChatGPT | 4 / 4 / 6 | 4 / 4 / 6 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 도장 수, Gemini / 구글 AI 모드 / Claude | 6 / 7 / 9 | 6 / 7 / 9 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 품목당 측정 목록 크기 | 102 / 422 | 102 / 422 | 브랜드별 측정(data/passport.json) | 일치 |
| 자료실: 품목 카드 / HS가 대응하는 품목 | 36 / 25 | 36 / 25 | UN Comtrade 2024(data/trade_us.json) | 일치 |
