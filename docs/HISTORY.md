# 지난 판의 설명 (여권·준비표·수출액 표까지의 기록)

> 2026-12-24 이전 README를 그대로 옮긴 글입니다. 적힌 시험 개수와 첫 화면 순서는 그때 값입니다. 지금 설명은 [README](../README.md)를 보세요. 여권·준비표·36개 품목 화면은 지금 `room.html`에 있습니다.


부제: GenRank 바이어 모의 통화 · 영문 후속 메일 · 통화 뒤에 나오는 근거 여권(AI 입국심사)

휴대폰 390px 화면 (왼쪽부터 첫 화면 · 통화 중 AI 답변 원문 읽어 주기 · 통화 끝 속마음 한 줄과 영문 후속 메일)

<p><img src="old-1-first.png" width="250" alt="첫 화면: 제목, 받기 버튼이 있는 전화 카드, 54곳 중 40곳 발견 한 줄"> <img src="old-2-call.png" width="250" alt="통화 중: 어두운 전체 화면 통화, 바이어가 AI 답변 원문을 읽어 주고 맞다·고쳐 달라를 묻는 턴"> <img src="old-3-mail.png" width="250" alt="통화 끝: 바이어 속마음 한 줄, 짚은 것·빠뜨린 것, 영문 후속 메일"></p>

**북미 바이어 미팅 전날 밤, 한국 소비재 수출 담당자가 바이어 전화를 미리 받아 보고, 여권 한 장과 후속 영문 메일까지 받아 갑니다.**

**첫 화면에서 보이는 것(위에서 아래로)**: ① 서비스 한 줄 ② 바이어 전화 카드(받기 버튼은 휴대폰 첫 높이의 위쪽) ③ 발견 한 줄(「근거 보기」로 펼침) — UN Comtrade 2024년 한국→미국 수출액과 GenRank 미국 AI 측정을 HS 품목별로 엮어, 한국 AI가 꼽은 54개 브랜드 중 40곳은 미국 AI 측정 목록 어디에도 없고, 2024년 대미 수출 13.1억 달러인 기초 화장품(6개 품목)에서도 한국 AI 상위 브랜드 13곳 중 6곳이 한 번도 없다는 사실(숫자는 `data/`에서 읽어 채움) ④ 지난 연습·다음 측정·지난 방문 뒤 바뀐 도장 ⑤ 브랜드 고르기.

**바이어 모의 전화** — 「받기」를 누르면 가상 미국 바이어가 전화를 걸어 서너 번 묻습니다(AI 답변 원문을 읽어 주는 턴이 있는 브랜드는 네 번, 없는 브랜드는 세 번)(글자 + 브라우저 음성, 대답은 선택지 3~4개, 한 턴마다 현장에서 흔히 나오는 서툰 대답이 하나씩 섞여 있고 순서도 브랜드마다 달라집니다). 앞 대답에 따라 다음 질문이 갈리고, 선택지마다 말은 20단어 이내·실측 숫자는 옆 「자료 칸」에 따로 둡니다.
통화가 끝나면 내가 고른 말 그대로의 기록, 서툰 대답을 골랐다면 바이어의 차가운 반응과 한 줄 코칭, 그 품목의 대미 수출액과 미국 AI 목록 등재 수 한 줄, 순위·출처·다음 약속 중 빠뜨린 것, 그리고 측정된 사실만으로 조립한 영문 후속 메일(복사 단추, 모르는 값은 `[ ]`)이 나옵니다.
여권 86장(고유 브랜드 54곳) 모두 같은 틀에 자기 저장 데이터(`data/call.json`, `npm run prerender`가 만듦)를 끼워 질문이 달라지며, 데이터가 없는 질문은 건너뜁니다. 통화 대본 한 편은 접힌 「통화 대본 보기」에 글로 들어 있습니다. 코드 `js/call.js`·`js/callui.js`, 시험 `test/call.test.mjs`.

**이번 판에서 더한 것(기존 기능은 그대로)**
- **AI 답변 원문 읽어 주기** — 통화 가운데 턴에서 바이어가 미국 AI의 답 한두 문장을 글자 그대로 읽고 「Is that right?」라고만 묻습니다. 미국 답에 이름이 있는 브랜드는 그 소개 문장을, 이름이 없는 브랜드는 같은 품목 질문의 답(이름이 빠진 답)을 읽고 「Your name is not in it.」이라고 합니다. 원문 옆에 어느 AI·어떤 질문·측정 날짜·GenRank 원문 링크가 붙습니다. 우리는 틀렸다고 판정하지 않고, 담당자가 「맞다」 또는 「이렇게 고쳐 달라」(짧은 입력 칸)를 고르며 그 내용은 후속 메일에 「Confirmed by the company」로 들어갑니다. 원문은 빌드 때 `data/answers.json`에 저장하므로 브라우저에 키가 없습니다(받는 법 `GENRANK_API_KEY=grk_... node scripts/fetch-answers.mjs`, 쓰는 API `/categories/{key}/questions`·`/questions/results`). 86장 중 이름 있는 답 14장, 이름 빠진 답 72장이며 데이터가 없는 브랜드는 이 턴을 건너뜁니다.
- **휴대폰 통화 화면** — 「받기」를 누르면 화면 전체가 어두운 통화 화면으로 바뀝니다. 위에 바이어 이름과 통화 시간, 바이어가 말할 때 움직이는 소리 물결, 지금 턴이 크게 보이고 지난 턴은 접힙니다. 아래에 「실측 메모 보기」(GenRank 숫자 요약)와 빨간 끊기 버튼이 있습니다. 수신 중 받기 버튼은 약하게 맥박치며 움직임 줄이기 설정이면 멈춥니다.
- **끝난 통화 예시** — 첫 HTML에 접힌 「예시 통화 결과 보기」가 있어 통화 전에도 짚은 것·빠뜨린 것·영문 메일 완성본을 볼 수 있습니다(저장 데이터로 만든 예시이며 내 통화가 아님을 표시).
- **바이어 속마음 한 줄** — 통화 끝에 고른 답에서 규칙으로 만든 한 줄(예: 순위 사실은 확인, 구글 AI 개요 누락 설명은 부족)을 보여 줍니다. 「모의 메모」이며 실제 바이어의 말이 아닙니다.
- 말로 대답하기(음성 인식)는 만들지 않았습니다.

**통화 뒤에 나오는 근거: 자사 브랜드를 고르면 「미국 AI 6곳이 이 브랜드를 답에 꺼내는지」를 여권 한 장으로 받고, 그 자리에서 오늘 할 일 한 가지(인용 매체 에디터에게 보낼 영문 소개 메일)까지 끝내는 도구입니다.**

- **지금은**: 담당자가 ChatGPT에 영어로 몇 번 물어보고 답을 캡처합니다. AI 하나, 한 번의 답이라 물을 때마다 달라지고, 다른 AI는 어떤지·어느 매체를 근거로 답하는지 남지 않습니다. 무엇부터 할지는 다시 혼자 정해야 합니다.
- **이 서비스로**: 첫 화면에서 브랜드를 고르면(여권 86장·브랜드 54곳, 영문·한글 검색) 고르는 즉시 세 가지가 나옵니다.
  1. **여권 한 장** — 발급국 도장 = 한국 AI 추천 순위, 입국 도장 6칸 = ChatGPT·구글 AI 개요·Claude·Gemini·구글 AI 모드·Copilot이 이 브랜드를 답 8개 중 몇 번 꺼냈는지, 칸마다 GenRank 가중치, 판정 한 줄(예: `입국 도장 4/6 · 가중치 기준 64%`)
  2. **오늘 할 일 한 가지** — 데이터 규칙으로 정합니다: 미국 AI 목록에 이름이 없으면 「북미 AI가 이 품목에서 인용한 리뷰·기사 매체」, 도장이 일부면 「가중치가 가장 큰 빠진 AI」를 이유로 적고, 그 매체의 실제 인용 글 링크와 **영문 소개 메일 초안**(브랜드·품목·한국 순위·북미 목록 순위·도장 수·측정 주가 채워진 글, 보내는 사람 칸만 비움)·복사 단추·「보냈음」 체크(브라우저에 저장)
  3. **미팅 메모** — 여권 뒷장의 준비표: 5줄 결론, 국문·영문 메모 복사, A4 한 장 인쇄
- **다시 올 이유**: 한국 순위는 매주 월요일, 북미 도장은 매달 GitHub Actions가 GenRank에서 새로 받아 다시 그립니다. 여권을 다시 열면 지난 방문 때와 달라진 도장·순위를 맨 위에 보여 줍니다.
- **서로 다른 두 데이터를 엮었습니다**: [UN Comtrade](https://comtradeplus.un.org/)의 2024년 한국→미국 수출액(HS 품목 전체, 키 없는 공개 API)과 [GenRank.com](https://genrank.com)의 미국 AI 측정을, HS가 분명히 대응하는 25/36개 품목에서 붙였습니다. 그래서 「대미 수출은 큰데 미국 AI 입국 도장은 없는 품목」이 보입니다. 대응표와 근거는 `data/hs_map.json`, 받은 값은 `data/trade_us.json`(받은 날·URL 포함).
- 로그인·설치 없이 링크만 열면 됩니다. 여권·할 일·메일 초안은 정적 HTML·SVG로 미리 그려 자바스크립트 없이 보이고, 브랜드마다 여권 그림(PNG)을 저장 단추와 공유 미리보기(og:image)로 붙였습니다.

**배포 주소**: https://lottolove5131-lang.github.io/k-export-ai-radar/ · **여권 86장 목록**: https://lottolove5131-lang.github.io/k-export-ai-radar/prep/

**실행 방법**(Node.js 20 이상, 키 없이 저장된 데이터로 바로 열림):

```bash
git clone https://github.com/lottolove5131-lang/k-export-ai-radar.git && cd k-export-ai-radar
npm test                                   # 시험 60개(계산·브랜드 대응·미리 그린 HTML·준비표 86쪽·여권 도장=측정값·오늘 할 일 메일 초안)
npm start                                  # http://localhost:8080
GENRANK_API_KEY=grk_... npm run fetch      # (선택) 새 측정 받기 — 키는 환경변수로만
node scripts/fetch-trade.mjs   # (선택) UN Comtrade 대미 수출액(키 없음) → data/trade_us.json
GENRANK_API_KEY=grk_... node scripts/fetch-passport.mjs   # (선택) 여권 도장: 품목별 북미 측정 목록 전체 + 브랜드별 AI 언급
PLAYWRIGHT_DIR=… node scripts/passport-png.mjs              # (선택) 여권 그림 86장 다시 찍기
npm run prerender                          # 첫 화면(여권)·카테고리 36쪽·여권+준비표 87쪽 HTML 다시 그리기
```

**쓴 GenRank.com API(v2)**: `GET /categories/{key}/rankings?language=en|ko` · `GET /categories/{key}/matrix?language=en&pin=…` · `GET /categories/{key}/citations?language=en|ko` · `GET /entities/{slug}?language=en` · `GET /entities/{slug}/graph?language=en` · `GET /categories/{key}/rankings?language=en&limit=100&offset=…`(여권: 측정 목록 전체) · `GET /runs?language=en|ko` (화면별 쓰임은 아래 「GenRank.com 데이터를 어떻게 쓰나」 표)

**휴대폰 화면 설계**(`style.css`): 390px 이하에서 상단 띠를 고정하지 않고 측정 주 줄을 숨겨 본문을 넓힘, 준비표 5줄 결론은 항목 이름을 한 줄 위로, 체크 칸 26px·링크 줄 높이 44px 이상, 표는 넘치면 가로 스크롤 안에서만, `@media print`는 A4 한 장(`@page size: A4`). 전 페이지 390px 가로 넘침 0을 Playwright로 확인했습니다.

## 여권 86장을 모아 보니 (북미 2026년 12월 판 측정)

한국 AI 추천 10위 안인데 북미 AI 추천 15위 밖인 한국 브랜드의 여권 86장(품목마다 따로 센 장 수이고, 이름으로 묶은 고유 브랜드는 54곳, 24개 품목). 순위표 15위 밖은 GenRank 화면에서 잘 보이지 않아, 품목별 북미 측정 목록 전체(102~422개)를 받아 브랜드 영문명으로 찾고, 찾은 브랜드는 `matrix?pin=`으로 AI 서비스별 언급 횟수를 따로 받았습니다(`scripts/fetch-passport.mjs`, API 호출 82건).

- **브랜드 54곳 중 40곳**은 미국 AI 측정 목록 어디에도 없음(14곳은 한 품목이라도 나옴). 세는 기준: `data/passport.json` 여권을 브랜드 이름(영문 소문자, 기호·공백 제거)으로 묶고, 한 품목이라도 목록에 있으면 「있음」. 표기만 다른 같은 브랜드는 없음을 확인했고 시험에 넣었습니다
- **여권 86장 중 69장**은 자기 품목의 미국 AI 측정 목록에 이름조차 없음 — 한국 AI 1위 여권 17장 중 14장 포함
- **17곳**은 목록에 있지만 15위 밖 — 모두 도장 1개 이상, 6곳 전부에서 받은 브랜드는 0곳(최다 4개: Torriden·Round Lab·Sulwhasoo 스킨케어, Banila Co 클렌징)
- **구글 AI 개요 4곳** — GenRank 가중치가 가장 큰 AI(28%)가 도장은 가장 적게 찍음(Copilot도 4곳). 가장 많이 찍은 AI는 Claude 9곳

### 대미 수출액과 엮어 보면 (UN Comtrade 2024 × GenRank)

- **기초 화장품(HS 3304.99) 13.1억 달러** — 여권이 있는 품목 중 대미 수출이 가장 큼. 한국 AI 상위 브랜드 13곳(여권 31장은 같은 브랜드를 품목마다 다시 센 값) 중 미국 AI 목록에 한 번이라도 나오는 곳 7곳, 한 번도 없는 곳 6곳
- **4개 HS 품목·2.5억 달러는 0곳** — 정수기(1.3억 달러, 0/4)·헤어(8,297만 달러, 0/7)·아이스크림(3,072만 달러, 0/2)·차(425만 달러, 0/3): 대미 수출은 있는데 한국 AI 상위 브랜드가 미국 AI 목록에 한 곳도 없음
- 수출액은 품목(HS) 전체이며 브랜드 수출액이 아닙니다. HS가 애매한 11개 품목(스낵·베이비케어 등)은 「대응 HS 없음」으로 두고 엮지 않았습니다. 첫 화면 표(390px): <a href="docs/shots/q2b_home_trade.png">캡처</a> · 원자료: [UN Comtrade 응답](https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=410&partnerCode=842&cmdCode=3304&flowCode=X&period=2024) · 받는 법 `node scripts/fetch-trade.mjs`(키 불필요)

| 도장 개수 | 0개 | 1개 | 2개 | 3개 | 4개 | 5개 | 6개 |
|---|---|---|---|---|---|---|---|
| 브랜드 수 | 69 | 7 | 5 | 1 | 4 | 0 | 0 |

**휴대폰 화면(390×844) 순서대로** — 여권 한 장이 화면 하나(높이 708px)에 들어가게 짰고, 첫 화면·카테고리 36쪽·여권 87쪽 전부 가로 넘침 0을 Playwright로 확인했습니다.

| 1 첫 화면: 상황·브랜드 고르기 | 2 여권 86장 모아 보니 | 3 브랜드 고르기(여권 86장) | 4 오늘 할 일·메일 초안 | 5 구비서류·동행인 | 6 뒷장 준비표 |
|---|---|---|---|---|---|
| <img src="docs/shots/q1_home_top.png" width="150"> | <img src="docs/shots/q2_home_findings.png" width="150"> | <img src="docs/shots/q3_pick_brand.png" width="150"> | <img src="docs/shots/q4_today.png" width="150"> | <img src="docs/shots/q5_docs_mates.png" width="150"> | <img src="docs/shots/q6_back_sheet.png" width="150"> |

데스크톱에서는 여권이 펼친 두 쪽(왼쪽 신원면·오른쪽 사증면)으로 보입니다.

<img src="docs/shots/q0_desktop_home.png" width="720">

**이 틀만의 시각 언어**(`style.css` 「passport」 절): 표지 짙은 남색 `#0d1b3e`·금색 테두리, 속지 미색에 물결 무늬, 도장 잉크 주홍 `#c8372d`(가중치 17% 이상 AI)·청록 `#0b7a75`(그 아래)·남색(발급국), 도장은 SVG 원형 테두리 글자(`textPath`)를 칸마다 다른 각도로 기울임, 기계판독 줄은 IBM Plex Mono, 제목·브랜드명은 나눔명조, 본문은 Pretendard. 한글은 `word-break: keep-all`.

**여권 그림 예시**: [Torriden 스킨케어](passport/products-beauty-skincare--torriden.png) · [Orion 스낵(도장 0)](passport/products-food-snacks--orion.png)

**시연 영상(1분 35초, 휴대폰 화면)**: https://youtu.be/CJxWrNcb09c — 첫 화면(미팅 전날 상황·브랜드 고르기·고르면 나오는 3가지) → 「토리든」 검색 → Torriden 오늘 할 일(allure.com 에디터에게 영문 메일 초안·복사·보냈음 체크) → 여권 사증면 → 구비서류 → 뒷장 준비표 → Orion(목록에 이름 없음 → sporked.com) → 여권 86장 모아 보니 → API 대조 36/36 (이전 여권 영상: https://youtu.be/SVP-ttmSZiE)

## 여권 뒷장: 바이어 미팅 전 준비표

1. **준비표 86쪽** — 한국 AI 추천 10위 안, 북미 AI 추천 15위 밖인 여권 86장(고유 브랜드 54곳, 24개 카테고리)마다 정적 한 쪽(`prep/<카테고리>--<브랜드>.html`). 첫 화면 맨 위가 브랜드 고르기입니다. 항목은 전부 저장된 GenRank API 응답에서 계산합니다.
   - **5줄 결론**: 위치(한국 순위·지난주 대비) · 북미 1위 대비 언급 격차 · 먼저 볼 매체 3곳 · 빈 AI(GenRank 가중치 몇 %의 AI에서 빠졌나) · 공동언급 신호 또는 한국/북미 근거 사이트 겹침 — 국문·영문 메모 복사 단추
   - **먼저 볼 매체 우선순위표**: 카테고리 인용 상위 매체와 「먼저 북미 AI에 오른 한국 브랜드(없으면 북미 1위)」가 나온 답의 인용 매체를 합치고, 두 목록에 모두 있는 곳을 맨 위로. 매체 종류(type)에 따라 할 일을 나눔(쇼핑 = 상품 정보 노출 확인, 리뷰·기사 = 자사 노출 확인 + 그 매체의 카테고리 글 찾기, 커뮤니티 = 언급 확인). GenRank 데이터에는 「그 매체에 우리 브랜드가 실렸는지」 값이 없으므로 **직접 확인할 곳**으로만 표시합니다.
   - 북미 1~3위·같은 카테고리 한국 브랜드의 언급 횟수, AI 6곳별 1위 언급·한국 브랜드 언급·출처 단 답과 가중치 비중
   - **공동언급 배지**: 북미 AI 답에서 이미 북미 상위 브랜드와 함께 이름이 나온 브랜드 3곳(스킨케어 Torriden 10회·Round Lab 10회·Sulwhasoo 9회)
   - **A4 한 장 인쇄**: 86쪽 전부 A4 1쪽에 들어가는 것을 PDF로 확인
2. **다시 찾아올 이유**: 첫 화면 「이번 주 한국 AI에서 오른 브랜드 — 북미 AI는 아직 15위 밖」(매주 월요일 한국 측정으로 바뀜. 예: 토너 Torriden 14위→7위, 스낵 Orion 7위→3위, 마스크팩 Abib 11위→7위). 준비표를 다시 열면 지난 방문 뒤 바뀐 것(한국 순위·북미 1위 언급·매체 목록·공동언급)을 위에 보여 줍니다.
3. **화면 숫자 = API 응답 대조 36/36** — `scripts/verify.mjs`가 저장본을 GenRank API v2에 다시 물어 북미 순위·한국 순위·인용 사이트·측정 주를 대조한 결과 **36개 카테고리 전부 네 항목 모두 일치**. 전문: [`docs/VERIFY.md`](VERIFY.md) (첫 화면에도 링크)
4. 페이지마다 제목·설명·공유 그림(`og.png`)·정식 주소(canonical), 모든 준비표 항목에 GenRank 카테고리·브랜드 페이지 링크

**준비표 예시 — 스킨케어 · Torriden(토리든)** ([쪽 열기](https://lottolove5131-lang.github.io/k-export-ai-radar/prep/products-beauty-skincare--torriden.html))

> **위치** 한국 AI 추천 2위(지난주와 같음) · 북미 AI 추천 15위 밖
> **격차** 북미 1위 CeraVe는 북미 AI 답 48개 중 17회 언급, Torriden는 15위 안 기록 없음
> **먼저 볼 매체** reddit.com, allure.com, shopping.google.com (북미 AI가 가장 많이 인용한 곳 — 자사 노출은 직접 확인)
> **빈 AI** 측정된 6곳 모두 이 카테고리 한국 브랜드(Cosrx 8위·Beauty of Joseon 10위)를 한 번 이상 꺼냄
> **신호** 북미 AI 답에서 Torriden 이름이 Cosrx 옆에 10회 함께 나옴(15위 진입 전 단계)
> 우선순위표 1·2위 reddit.com·allure.com은 카테고리 답과 Cosrx가 나온 답이 모두 인용한 곳(「두 목록」)

**휴대폰 화면(390×844) 순서대로** — 첫 화면 → 브랜드 고르기 → 준비표 5줄 결론 → 먼저 볼 매체 → 차이·AI별 → 카테고리 상세 2-1에서 준비표로. 첫 화면·카테고리 36쪽·준비표 87쪽 전부 가로 넘침 0을 Playwright로 확인했습니다.

| 1 첫 화면 | 2 브랜드 고르기 | 3 5줄 결론 | 4 먼저 볼 매체 | 5 차이·AI별 | 6 상세에서 연결 |
|---|---|---|---|---|---|
| <img src="docs/shots/p1_home_checklist.png" width="150"> | <img src="docs/shots/p2_pick_brand.png" width="150"> | <img src="docs/shots/p3_sheet_top.png" width="150"> | <img src="docs/shots/p4_sheet_sites.png" width="150"> | <img src="docs/shots/p5_sheet_gap_ai.png" width="150"> | <img src="docs/shots/p6_detail_link.png" width="150"> |

**준비표 시연 영상(이전)**: https://youtu.be/-ctl2WW4uwc — 첫 화면(이번 주 오른 브랜드·한국 1위 브랜드) → 여권 86장 중 Torriden → 5줄 결론·메모 복사·A4 인쇄 → 먼저 볼 매체(체크) → 1위와의 차이·AI별 → 햇반 준비표 → 카테고리 상세 2-1 → API 대조 36/36 (이전 영상: https://youtu.be/5bxNqT_w22A)

## 준비표의 근거 화면 — 「한국 1위, 미국 AI는 아직 모른다」

GenRank는 한국 지수와 북미 지수를 따로 보여 줍니다. 이 화면은 둘을 **같은 카테고리 키로 잇고, 한글 브랜드 이름을 영문 브랜드 이름에 대응(`js/kr_brands.js`)** 시켜 「국내 AI가 1위로 꼽는 한국 브랜드가 북미 AI 답에는 나오는가」를 계산합니다. 2026년 12월 측정 기준 **36개 카테고리 중 17개**에서 한국 AI 1위 한국 브랜드가 북미 AI 추천 15위 안에 없습니다(스킨케어 Aestura, 선케어 라운드랩, 정수기 코웨이, 차 오설록 등). 국내 AI 인기만 믿고 북미 바이어 미팅에 들어가면 놓치기 쉬운 공백이라, 첫 화면에서 브랜드를 고르면 바로 한 장짜리 준비표로 이어지게 했습니다. 대응표에 없는 한국 브랜드는 잇지 않습니다(범위: 대응표 등록 브랜드).

카테고리별 판정·순위 화면(첫 화면 아래, `c/<키>.html`)은 그대로 있습니다. 자바스크립트가 꺼져 있어도 HTML로 미리 그려 두어(`scripts/prerender.mjs`) 바로 보이고, 켜지면 검색·분야 필터·요약 복사·지켜보기가 붙습니다.

| 첫 화면 | 격차 목록 | 상세(김치) | 라면: 한국 순위 → 북미 순위 |
|---|---|---|---|
| <img src="docs/shots/1_home.png" width="190"> | <img src="docs/shots/2_gap.png" width="190"> | <img src="docs/shots/3_kimchi.png" width="190"> | <img src="docs/shots/4_bridge_ramyun.png" width="190"> |

(휴대폰 390px 화면. 첫 화면·카테고리 36쪽 전부 가로 넘침 0을 Playwright로 확인)

## 디자인

휴대폰에서 먼저 보도록 390x844 기준으로 정했습니다. 이유를 글로도 남깁니다(사진을 읽지 못하는 심사에서도 판단할 수 있게).

- **글꼴**: 본문·버튼은 Pretendard(한글이 또렷하고 숫자 폭이 일정), 첫 화면 제목과 여권은 나눔명조(문서·여권 느낌), 통화 시간과 기계판독 줄은 IBM Plex Mono(자리 폭이 같아 00:14가 흔들리지 않음). 통화 화면의 바이어 질문은 1.28rem 굵게, 원문 인용은 1.02rem으로 질문보다 한 단계 낮췄습니다. 한글은 `word-break: keep-all`로 어절 단위 줄바꿈입니다.
- **색**: 종이색 바탕(#f6f3ec)과 짙은 남색(#14213d)은 여권·서류의 인상입니다. 청록(#0b7a75, 통화 화면에서는 밝은 #5eead4)은 「받기·통화 중」에만, 빨강(#d32f2f)은 끊기에만 씁니다. 보라·파랑 그라데이션과 이모지 아이콘은 쓰지 않았습니다. 본문 글자와 바탕의 대비는 7:1 이상(흰 글자 #f4f7fd 대 #0a1226)입니다.
- **여백**: 한 화면에 한 가지만 크게 둡니다. 첫 화면은 제목, 받기 버튼이 든 전화 카드, 발견 한 줄 순서이고 받기 버튼은 화면 위쪽(상단에서 약 170px)에 있습니다. 통화 화면은 좌우 16px, 답 버튼 높이 56px 이상, 아래 막대 버튼 52px 이상으로 엄지로 누르기 쉽게 했습니다. 터치 대상은 모두 44px 이상이고 390px에서 가로 넘침이 없습니다.
- **어두운 통화 화면을 왜 이렇게 했나**: 실제 전화 앱처럼 화면 전체를 바꿔야 「카드에 글이 쌓이는 채팅」이 아니라 전화를 받는 느낌이 납니다. 밤에 미팅 전날 연습한다는 사용 장면과도 맞고(밝은 화면은 눈부심), 바이어가 말할 때만 소리 물결이 움직여 지금 누가 말하는지 알 수 있습니다. 지난 턴은 접어 지금 턴만 크게 보이게 하고, 숫자 근거는 「실측 메모 보기」를 눌렀을 때만 펼쳐 대화를 가리지 않습니다. 통화가 끝나면 같은 화면이 밝은 결과 종이로 바뀌어 메일을 읽고 복사하기 쉽습니다.
- **움직임**: 받기 버튼 맥박과 소리 물결은 `prefers-reduced-motion`이면 멈춥니다. 음성은 「음성 끄기」 단추로 끌 수 있습니다.

## 쓰는 순서 (설명 없이 이대로 누르면 됩니다)

1. 첫 화면에서 36개 소비재 카테고리가 **진출 신호**로 나뉘어 보입니다.
   - **열린 문**: 북미 AI 추천 10위 안에 한국 브랜드가 있음 (예: 라면 — 3위 Shin Ramyun)
   - **틈새**: 한국 브랜드가 11~15위
   - **빈 땅**: 15위 안에 한국 브랜드 없음
2. 우리 회사 카테고리를 누르거나 검색합니다(「라면」, 「선케어」, 「Laneige」처럼 브랜드로도 찾습니다).
3. 상세 화면에서 다섯 가지를 봅니다.
   - 판정과 담당자가 할 일
   - **북미 AI vs 한국 AI** 추천 순서 나란히(한국 브랜드는 노란 줄, 한국 브랜드라고 본 근거 문장 포함, 이전 측정 대비 ▲▼)
   - **한국에서 통하는 한국 브랜드, 북미 AI도 알까**: 한국 AI 추천 10위 안의 한국 브랜드가 북미 AI 추천에서 몇 위인지(예: 라면 — 신라면 한국 1위 → 북미 3위, 불닭 2위 → 11위, 햇반·오뚜기밥은 15위 밖)
   - **어느 AI가 한국 브랜드를 말하나**(AI 서비스별 「답 n개에서 m회 언급」)
   - **어디에 실려야 북미 AI가 말해 주나**(북미 AI가 인용한 사이트·대표 기사, 한국 AI 인용 사이트와 종류 비교)
4. 「바이어 미팅용 요약 복사」로 판정·근거·출처가 담긴 메모를 붙여 넣습니다. 「이 카테고리 지켜보기」를 누르면 첫 화면 맨 위에 모아 보여 주고, 새 측정이 들어오면 첫 화면에 알려 줍니다(북미는 매달, 한국은 매주 갱신).

로그인은 필요 없습니다.

## GenRank.com 데이터를 어떻게 쓰나

화면의 숫자·순위는 모두 아래 API 응답을 저장한 `data/*.json`에서 나옵니다. 브라우저는 API 키 없이 이 JSON만 읽습니다.

| 화면 | API (v2) | 쓰는 갈래 |
|---|---|---|
| 북미·한국 추천 순서, ▲▼ | `GET /categories/{key}/rankings?language=en` / `language=ko` (`previous_rank`) | 지역, 순위 변화 |
| 한국 브랜드 판별과 근거 문장 | `GET /entities/{slug}?language=en` (`description`) | — |
| 어느 AI가 한국 브랜드를 말하나 | `GET /categories/{key}/matrix?language=en&pin=…` (서비스별 mentions/trials) | AI 서비스별 차이 |
| 북미 AI가 근거로 쓴 사이트·기사 | `GET /categories/{key}/citations?language=en` | 출처 |
| 한국 브랜드를 말한 답이 인용한 곳·함께 나온 경쟁 브랜드 | `GET /entities/{slug}/graph?language=en` | 출처 |
| 한국 AI 인용 사이트 비교 | `GET /categories/{key}/citations?language=ko` | 출처, 지역 |
| 측정 주 확인 | `GET /runs?language=en` / `language=ko` | — |
| 통화 가운데 턴에서 읽어 주는 AI 답변 원문 | `GET /categories/{key}/questions?language=en` · `GET /questions/results?language=en&slugs=…` (`response_text`) | AI 서비스별 답, 출처 |

- 측정 주는 화면 위쪽과 각 단락 아래에 적혀 있고, 모든 화면에 **「출처: GenRank.com」**과 해당 GenRank 카테고리·브랜드 페이지 링크가 있습니다.
- GenRank 북미 지수는 매달, 한국 지수는 매주 측정합니다. 북미의 ▲▼는 다음 달 판(2027년 1월)부터 표시됩니다.
- API에는 일본 지수가 없어(`language`는 ko·en만 받음) 한국과 북미를 비교합니다.
- **지수를 그대로 옮기지 않습니다**: 카테고리마다 북미 상위 15개·한국 상위 10개와 그 판정에 필요한 값만 저장하고, 화면의 중심은 순위표가 아니라 「한국 브랜드가 있나·누가 말하나·어디에 실려야 하나」라는 판정입니다.

### 읽을 때 주의
- AI가 추천한 순서는 **판매량이나 품질 순위가 아닙니다.**
- 북미 측정은 카테고리마다 AI 한 곳당 답이 2~12개 정도입니다. 표본이 작으니 「경향」으로 읽으세요(화면에 「답 n개에서 m회 언급」으로 그대로 적습니다).
- 한국 브랜드 여부는 GenRank 브랜드 설명 문장(예: "from South Korea")으로 판별합니다. 잘못 판별된 브랜드는 `config/origin_overrides.json`에 `"slug": true/false`로 정정합니다.

## 화면 숫자가 API 응답과 맞는지

`scripts/verify.mjs`가 저장된 36개 카테고리를 GenRank API v2에 다시 물어 북미 순위·한국 순위·인용 사이트·측정 주를 하나씩 대조하고, 결과를 [`docs/VERIFY.md`](VERIFY.md)에 남깁니다. **2026-12-22 대조 결과: 36개 카테고리 전부, 네 항목 모두 API 응답과 일치(36/36).** 시험(`npm test`, 49개)은 비율 계산·브랜드 대응·미리 그린 HTML을 확인합니다.

## 직접 실행하기

필요한 것: Node.js 20 이상.

```bash
git clone https://github.com/lottolove5131-lang/k-export-ai-radar.git
cd k-export-ai-radar
npm test                 # 판별·판정 단위 시험
npm start                # http://localhost:8080 에서 화면 열기 (저장된 data/ 사용, 키 필요 없음)
```

`npm start` 대신 아무 정적 서버(`python -m http.server` 등)로 저장소 폴더를 열어도 됩니다.

데이터를 새로 받으려면 GenRank API 키를 **환경변수로만** 넣습니다(코드·저장소에 키를 넣지 않습니다).

```bash
export GENRANK_API_KEY=grk_...    # https://www.genrank.com/api-key 에서 발급
npm run fetch                     # 최신 측정이 아닌 카테고리만 받음
```

- 요청 사이 간격 2.2초(분당 30건 한도 안), `429`면 `Retry-After`만큼 기다림, 한 번 실행에 `BUDGET`(기본 900건)을 넘지 않음, 일요일(KST 주간 측정일)에는 받지 않음.
- 이미 최신 측정인 카테고리는 건너뛰고, 브랜드 출신은 `data/cache/entities_en.json`에 저장해 같은 브랜드를 다시 묻지 않습니다. 북미 판이 그대로인 주의 갱신은 약 80건입니다.

## 자동 갱신 (GitHub Actions)

`.github/workflows/refresh.yml`이 매주 월요일 12:00(KST)과 매달 3일(북미 월간 판이 나온 뒤)에 실행되어 `data/`를 갱신하고 커밋합니다. 여권 도장(`fetch-passport.mjs`)은 북미 측정 주가 바뀐 품목만 다시 받습니다(여권 그림 PNG는 로컬에서 다시 찍음). 키는 저장소 **Settings → Secrets → `GENRANK_API_KEY`**에만 있습니다. GitHub Pages는 저장소 루트를 그대로 보여 줍니다.

## 폴더

```
index.html  style.css  js/        화면 (프레임워크 없음)
  js/app.js       주소(#c/카테고리)에 따라 화면 전환, 버튼 동작
  js/views.js     화면 조각과 요약 메모
  js/data.js      JSON 불러오기·오류 문구, 새 측정 알림, 지켜보기 저장
  js/labels.js    진출 신호·AI 이름·출처 종류 한글 라벨, GenRank 링크
  js/passport.js  미국 AI 여권(신원면·사증면 도장 SVG·기계판독 줄·86장 집계·브랜드 고르기)
  js/answer.js    답변 원문에서 읽어 줄 한두 문장 고르기·바이어 대사·메일의 「Confirmed by the company」 줄
  js/callui.js    전체 화면 통화(통화 시간·소리 물결·실측 메모·끊기)와 통화 끝 화면
  js/prep.js      여권 뒷장 = 바이어 미팅 전 준비표(5줄 결론·매체 우선순위·AI별 빈틈·이번 주 오른 브랜드·메모 복사)
scripts/fetch.mjs             GenRank API → data/categories/*.json
scripts/fetch-trade.mjs       data/hs_map.json의 HS 코드로 UN Comtrade 한국→미국 수출액 → data/trade_us.json
scripts/fetch-passport.mjs    품목별 북미 측정 목록 전체 + 브랜드별 AI 언급 → data/passport.json
scripts/fetch-answers.mjs     품목별 질문과 AI별 답변 원문 → 읽어 줄 문장만 골라 data/answers.json
scripts/passport-png.mjs      여권 그림 86장 → passport/*.png (공유 미리보기·저장 단추)
scripts/lib/genrank.mjs       API 클라이언트(간격·재시도·호출 예산)
scripts/lib/origin.mjs        한국 브랜드 판별
scripts/lib/signal.mjs        진출 신호·AI별·출처 종류 집계
scripts/lib/index-builder.mjs 첫 화면용 data/index.json
config/categories.json        살펴볼 36개 카테고리
test/                         node --test 단위 시험
```

## AI 도구를 쓴 곳

- **Claude (Anthropic)**: 기획 정리, 코드 작성 보조(수집 스크립트·화면), README 초안, 휴대폰 화면 점검 스크립트 작성에 썼습니다. 데이터 판정 규칙과 화면 문구는 실제 API 응답을 보며 검토했습니다.
- 외부 코드·그림·글꼴은 쓰지 않았습니다(시스템 글꼴 사용).

## 출처

데이터 출처: **GenRank.com** (https://www.genrank.com) — 이용약관 3조에 따라 출처를 밝히고 해당 페이지로 링크합니다.

## 라이선스

코드: MIT. 데이터(`data/`)의 권리는 GenRank.com에 있으며 GenRank.com 이용약관을 따릅니다.
