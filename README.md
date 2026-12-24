# 내일 만날 바이어가 오늘 밤 전화합니다

미국 바이어의 영어 질문을 받고 **입을 떼기까지 몇 초 조용했는지** 재는 수출 담당자용 전화 연습. 끊으면 영문 후속 메일이 남습니다.

**열기**: https://lottolove5131-lang.github.io/k-export-ai-radar/ (설치·로그인 없음) · **시연 영상**(2분 39초): https://youtu.be/Mu7vl2a2_DM · **휴대폰 화면 모음**: https://lottolove5131-lang.github.io/k-export-ai-radar/screens.html

<p><img src="docs/phone-1-first.png" width="200" alt="첫 화면: 측정일, 두 도시와 4.0초의 빨간 전화선, 내 브랜드 고르기, 받기"> <img src="docs/phone-2-ear.png" width="200" alt="바이어 귀로 듣기: 1.9초째 조용합니다"> <img src="docs/phone-2-call.png" width="200" alt="통화 중: 침묵 초시계가 0.7초 선을 넘은 순간"> <img src="docs/phone-7-wrong.png" width="200" alt="미국 AI가 신라면을 틀리게 말한 답 3건: 원문, 확인한 사실, 전화에서 할 말"> <img src="docs/phone-8-names.png" width="200" alt="품목 비교: 마스크팩 답 24편 중 22편에 한국 브랜드, 바디케어와 베이스 메이크업 답 96편 중 0편"> <img src="docs/phone-5-word.png" width="200" alt="「Korean」이 든 질문의 답 6편 중 4편, 없는 질문의 답 42편 중 0편을 네모로 그린 화면"> <img src="docs/phone-6-plan.png" width="200" alt="미팅 날짜를 넣으면 전날 밤 9시 알림을 달력에 넣는 노란 구역"> <img src="docs/phone-3-mail.png" width="200" alt="끊은 뒤: 질문별 침묵 띠와 가장 긴 침묵"> <img src="docs/phone-4-mine.png" width="200" alt="끊은 뒤: 내 침묵 띠와 바이어 귀로 듣기"></p>

## 측정값이 전화가 되는 길 (Round Lab, 스킨케어)

| 1. GenRank.com 측정값 | 2. 바이어 질문 | 3. 내 침묵 | 4. 메일에 남는 줄 |
|---|---|---|---|
| 한국 AI 3위. 구글 AI 개요 0/8편, MS Copilot 0/8편, 나머지 네 AI 1/8편씩 | If you're number 3 in Korea, why do Google AI Overviews and Microsoft Copilot miss you? | 4.0초, 다시 받고 1.2초([합성 음성으로 잰 기록](docs/tape.md)) | Not yet mentioned by Google AI Overviews (0/8, 28% weight) and Microsoft Copilot (0/8, 8% weight). |

## 어디를 보면 되나

| 볼 것 | 화면 | 코드 |
|---|---|---|
| 핵심 기능 | 첫 화면의 네 칸: GenRank.com 측정값과 AI 답변 원문 → 바이어 질문 → 내가 조용했던 초 → 메일에 남는 줄. 「내 브랜드」를 바꾸면 네 칸과 메일 전문이 함께 바뀌고(1번 칸의 「GenRank API로 받은 값」은 응답을 담은 JSON), 「받기」를 누르면 그대로 전화가 옴 | `js/flow.js` `js/callui.js` `js/call.js` |
| 데이터에서 찾은 것 | 첫 화면 아래 「틀리게 말한 답 14편 중 3편」, 「마스크팩 22편, 바디케어·베이스 메이크업 0편」, 「Korean」 유무, 54곳 중 32곳 | `js/wrong.js` `js/names.js` `js/word.js` `js/brandcheck.js` |
| 다시 여는 때 | 첫 화면 맨 위의 다음 갱신일, 미팅 전날 밤 9시 달력, 지난번 내 초 | `js/plan.js` |
| 디자인 | 아래 「디자인」의 화면 순서와 폭별 규칙 | `css/` [docs/phone-check.md](docs/phone-check.md) |
| 끝까지 이어지는지 | 브랜드를 바꿔 통화하고, 가장 긴 질문을 다시 받고, 메일을 복사하기까지 한 번에 돌린 기록 [docs/session.md](docs/session.md) | `scripts/session.mjs` |
| 숫자 다시 세기 | 답 1,162편의 집계표 [data/answers_index.csv](data/answers_index.csv) | `scripts/recount.mjs` [docs/NUMBERS.md](docs/NUMBERS.md) |

## 한 번 써 보면

마이크를 켜기 전에도 됩니다. 첫 화면의 **「바이어 귀로 듣기」**를 누르면 4.0초 침묵과 1.2초 침묵을 견줘 들을 수 있습니다.

1. 첫 화면에서 **내 브랜드**를 고릅니다. 바로 아래 한 줄이 그 브랜드의 측정값으로 바뀝니다(예: 「한국 AI 3위, 북미 25위. 미국 AI의 스킨케어 답 48편 중 4편에 이름이 나옵니다」). **받기**를 누릅니다. 바이어가 GenRank.com 측정값으로 묻습니다. 가운데 질문에서는 미국 AI의 **답변 원문**을 그대로 읽어 줍니다.
2. 바이어 말이 끝난 순간부터 초가 올라갑니다. 내가 소리를 내면 멈춥니다. 0.7초를 넘기면 먼저 뗄 수 있는 짧은 첫마디가 뜹니다.
3. 끊으면 **침묵 띠**가 나옵니다. **「바이어 귀로 듣기」**를 누르면 바이어 질문, 내가 조용했던 초, 첫마디가 실제 길이로 이어져 들립니다. 가장 오래 조용했던 질문 하나만 다시 받아 초를 줄입니다.
4. 고른 말로 쓴 영문 메일을 복사하거나 메일 앱으로 엽니다.
5. **미팅 날짜**를 넣으면 전날 밤 9시 알림을 달력 파일(.ics)로 받습니다. 다시 열면 며칠 남았는지와 지난번 내 초가 보입니다.

## 왜 침묵인가 (원문을 열어 확인한 자료)

| 자료 | 확인한 내용 | 서비스에 쓴 자리 |
|---|---|---|
| Bögels, Kendrick & Levinson (2015), [Never Say No…](https://doi.org/10.1371/journal.pone.0145474), PLOS ONE 10(12) | 영어 연구를 인용: 0.7초 이상 늦은 답의 약 3분의 2가 거절 쪽 | 띠와 초시계의 0.7초 선 |
| Kohtz & Niebuhr (2017), [How long is too long?](https://www.isca-archive.org/interspeech_2017/kohtz17_interspeech.html), INTERSPEECH | 청취자 28명, 「네」도 0.6→0.8초에서 뚜렷하게 덜 내켜 하는 답으로 들림 | 0.7초를 넘기면 첫마디 표시 |
| van Os, de Jong & Bosker (2020), [Fluency in Dialogue](https://doi.org/10.1111/lang.12416), Language Learning 70(4) | 외국인 화자는 늦은 답만 유창성 점수가 낮아짐(차이는 작음) | 발음 대신 침묵을 잼 |
| Stivers 외 (2009), [Universals and cultural variation in turn-taking](https://pmc.ncbi.nlm.nih.gov/articles/PMC2705608/), PNAS 106(26) | 한국어·영어 포함 10개 언어, 질문 뒤 평균 0.21초 | 견줄 값 |
| KOTRA (2023), [수출, 더 이상 어렵지 않아요](https://dl.kotra.or.kr/pyxis-api/2/digital-files/fa976ba5-c4b8-43de-83e8-a5279acd590f) 46·59쪽 | 바이어 질문을 미리 준비, 메일은 당일~다음날 회신 | 질문 연습과 메일 |

**한계**: 실험들은 요청·제안에 대한 짧은 답을 다뤘고 독일어·네덜란드어가 섞여 있습니다. 숫자를 묻는 질문은 원래 더 오래 걸립니다. 그래서 0.7초는 합격선이 아니라 눈금이고, 실제 바이어의 판단을 예측하지 않습니다.

## GenRank.com 데이터가 하는 일

바이어의 질문은 모두 측정값에서 나옵니다. 데이터가 없으면 그 질문은 건너뜁니다.

| 통화에서 | API(v2) | 저장 |
|---|---|---|
| 「한국 3위인데 왜 이 AI에는 없나」 | `categories/{key}/rankings` `matrix` | `data/call.json` |
| 읽어 주는 답변 원문과 질문별 링크 | `questions` `questions/results` | `data/answers.json` |
| 「Korean」이 든 질문과 없는 질문의 답 차이 | `questions/results` | `data/korean_word.json` |
| 고른 브랜드의 측정값 한 줄, 품목 비교 | `rankings` `questions/results` | `data/korean_names.json` `data/answers_index.csv` |
| 답에 쓴 매체 이야기 | `categories/{key}/citations` | `data/categories/` |
| 측정 주 | `runs` | 화면의 측정 표시 |

**품목끼리 견주어 찾은 것**: 미국 AI의 답 1,162편에서 한국 브랜드 131곳의 이름을 찾았습니다. 마스크팩 답은 24편 중 **22편**에 한국 브랜드가 나오는데, 바디케어와 베이스 메이크업 답은 96편 중 **0편**입니다. 24개 품목 중 8개 품목의 답 402편에는 한 번도 나오지 않습니다. 이름 목록은 `js/names.js`, 답마다의 결과는 `data/answers_index.csv`(질문, AI, 측정일, 나온 브랜드)에 있어 누구나 다시 셀 수 있습니다. 목록에 없는 브랜드는 놓칠 수 있고, 이름이 나왔다고 추천했다는 뜻은 아닙니다.

**AI별 언급 수를 바로잡은 일**: 순위표에는 한 브랜드가 「Cuckoo」, 「Cuckoo CR-0655F」처럼 여러 이름으로 나뉘어 있는데 앞 판은 맨 위 이름 하나만 셌습니다. 그래서 Cuckoo가 ChatGPT에 없다고 적었지만 원문에는 있었습니다. 답변 원문과 다시 맞춰 브랜드 86건 중 7건(Cuckoo, LG, Samsung, Round Lab 선케어, Sulwhasoo, Aestura, Ottogi)의 언급 수를 고쳤습니다(`scripts/build-mentions.mjs`).

**틀린 답 찾기**: 라면·간편식 답 가운데 신라면이나 농심이 나온 14편을 읽고 농심 USA 공식 쪽과 견줘, 사실과 다른 답 3건을 찾았습니다. Gemini는 신라면을 「Ottogi or Nongshim」이라 적었고, Gemini와 Google AI Mode는 소 사골 국물인 미국 판매 신라면 블랙을 돼지 사골이라고 적었습니다. 첫 화면에 원문, 측정일, 공식 쪽 링크, 전화에서 고쳐 말할 영어 한 줄을 함께 둡니다(`data/wrong_answers.json`).

**답변 원문을 세어 찾은 것**: 미국 AI의 스킨케어 답 48편에서 Round Lab은 「Which **Korean** skincare brands are the best?」라는 질문 하나에서만 나왔습니다(6편 중 4편). 「Korean」이 없는 질문 7개의 답 42편에는 0번입니다. 순위표의 「북미 25위」만 봐서는 알 수 없습니다. 세는 코드는 `js/word.js`, 결과는 `data/korean_word.json`(24개 품목, 질문 194개, 답 1,162편)입니다. 「Korean」이 든 질문은 1개뿐이고 나머지는 묻는 내용도 달라, 그 단어 때문이라고 증명한 것은 아닙니다.

**엮어서 찾은 것**: 한국 AI가 꼽은 54곳 중 **32곳은 미국 AI 순위에서 이름을 찾지 못했습니다**(21곳 있음, 1곳 판정 불가, 북미 38개 품목의 이름 8,875개와 대조). UN Comtrade 2024년 수출액과 겹치면, 대미 수출 13.1억 달러인 기초 화장품에서도 13곳 중 5곳이 그렇습니다. 앞 판은 한 품목의 목록만 보고 「없음」을 8곳 많게 적었습니다. 브랜드마다의 판정과 고친 내역은 [docs/BRAND_CHECK.md](docs/BRAND_CHECK.md)에 있습니다.

**숫자 확인**: 화면의 숫자를 원자료에서 따로 다시 센 표가 [docs/NUMBERS.md](docs/NUMBERS.md), 저장값과 API의 대조가 [docs/VERIFY.md](docs/VERIFY.md)입니다. 한국 순위는 매주, 북미 답변은 매달 자동으로 다시 받습니다.

## 잘 안 될 때 화면이 하는 말

| 상황 | 화면 |
|---|---|
| 마이크를 거절했거나 없음 | 「말 시작」 버튼으로 잽니다. 나머지는 같습니다 |
| 마이크 허용 창에 12초 동안 답이 없음 | 버튼 방식으로 전화를 시작합니다 |
| 소리가 안 나오는 브라우저 | 읽는 데 걸리는 시간만큼 기다린 뒤 초를 셉니다 |
| 질문이 끝나기 전에 답을 누름 | 그 질문은 「끝나기 전에 답함」으로 적고 가장 긴 침묵에서 뺍니다 |
| 자료 받기가 2.5초를 넘김 | 「자료를 받는 중입니다」라고 알리고 15초에 멈춘 뒤 다시 누르게 합니다 |
| 20초 동안 조용함 | 20초에서 멈추고 답을 고르게 합니다 |
| 복사나 그림 저장이 막힘 | 메일 글을 골라 두거나, 저장이 막혔다고 버튼에 적습니다 |

말 시작은 정해 둔 크기가 아니라 질문이 나오는 동안 들은 방의 소리를 기준으로 찾습니다. 합성 음성 3종과 소음 3가지로 잰 흔들림은 [docs/voice-check.md](docs/voice-check.md)에 있습니다. 실제 사람 목소리로는 아직 재지 않았습니다.

마이크 소리는 크기만 재고 버립니다. 녹음도 전송도 없습니다(`js/silence.js`에 전송 코드가 없는지 시험이 검사).

## 디자인

장면은 둘입니다. 밤에 걸려 온 전화(**어두운 통화 화면**)와 끊고 남는 종이. 종이에 옮겨 적듯 띠와 메일만 남깁니다.

- **그림**: 뉴욕 아침 9시의 바이어와 서울 밤 11시의 나를 전화선 하나가 잇습니다. 직접 그린 SVG(`js/scene.js`)이고, 빨간 줄의 길이가 곧 조용했던 초입니다.
- **색**: 빨강은 침묵과 틀린 말, 초록은 입을 뗀 순간과 내가 할 말, 노랑은 바이어 쪽(바이어 귀로 듣기, 만나는 날, 미국 AI 목록에 있는 브랜드). 전부 `css/tokens.css`에 있습니다. 보라·파랑 그라데이션, 이모지 아이콘, 색 띠를 두른 카드, 숫자 상자 격자는 쓰지 않습니다.
- **글꼴**: 문장은 Pretendard, 초와 시각은 IBM Plex Mono.
- **숫자를 그림으로**: AI 답 한 편을 네모 한 칸으로 그립니다. 6칸 중 4칸, 42칸 중 0칸이 세지 않아도 보입니다. 54곳 가운데 있음 21, 판정 불가 1, 찾지 못함 32도 같은 방식입니다.
- **순서**: 한 구역에 할 말은 하나. 센 방법, 한계, 측정값은 제목 있는 접기 안에 두어 첫 HTML에는 모두 있고 화면은 비웁니다.
- **여백**: 그림자와 카드를 쓰지 않고 바탕색, 간격, 가는 선으로 나눕니다. 좌우 22px, 구역 사이 56px.
- **첫 화면에서 고르는 칸은 하나, 큰 단추도 하나**: 「내 브랜드」와 「받기」. 바이어 귀로 듣기는 테두리만 있는 작은 단추로 둡니다.
- **엄지**: 통화 버튼은 모두 화면 맨 아래, 높이 52px 이상. 폭 7가지 측정표는 [docs/phone-check.md](docs/phone-check.md).

390×844 화면을 열어 잰 첫 화면 순서(`scripts/phone-check.mjs`, y는 위에서 px):

```
y   16  높이  21  측정일과 다음 갱신일
y   51  높이  83  제목
y  146  높이  56  무엇을 하는 서비스인지 한 줄
y  212  높이 146  두 도시 그림
y  366  높이  50  바이어 귀로 듣기
y  430  높이  52  내 브랜드 고르기
y  492  높이  50  고른 브랜드의 측정값 한 줄
y  556  높이  77  그래서 바이어가 묻는 말
y  648  높이  92  받기
y  753  높이 928  측정값이 질문, 초, 메일이 되는 네 칸
------  y 844 첫 화면 끝
y 1561  높이  77  메일에 남는 줄
y 1695  높이  96  첫 질문, 마이크(접음)
y 1906  높이 991  끊고 남는 종이
y 2781  높이  54  메일 복사
y 2897  높이 717  틀리게 말한 AI 답
y 3626  높이 392  미팅 날짜, 달력
y 4019  높이 971  품목 비교
y 4989  높이 984  「Korean」 유무
y 6037  높이 478  54곳 가운데 32곳
y 6516  높이 970  브랜드 셋 비교
```

폭이 바뀌면 이렇게 달라집니다.

```css
:root { --night: #12161a; --ivory: #f5f1e8; --paper: #f7f5ef; --hush: #ff6a4d; --pick: #1a7a49; --dawn: #f4c95d; }
/* 기본은 휴대폰 한 칸: 그림, 내 브랜드, 측정값, 질문, 받기, 네 칸이 위에서 아래로 */
@media (max-width: 599px) and (max-height: 700px) { .h-top > .ear .scene { width: 46%; } } /* 짧은 화면은 그림을 줄여 받기를 첫 화면에 둠 */
@media (min-width: 960px) { .h-top { display: grid; grid-template-columns: 1fr 1.12fr; } } /* 넓은 화면은 왼쪽 그림, 오른쪽 전화, 네 칸은 아래에 가로로 */
.h-pick select { min-height: 52px; font-size: 1rem; } /* 손가락 높이, iOS에서 확대되지 않는 16px */
```

폭 7가지에서 가로 넘침 0px, 44px보다 낮은 단추 없음. 접힌 곳까지 펼친 첫 화면 글자를 하나씩 잰 대비는 모두 WCAG AA 이상입니다.

## 코드

| 파일 | 하는 일 |
|---|---|
| `js/silence.js` | 말 시작 찾기, 침묵 띠 그리기, 근거 문헌 |
| `js/scene.js` `js/ear.js` | 두 도시 그림, 바이어 귀로 듣기 |
| `js/word.js` | 답변 원문에서 「Korean」 유무별로 세기 |
| `js/names.js` `scripts/build-names.mjs` | 품목마다 한국 브랜드가 나온 답 세기, 집계표 만들기 |
| `js/brandcheck.js` `js/wrong.js` | 브랜드를 모든 품목과 대조하기, 틀린 AI 답 |
| `js/plan.js` | 미팅 날짜, 달력 파일 |
| `js/flow.js` | 측정값, 질문, 초, 메일 줄을 잇는 첫 화면의 네 칸 |
| `js/callui.js` | 통화 화면, 다시 받기, 그림 저장 |
| `js/call.js` `js/answer.js` | 측정값에서 질문·답·메일 만들기 |
| `js/home.js` `css/home.css` `css/call.css` | 첫 화면, 통화 화면 |
| `scripts/prerender.mjs` | 첫 화면과 자료실을 HTML로 미리 그리기 |

```bash
npm test          # 시험 88개
npm start         # http://localhost:8080
npm run prerender # 저장 데이터로 화면 다시 그리기
```

## 쓴 AI 도구

코드와 글의 초안, 시험 작성, 자료 대조에 Claude를 썼습니다. 숫자는 AI가 지은 것이 아니라 저장된 GenRank.com 응답과 UN Comtrade에서 코드로 센 값입니다. 바이어와 담당자의 목소리는 브라우저와 윈도의 합성 음성입니다. 바이어는 가상 인물이고, 통화 중에 새로 만드는 AI 문장은 없습니다.

새 측정 받기는 `GENRANK_API_KEY` 환경변수로만 합니다. 여권·준비표 등 지난 판의 기능 설명은 [docs/HISTORY.md](docs/HISTORY.md)에 있습니다.
