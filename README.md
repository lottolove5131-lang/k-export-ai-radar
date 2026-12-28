# 내일 만날 바이어가 오늘 밤 전화합니다

미국 바이어의 영어 질문을 받고 **입을 떼기까지 몇 초 조용했는지** 재는 수출 담당자용 전화 연습입니다. 끊으면 영문 후속 메일이 남습니다.

**열기**: https://lottolove5131-lang.github.io/k-export-ai-radar/ · [시연 영상 3분 1초](https://youtu.be/Y_ufUQFG8Go) · **출처: GenRank.com** ([한국 순위](https://www.genrank.com/ko-kr/c/products-beauty-skincare), [북미 순위](https://www.genrank.com/en-us/c/products-beauty-skincare))

> **데이터에서 찾은 사실**: 미국 AI가 [Coway](https://www.genrank.com/en-us/e/coway-airmega-ap-1512hh-mighty)를 말한 답 14편 중 한국 회사라고 밝힌 답은 **0편**, 한국 브랜드가 나온 164편 중 **122편**에 Korea, Korean, K-beauty가 없습니다.

## 쓴 GenRank.com API 경로 (v2)

| API 경로 | 화면에서 쓰는 곳 | 저장 |
|---|---|---|
| `GET /api/v2/categories/{key}/rankings` | 순위, 고른 브랜드 측정값 | `data/call.json` |
| `GET /api/v2/categories/{key}/matrix` | AI별 언급, 바이어 질문 | `data/call.json` |
| `GET /api/v2/categories/{key}/citations` | 답에 쓴 매체 | `data/categories/` |
| `GET /api/v2/categories/{key}/questions` | 질문 목록과 링크 | `data/answers.json` |
| `GET /api/v2/questions/results` | 읽어 주는 답변 원문 | `data/answers.json` |
| `GET /api/v2/entities/{slug}` | 브랜드 정보 | `data/categories/` |
| `GET /api/v2/entities/{slug}/graph` | 함께 언급된 이름 | `data/categories/` |
| `GET /api/v2/runs` | 측정 주 | 화면의 측정 표시 |

## 휴대폰 화면

<p><img src="docs/phone-1-first.png" width="240" alt="휴대폰 첫 화면: 출처 GenRank.com, 바이어 귀로 듣기, 받기"> <img src="docs/phone-2-call.png" width="240" alt="통화 화면: 침묵 초시계"> <img src="docs/phone-10-origin.png" width="240" alt="한국을 밝힌 답 0편 막대"></p>

390px에서 「받기」까지 첫 화면에 들어오고, 320~1440px 7가지 폭에서 가로 넘침 0px, 44px보다 낮은 단추 없음([측정표](docs/phone-check.md), 크롬 휴대폰 모드이며 실제 기기는 아님).

바이어의 질문은 모두 측정값에서 나오고, 데이터가 없으면 그 질문은 건너뜁니다. 호출 코드는 [scripts/fetch.mjs](scripts/fetch.mjs)와 [scripts/fetch-answers.mjs](scripts/fetch-answers.mjs), 응답은 `data/`에 저장해 쓰고 측정 주가 바뀌면 [refresh.yml](.github/workflows/refresh.yml)이 다시 받습니다.

## 실행 방법

Node 20 이상만 있으면 됩니다. `npm install`과 API 키는 필요 없습니다. 저장해 둔 GenRank.com 응답으로 모두 돌아갑니다.

```bash
git clone https://github.com/lottolove5131-lang/k-export-ai-radar && cd k-export-ai-radar
npm start    # 브라우저에서 http://localhost:8080 을 엽니다
npm run facts    # 아래 「찾은 사실」의 숫자를 집계표에서 다시 셉니다
npm test     # 시험 102개
```

새 측정을 받을 때만 키를 환경변수로 넣습니다: `GENRANK_API_KEY=... npm run fetch && npm run prerender`

## 안정성: 느리거나, 비었거나, 오류일 때

느린 응답은 [js/states.js:4](js/states.js#L4) `function withSlowNotice`가 알립니다. 통화와 브랜드 바꾸기에 쓰는 자료는 모두 이 함수를 거쳐 받습니다.

```js
export const SLOW_MS = 2500;

export async function withSlowNotice(job, show, again) {
  const slow = setTimeout(() => show(SAY.slow), SLOW_MS);
  try {
    const result = await job;
    show('');
    return result;
  } catch (error) {
    show(failText(error, again), true);
    return null;
  } finally {
    clearTimeout(slow);
  }
}
```

| 상황 | 화면에 뜨는 말 | 코드 | 시험 |
|---|---|---|---|
| 응답이 2.5초를 넘음 | 「자료를 받는 중입니다. 연결이 느리면 15초까지 걸립니다.」 | [js/states.js:5](js/states.js#L5) `show(SAY.slow)` | 느린 응답 |
| 15초 동안 응답 없음 | 「15초 동안 응답이 없어 멈췄습니다. 인터넷 연결을 보고 「받기」를 다시 눌러 주세요.」 | [js/states.js:11](js/states.js#L11) `show(failText(error, again), true)` | 응답 없음 |
| 오류 응답, 끊긴 연결 | 「자료를 받지 못했습니다. 인터넷 연결을 보고 「받기」를 다시 눌러 주세요.」 | [js/states.js:28](js/states.js#L28) `const failText` | 오류 |
| 빈 결과(측정값 없는 브랜드) | 「이 브랜드는 저장된 GenRank.com 측정값이 없습니다. 다른 브랜드를 골라 주세요.」 | [js/callui.js:428](js/callui.js#L428) `SAY.empty` | 빈 결과 |
| 답변 원문만 못 받음 | 「AI 답변 원문을 받지 못해, 원문을 읽어 주는 질문은 빼고 전화합니다.」 | [js/callui.js:453](js/callui.js#L453) `SAY.noAnswer` | 빈 결과 |
| GenRank API 갱신 실패 | 「새 측정을 아직 받지 못했습니다. 지난 측정을 그대로 보여 줍니다.」 | [js/callui.js:761](js/callui.js#L761) `function markStale` | 늦은 측정 |

실패하면 「받기」 아래에 **「다시 시도」** 단추가 뜹니다([js/callui.js:408](js/callui.js#L408) `data-retry-load`). 근거 자료실(room.html)도 2.5초가 넘으면 같은 안내를 띄우고 15초에 멈춥니다([js/app.js:41](js/app.js#L41) `SAY.slow`, [js/data.js:11](js/data.js#L11) `AbortSignal.timeout`).

같은 문구가 첫 HTML의 「늦거나 안 되면 이렇게 알립니다」에도 있습니다. 시험은 [test/states.test.mjs](test/states.test.mjs), 실제로 늦추고 끊어 찍은 화면은 [docs/states.md](docs/states.md). API 키는 GitHub Actions의 비밀 값에서만 읽고 브라우저로 보내지 않습니다.

## 데이터에서 찾은 사실 두 가지

순위표에는 없고, GenRank.com이 기록한 미국 AI 답 1,162편의 원문을 세어야 나오는 사실입니다(북미 2026-11-29 주).

**1. 미국 AI는 한국 브랜드를 말하면서 한국 것이라고 밝히지 않습니다.** 질문에 「Korean」이 없는 답 가운데 한국 브랜드가 나온 164편을 읽었습니다.

| 브랜드 | 이름이 나온 답 | 한국을 밝힌 답 | GenRank.com 쪽 |
|---|---|---|---|
| Coway | 14 | **0** | https://www.genrank.com/en-us/e/coway-airmega-ap-1512hh-mighty |
| Winix | 11 | **0** | https://www.genrank.com/en-us/e/winix-5530 |
| LG | 10 | **0** | https://www.genrank.com/en-us/e/lg-2 |
| Laneige | 21 | 5 | https://www.genrank.com/en-us/e/laneige |
| Cosrx | 26 | 10 | https://www.genrank.com/en-us/e/cosrx |

가전 답은 39편 중 1편뿐이고, 그 1편도 쌀 품종을 말한 문장입니다. 그래서 첫 화면은 전화 첫마디로 "We're a Korean company. Your AI may have left that out."을 권합니다.

**2. 미국 AI가 자주 말하는 한국 화장품이 한국 AI 순위에는 없습니다.** [Biodance](https://www.genrank.com/en-us/e/biodance)(20편)와 [Beauty of Joseon](https://www.genrank.com/en-us/e/beauty-of-joseon)(18편)은 미국 AI의 화장품 답에 세 번째, 네 번째로 자주 나온 한국 브랜드인데, 한국 AI의 화장품 12개 품목 10위 안 이름 120개에는 한 번도 없습니다.

**다시 세기**: `npm run facts`가 [data/answers_index.csv](data/answers_index.csv)(답마다 한 줄, `says_korea` 칸)와 `data/categories/`에서 위 숫자를 그대로 냅니다. **한계**: 링크 주소까지 Korea, K-beauty, Seoul 같은 말이 하나라도 있으면 밝힌 것으로 쳤습니다. 다른 나라 브랜드도 국적은 잘 나오지 않아(La Roche-Posay 110편 중 프랑스 5편) 한국만 숨긴다는 뜻은 아닙니다(이 줄과 쌀 문장은 답변 원문에서 셌고 [docs/NUMBERS.md](docs/NUMBERS.md)에 대조가 있습니다). Coway와 Winix 주소는 그 브랜드의 제품 쪽입니다. 한국 순위는 10위까지만 견주었습니다.

## 화면의 숫자와 GenRank.com 쪽

숫자와 인용 옆 링크가 가는 주소입니다. 브랜드를 바꾸면 그 브랜드의 품목 쪽으로 바뀝니다.

| 화면 자리 | 데이터가 나온 GenRank.com 쪽 |
|---|---|
| 첫 화면: 한국 AI 3위(Round Lab) | https://www.genrank.com/ko-kr/c/products-beauty-skincare |
| 첫 화면: 북미 25위, 답 48편 중 4편 | https://www.genrank.com/en-us/c/products-beauty-skincare |
| 한국을 밝히지 않는 답: 브랜드 11곳 | https://www.genrank.com/en-us/e/cosrx 처럼 브랜드마다 한 쪽 |
| 신라면을 틀리게 말한 답 | https://www.genrank.com/en-us/q/instant-noodles-ready-meals, https://www.genrank.com/en-us/q/instant-meals-offer-value-money |
| 「Korean」이 든 질문의 답 6편 중 4편 | https://www.genrank.com/en-us/q/korean-skincare-brands |
| 품목 비교: 마스크팩 24편 중 22편 | https://www.genrank.com/en-us/c/products-beauty-masks |
| 바이어가 읽어 주는 답변 원문 | 답마다 그 질문 쪽 (예: https://www.genrank.com/en-us/q/instant-noodles-ready-meals) |

## 품목·브랜드마다 따로 열리는 주소

품목 36쪽과 브랜드 85쪽은 쪽마다 주소, 제목, 설명(meta description), 공유 그림(og:image)이 서로 다르고 첫 HTML에 들어 있습니다.

쪽마다 다른 제목은 [scripts/prerender.mjs:18](scripts/prerender.mjs#L18) `const meta =` 가 쪽을 그릴 때 넣습니다. 전체 주소는 [sitemap.xml](sitemap.xml), 첫 화면 아래 「품목별 쪽」에서도 열립니다.

```js
page = meta(page, { title: `${c.name_ko} — 북미 AI 추천 속 한국 브랜드 · 바이어 전화 근거 자료`, desc: ..., path: `c/${key}.html`, image: `og/${key}.png` });
```

| 쪽 | 주소 | 제목 |
|---|---|---|
| 품목(스킨케어) | [c/products-beauty-skincare.html](https://lottolove5131-lang.github.io/k-export-ai-radar/c/products-beauty-skincare.html) | 스킨케어 — 북미 AI 추천 속 한국 브랜드 · 바이어 전화 근거 자료 |
| 품목(차) | [c/products-food-tea.html](https://lottolove5131-lang.github.io/k-export-ai-radar/c/products-food-tea.html) | 차(티) — 북미 AI 추천 속 한국 브랜드 · 바이어 전화 근거 자료 |
| 브랜드(Round Lab) | [prep/products-beauty-skincare--round-lab.html](https://lottolove5131-lang.github.io/k-export-ai-radar/prep/products-beauty-skincare--round-lab.html) | Round Lab의 미국 AI 여권 — 입국 도장 4/6 · 가중치 기준 64% · 스킨케어 · 바이어 전화 근거 자료 |

## 휴대폰 배치와 폭별 규칙

390×844 크기의 크롬 휴대폰 모드에서 찍은 화면입니다. 실제 기기에서 찍은 것은 아닙니다.

| 화면 폭 | 배치 규칙 | CSS |
|---|---|---|
| 599px까지(휴대폰 390px 포함) | 한 줄기. 그림은 폭의 66%, 그 아래 듣기 단추, 브랜드, 질문, 「받기」 | [css/home.css:270](css/home.css#L270) `@media (max-width: 599px) { .h-top > .ear .scene { width: 66%` |
| 599px까지, 높이 700px 이하 | 그림을 46%로 줄이고 질문 미리보기를 숨겨 「받기」를 첫 화면에 둠 | [css/scene.css:38](css/scene.css#L38) `.h-top > .ear .scene { width: 46%; }` |
| 350px까지 | 메일 단추를 한 칸으로, 「받기」를 80px로 | [css/home.css:85](css/home.css#L85) `@media (max-width: 350px)` |
| 760px부터 | 표와 글의 폭을 764px로 묶음 | [css/home.css:231](css/home.css#L231) `.h-names { max-width: 764px; }` |
| 960px부터 | 첫 화면 두 칸, 네 칸 흐름을 가로로 | [css/home.css:278](css/home.css#L278) `grid-template-columns: 1fr 1.12fr` |

한글은 어절에서만 줄을 바꿉니다(`word-break: keep-all`). 320, 360, 375, 390, 412, 768, 1440px에서 첫 화면부터 첫 침묵까지 눌러 보니 가로 넘침 0px, 44px보다 낮은 단추 없음([측정표](docs/phone-check.md)). 390×844에서 잰 순서:

```
위에서 높이  자리 (px, 390x844에서 잰 값)
   16    46  측정일과 다음 갱신일
   70    83  제목
  165    56  무엇을 하는 서비스인지 한 줄
  231   146  두 도시 그림
  385    50  바이어 귀로 듣기
  449    52  내 브랜드 고르기
  511    53  고른 브랜드의 측정값 한 줄
  578    77  그래서 바이어가 묻는 말
  670    92  받기
  776    47  데이터에서 찾은 사실 한 줄
  917  1118  측정값이 질문, 초, 메일이 되는 네 칸
 1888    77  메일에 남는 줄
 2049   415  첫 질문, 마이크(접음)
 2579  1126  끊고 남는 종이
 3588    54  메일 복사
 3704  1427  한국 회사라고 밝히지 않는 AI 답
 5131   750  틀리게 말한 AI 답
 5893   937  미팅 날짜, 달력
 6831  1053  품목 비교
 7884  1047  「Korean」 유무
 8995   535  54곳 가운데 32곳
 9530   984  브랜드 셋 비교
```

## 심사 항목마다 볼 곳

| 항목 | 화면 | 코드 |
|---|---|---|
| 독창성 | 첫 화면 「바이어 귀로 듣기」, 끊은 뒤 「이 침묵을 동료에게 들려주기」 | [js/ear.js:80](js/ear.js#L80) `function playEar`, [js/share.js:6](js/share.js#L6) `function hearLink` |
| 데이터 | 마이크로 잰 초 + GenRank 답변 원문. 「Coway 14편 중 한국이라고 밝힌 답 0편」, 「신라면을 틀리게 말한 답 14편 중 3편」, 「54곳 중 32곳」, 「마스크팩 22편, 바디케어·베이스 메이크업 0편」 | [js/origin.js:11](js/origin.js#L11) `function countOrigin`, [js/silence.js:24](js/silence.js#L24) `function speechAt`, [js/word.js:8](js/word.js#L8) `function countWord` |
| 사용자와 문제 | 미팅 전날 밤, 혼자 연습할 때. 맨 위의 다음 갱신일, 전날 밤 9시 달력, 지난번보다 줄어든 초, 이번 주 한국 순위가 바뀐 브랜드 목록 | [js/plan.js:18](js/plan.js#L18) `function icsFor` |
| 핵심 기능 | 「내 브랜드」를 바꾸면 측정값, 질문, 메일이 함께 바뀜. 「받기」 → 통화 → 메일 복사 | [js/callui.js:697](js/callui.js#L697) `function swapBrand`, [js/call.js:407](js/call.js#L407) `function callTurn` |
| 디자인 | 침묵의 길이가 곧 빨간 전화선의 길이. 위 「휴대폰 배치」 | [js/scene.js:31](js/scene.js#L31) `function sceneSvg`, [css/tokens.css](css/tokens.css) |
| 검색 노출 | 품목 36쪽(`c/`), 브랜드 85쪽(`prep/`)마다 주소, 제목, 설명, 공유 그림 | [scripts/prerender.mjs:18](scripts/prerender.mjs#L18) `const meta =` |
| GenRank 연결 | 숫자와 인용 바로 옆의 GenRank.com 품목·브랜드·질문 링크(아래 주소 표), 측정 주 | [js/labels.js:56](js/labels.js#L56) `const srcLink` |
| 안정성 | 위 「안정성」 표 | [js/states.js](js/states.js) |

## 다른 점

- **재는 것은 브랜드가 아니라 나입니다.** GenRank.com 순위로 바이어가 전화를 걸고, 화면에는 내가 조용했던 초가 남습니다.
- **내 침묵을 상대 귀로 듣습니다.** 바이어 질문, 내가 조용했던 시간, 첫마디가 실제 길이로 이어집니다. 마이크 없이 첫 화면에서 바로 됩니다.
- **그 침묵을 링크로 보냅니다.** 받은 동료는 단추 하나로 같은 4.0초를 겪습니다. 녹음 파일은 없고 주소에 브랜드, 질문, 초만 들어갑니다.

## 화면

<p><img src="docs/phone-1-first.png" width="200" alt="첫 화면: 측정일, 두 도시와 4.0초의 빨간 전화선, 내 브랜드 고르기, 받기"> <img src="docs/phone-2-ear.png" width="200" alt="바이어 귀로 듣기: 1.9초째 조용합니다"> <img src="docs/phone-2-call.png" width="200" alt="통화 중: 침묵 초시계가 0.7초 선을 넘은 순간"> <img src="docs/phone-7-wrong.png" width="200" alt="미국 AI가 신라면을 틀리게 말한 답 3건: 원문, 확인한 사실, 전화에서 할 말"> <img src="docs/phone-8-names.png" width="200" alt="품목 비교: 마스크팩 답 24편 중 22편에 한국 브랜드, 바디케어와 베이스 메이크업 답 96편 중 0편"> <img src="docs/phone-5-word.png" width="200" alt="「Korean」이 든 질문의 답 6편 중 4편, 없는 질문의 답 42편 중 0편을 네모로 그린 화면"> <img src="docs/phone-6-plan.png" width="200" alt="미팅 날짜를 넣으면 전날 밤 9시 알림을 달력에 넣는 노란 구역"> <img src="docs/phone-3-mail.png" width="200" alt="끊은 뒤: 질문별 침묵 띠와 가장 긴 침묵"> <img src="docs/phone-4-mine.png" width="200" alt="끊은 뒤: 내 침묵 띠와 바이어 귀로 듣기"> <img src="docs/phone-9-share.png" width="200" alt="끊은 화면: 이 침묵을 동료에게 들려주기"></p>

## 측정값이 전화가 되는 길 (Round Lab, 스킨케어)

| 1. GenRank.com 측정값 | 2. 바이어 질문 | 3. 내 침묵 | 4. 메일에 남는 줄 |
|---|---|---|---|
| 한국 AI 3위. 구글 AI 개요 0/8편, MS Copilot 0/8편, 나머지 네 AI 1/8편씩 | If you're number 3 in Korea, why do Google AI Overviews and Microsoft Copilot miss you? | 4.0초, 다시 받고 1.2초([합성 음성으로 잰 기록](docs/tape.md)) | Not yet mentioned by Google AI Overviews (0/8, 28% weight) and Microsoft Copilot (0/8, 8% weight). |

## 한 번 써 보면

마이크를 켜기 전에도 됩니다. 첫 화면의 **「바이어 귀로 듣기」**를 누르면 4.0초 침묵과 1.2초 침묵을 견줘 들을 수 있습니다.

1. 첫 화면에서 **내 브랜드**를 고릅니다. 바로 아래 한 줄이 그 브랜드의 측정값으로 바뀝니다(예: 「한국 AI 3위, 북미 25위. 미국 AI의 스킨케어 답 48편 중 4편에 이름이 나옵니다」). **받기**를 누릅니다. 바이어가 GenRank.com 측정값으로 묻습니다. 가운데 질문에서는 미국 AI의 **답변 원문**을 그대로 읽어 줍니다.
2. 바이어 말이 끝난 순간부터 초가 올라갑니다. 내가 소리를 내면 멈춥니다. 0.7초를 넘기면 먼저 뗄 수 있는 짧은 첫마디가 뜹니다.
3. 끊으면 **침묵 띠**가 나옵니다. **「바이어 귀로 듣기」**를 누르면 바이어 질문, 내가 조용했던 초, 첫마디가 실제 길이로 이어져 들립니다. 가장 오래 조용했던 질문 하나만 다시 받아 초를 줄입니다.
4. **「이 침묵을 동료에게 들려주기」**로 링크를 보내면, 받은 사람도 같은 질문 뒤의 그 침묵을 듣습니다.
5. 고른 말로 쓴 영문 메일을 복사하거나 메일 앱으로 엽니다.
6. **미팅 날짜**를 넣으면 전날 밤 9시 알림을 달력 파일(.ics)로 받습니다. 다시 열면 며칠 남았는지와 지난번 내 초가 보입니다.

## 왜 침묵인가 (원문을 열어 확인한 자료)

| 자료 | 확인한 내용 | 서비스에 쓴 자리 |
|---|---|---|
| Bögels, Kendrick & Levinson (2015), [Never Say No…](https://doi.org/10.1371/journal.pone.0145474), PLOS ONE 10(12) | 영어 연구를 인용: 0.7초 이상 늦은 답의 약 3분의 2가 거절 쪽 | 띠와 초시계의 0.7초 선 |
| Kohtz & Niebuhr (2017), [How long is too long?](https://www.isca-archive.org/interspeech_2017/kohtz17_interspeech.html), INTERSPEECH | 청취자 28명, 「네」도 0.6→0.8초에서 뚜렷하게 덜 내켜 하는 답으로 들림 | 0.7초를 넘기면 첫마디 표시 |
| van Os, de Jong & Bosker (2020), [Fluency in Dialogue](https://doi.org/10.1111/lang.12416), Language Learning 70(4) | 외국인 화자는 늦은 답만 유창성 점수가 낮아짐(차이는 작음) | 발음 대신 침묵을 잼 |
| Stivers 외 (2009), [Universals and cultural variation in turn-taking](https://pmc.ncbi.nlm.nih.gov/articles/PMC2705608/), PNAS 106(26) | 한국어·영어 포함 10개 언어, 질문 뒤 평균 0.21초 | 견줄 값 |
| KOTRA (2023), [수출, 더 이상 어렵지 않아요](https://dl.kotra.or.kr/pyxis-api/2/digital-files/fa976ba5-c4b8-43de-83e8-a5279acd590f) 46·59쪽 | 바이어 질문을 미리 준비, 메일은 당일~다음날 회신 | 질문 연습과 메일 |

**한계**: 실험들은 요청·제안에 대한 짧은 답을 다뤘고 독일어·네덜란드어가 섞여 있습니다. 숫자를 묻는 질문은 원래 더 오래 걸립니다. 그래서 0.7초는 합격선이 아니라 눈금이고, 실제 바이어의 판단을 예측하지 않습니다.

## 데이터에서 찾은 것 더 보기

**품목끼리 견주어 찾은 것**: 미국 AI의 답 1,162편에서 한국 브랜드 131곳의 이름을 찾았습니다. 마스크팩 답은 24편 중 **22편**에 한국 브랜드가 나오는데, 바디케어와 베이스 메이크업 답은 96편 중 **0편**입니다. 24개 품목 중 8개 품목의 답 402편에는 한 번도 나오지 않습니다. 이름 목록은 `js/names.js`, 답마다의 결과는 `data/answers_index.csv`(질문, AI, 측정일, 나온 브랜드)에 있어 누구나 다시 셀 수 있습니다. 목록에 없는 브랜드는 놓칠 수 있고, 이름이 나왔다고 추천했다는 뜻은 아닙니다.

**AI별 언급 수를 바로잡은 일**: 순위표에는 한 브랜드가 「Cuckoo」, 「Cuckoo CR-0655F」처럼 여러 이름으로 나뉘어 있는데 앞 판은 맨 위 이름 하나만 셌습니다. 그래서 Cuckoo가 ChatGPT에 없다고 적었지만 원문에는 있었습니다. 답변 원문과 다시 맞춰 브랜드 86건 중 7건(Cuckoo, LG, Samsung, Round Lab 선케어, Sulwhasoo, Aestura, Ottogi)의 언급 수를 고쳤습니다(`scripts/build-mentions.mjs`).

**틀린 답 찾기**: 라면·간편식 답 가운데 신라면이나 농심이 나온 14편을 읽고 농심 USA 공식 쪽과 견줘, 사실과 다른 답 3건을 찾았습니다. Gemini는 신라면을 「Ottogi or Nongshim」이라 적었고, Gemini와 Google AI Mode는 소 사골 국물인 미국 판매 신라면 블랙을 돼지 사골이라고 적었습니다. 첫 화면에 원문, 측정일, 공식 쪽 링크, 전화에서 고쳐 말할 영어 한 줄을 함께 둡니다(`data/wrong_answers.json`).

**답변 원문을 세어 찾은 것**: 미국 AI의 스킨케어 답 48편에서 Round Lab은 「Which **Korean** skincare brands are the best?」라는 질문 하나에서만 나왔습니다(6편 중 4편). 「Korean」이 없는 질문 7개의 답 42편에는 0번입니다. 순위표의 「북미 25위」만 봐서는 알 수 없습니다. 세는 코드는 `js/word.js`, 결과는 `data/korean_word.json`(24개 품목, 질문 194개, 답 1,162편)입니다. 「Korean」이 든 질문은 1개뿐이고 나머지는 묻는 내용도 달라, 그 단어 때문이라고 증명한 것은 아닙니다.

**엮어서 찾은 것**: 한국 AI가 꼽은 54곳 중 **32곳은 미국 AI 순위에서 이름을 찾지 못했습니다**(21곳 있음, 1곳 판정 불가, 북미 38개 품목의 이름 8,875개와 대조). UN Comtrade 2024년 수출액과 겹치면, 대미 수출 13.1억 달러인 기초 화장품에서도 13곳 중 5곳이 그렇습니다. 앞 판은 한 품목의 목록만 보고 「없음」을 8곳 많게 적었습니다. 브랜드마다의 판정과 고친 내역은 [docs/BRAND_CHECK.md](docs/BRAND_CHECK.md)에 있습니다.

**숫자 확인**: 화면의 숫자를 원자료에서 따로 다시 센 표가 [docs/NUMBERS.md](docs/NUMBERS.md), 저장값과 API의 대조가 [docs/VERIFY.md](docs/VERIFY.md)입니다. 한국 순위는 매주, 북미 답변은 매달 자동으로 다시 받습니다.

## 통화 중에 막힐 때

| 상황 | 화면 |
|---|---|
| 마이크를 거절했거나 없음 | 「말 시작」 버튼으로 잽니다. 나머지는 같습니다 |
| 마이크 허용 창에 12초 동안 답이 없음 | 버튼 방식으로 전화를 시작합니다 |
| 소리가 안 나오는 브라우저 | 읽는 데 걸리는 시간만큼 기다린 뒤 초를 셉니다 |
| 질문이 끝나기 전에 답을 누름 | 그 질문은 「끝나기 전에 답함」으로 적고 가장 긴 침묵에서 뺍니다 |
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
- **390px에서 재는 법**: `scripts/phone-check.mjs`가 위 배치표의 y와 높이를 px로 잽니다.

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
| `js/origin.js` `scripts/facts.mjs` | 한국을 밝힌 답 세기, 찾은 사실 다시 세기 |
| `js/word.js` | 답변 원문에서 「Korean」 유무별로 세기 |
| `js/names.js` `scripts/build-names.mjs` | 품목마다 한국 브랜드가 나온 답 세기, 집계표 만들기 |
| `js/brandcheck.js` `js/wrong.js` | 브랜드를 모든 품목과 대조하기, 틀린 AI 답 |
| `js/plan.js` | 미팅 날짜, 달력 파일 |
| `js/flow.js` | 측정값, 질문, 초, 메일 줄을 잇는 첫 화면의 네 칸 |
| `js/callui.js` | 통화 화면, 다시 받기, 그림 저장 |
| `js/states.js` | 늦음, 멈춤, 오류, 빈 결과 때의 말 |
| `js/share.js` | 침묵을 링크에 담고 읽기 |
| `js/call.js` `js/answer.js` | 측정값에서 질문·답·메일 만들기 |
| `js/home.js` `css/home.css` `css/call.css` | 첫 화면, 통화 화면 |
| `scripts/prerender.mjs` | 첫 화면과 자료실을 HTML로 미리 그리기 |

`npm run prerender`는 저장 데이터로 화면을 다시 그립니다.

## 쓴 AI 도구

코드와 글의 초안, 시험 작성, 자료 대조에 Claude를 썼습니다. 숫자는 AI가 지은 것이 아니라 저장된 GenRank.com 응답과 UN Comtrade에서 코드로 센 값입니다. 바이어와 담당자의 목소리는 브라우저와 윈도의 합성 음성입니다. 바이어는 가상 인물이고, 통화 중에 새로 만드는 AI 문장은 없습니다.

새 측정 받기는 `GENRANK_API_KEY` 환경변수로만 합니다. 여권·준비표 등 지난 판의 기능 설명은 [docs/HISTORY.md](docs/HISTORY.md)에 있습니다.
