# 수출 AI 레이더 — 미국 AI는 우리 카테고리에서 한국 브랜드를 추천할까?

**바이어 미팅 전 한 장: 한국 브랜드를 고르면 「미국 AI 답에 실리려면 어디에 무엇을 올려야 하는지」 체크리스트 한 쪽을 만들어 주는 도구입니다.** 한국 화장품·식품·가전 회사의 해외영업·수출 담당자가 북미 바이어를 만나기 전날, 우리 브랜드가 한국 AI에서는 추천되는데 북미 AI(ChatGPT·구글 AI·Claude 등 6곳)에서는 왜 안 나오는지, 무엇부터 할지를 인쇄해 들고 갑니다.

## 이번에 새로 바뀐 것 (2026-12-22)

1. **빈 땅 수출 준비 체크리스트 86쪽** — 한국 AI 추천 10위 안인데 북미 AI 추천 15위 밖인 한국 브랜드 86개(24개 카테고리)마다 정적 한 쪽(`prep/<카테고리>--<브랜드>.html`). 첫 화면 맨 위가 이 체크리스트 고르기입니다. 항목은 전부 저장된 GenRank API 응답에서 계산합니다:
   - ☐ 먼저 올릴 곳: 북미 AI가 그 카테고리에서 가장 많이 인용한 사이트 5곳, 인용 답 수·AI 수, AI가 실제 근거로 든 대표 기사, 그 기사 제목에 우리 브랜드 이름이 있는지, 그 사이트의 카테고리 글 찾기 링크
   - ☐ 먼저 간 한국 브랜드(또는 북미 1위)가 실린 곳과 1번과 겹치는 사이트
   - ☐ 따라잡을 차이: 북미 1~3위, 1위의 언급 횟수(답 n개 중 m회), 같은 카테고리 한국 브랜드의 언급 횟수, 1위 브랜드와 같은 답에 함께 나온 기록
   - ☐ AI 서비스별로 어디서 빠졌나(1위 언급·한국 브랜드 언급·출처를 단 답, AI별 가중치)
   - ☐ 한국 AI 근거 사이트와 북미 AI 근거 사이트의 겹침
   - 지난 측정 대비 변화(한국 주간 순위), 다음 자동 갱신일, 모든 항목의 GenRank 카테고리·브랜드 페이지 링크, 인쇄 버튼, 체크 표시 저장(이 기기)
2. **화면 숫자 = API 응답 대조 36/36** — `scripts/verify.mjs`가 저장본을 GenRank API v2에 다시 물어 북미 순위·한국 순위·인용 사이트·측정 주를 대조한 결과, **36개 카테고리 전부 네 항목 모두 일치**. 결과 전문: [`docs/VERIFY.md`](docs/VERIFY.md) (첫 화면 아래에도 링크)
3. 페이지마다 제목·설명·공유 그림(`og.png`)·정식 주소(canonical)

**체크리스트 예시 — 스킨케어 · Torriden(토리든)** ([쪽 열기](https://lottolove5131-lang.github.io/k-export-ai-radar/prep/products-beauty-skincare--torriden.html))

> 한국 AI 추천 2위(지난 측정과 같음) → 북미 AI 추천 15위 밖. 북미 1위 CeraVe는 AI 답 48개 중 17회 언급.
> ☐ 1. 먼저 올릴 곳: shopping.google.com(답 11개·AI 2곳) · ulta.com(답 10개·AI 3곳, 대표 기사 「Best Affordable Skin Care 2026」, 제목에 Torriden 없음) · aad.org(7개) · reddit.com(5개) · thedermdigest.com(5개)
> ☐ 2. 먼저 간 한국 브랜드 Cosrx(북미 8위)가 실린 곳: allure.com 5 · biodance.com 4 · hannaru.com 4 · korean-skincare-store.com 4 · reddit.com 4 — reddit.com은 1번과 겹침
> ☐ 3. Torriden 이름은 Cosrx와 같은 답에 10회 함께 나왔지만 15위 안에는 없음
> ☐ 5. 한국 AI 근거(blog.naver.com·oliveyoung.co.kr·youtube.com·hwahae.co.kr 등)와 북미 AI 근거 상위 8곳의 겹침 0곳

**휴대폰 화면(390×844) 순서대로** — 첫 화면 → 브랜드 고르기 → 체크리스트 위 → 1번 사이트 → 3·4번 → 카테고리 상세 2-1의 체크리스트 연결. 첫 화면·카테고리 36쪽·체크리스트 87쪽 전부 가로 넘침 0을 Playwright로 확인.

| 1 첫 화면 | 2 브랜드 고르기 | 3 체크리스트 | 4 먼저 올릴 곳 | 5 차이·AI별 | 6 상세에서 연결 |
|---|---|---|---|---|---|
| <img src="docs/shots/p1_home_checklist.png" width="150"> | <img src="docs/shots/p2_pick_brand.png" width="150"> | <img src="docs/shots/p3_sheet_top.png" width="150"> | <img src="docs/shots/p4_sheet_sites.png" width="150"> | <img src="docs/shots/p5_sheet_gap_ai.png" width="150"> | <img src="docs/shots/p6_detail_link.png" width="150"> |

## 원래 화면(체크리스트의 근거)

카테고리별로 「미국 소비자가 AI에게 추천을 물으면 한국 브랜드가 나오는지, 어느 AI가 어떤 사이트를 근거로 말하는지」를 확인하는 화면은 첫 화면 아래와 카테고리 쪽에 그대로 있습니다.

- **지금은**: 담당자가 ChatGPT에 영어로 몇 번 물어보고 답을 캡처하거나 아마존 리뷰를 훑습니다. AI 하나, 한 번의 답이라 물을 때마다 달라지고, 다른 AI는 어떤지·왜 그렇게 답하는지 근거가 남지 않습니다.
- **이 서비스로**: GenRank.com이 북미 AI 6곳(구글 AI 개요·ChatGPT·Claude·Gemini·구글 AI 모드·MS Copilot)에 같은 질문을 반복해서 물은 결과에서 **한국 브랜드만 골라** 카테고리마다 판정합니다. AI 여러 곳에 직접 묻고 정리하던 일이 화면 하나로 줄고, 「한국 AI 1위와 북미 AI 1위가 어떻게 다른지」「어느 AI가 한국 브랜드를 말하는지」「북미 AI가 근거로 삼는 사이트가 어디인지(= 어디에 리뷰·기사가 실려야 하는지)」를 혼자서는 못 모으는 데이터로 한 번에 봅니다.

**배포 주소**: https://lottolove5131-lang.github.io/k-export-ai-radar/

**시연 영상(1분 52초, 휴대폰 화면)**: https://youtu.be/5bxNqT_w22A — 첫 화면 「한국 1위, 미국 AI는 아직 모른다」 17개 → 판정 목록 → 김치 상세(북미 1위 Jongga·근거 문장·AI별 언급·인용 사이트) → 「Laneige」 검색 → 라면 2-1(신라면 한국 1위 → 북미 3위) → 립 메이크업(틈새) → 유아용품 → 수유 용품 순서로 눌러 봅니다.

첫 화면과 카테고리 36쪽은 `scripts/prerender.mjs`가 HTML로 미리 그려 둡니다. 자바스크립트가 늦거나 꺼져 있어도 판정·순위·근거가 바로 보이고(카테고리는 `c/<키>.html`), 자바스크립트가 켜지면 검색·분야 필터·요약 복사·지켜보기가 붙습니다.

## 이 화면에서만 보이는 것 — 「한국 1위, 미국 AI는 아직 모른다」

GenRank는 한국 지수와 북미 지수를 따로 보여 줍니다. 이 화면은 둘을 **같은 카테고리 키로 잇고, 한글 브랜드 이름을 영문 브랜드 이름에 대응(`js/kr_brands.js`)** 시켜 「국내 AI가 1위로 꼽는 한국 브랜드가 북미 AI 답에는 나오는가」를 계산합니다. 2026년 12월 측정 기준 **36개 카테고리 중 17개**에서 한국 AI 1위 한국 브랜드가 북미 AI 추천 15위 안에 없습니다(스킨케어 Aestura, 선케어 라운드랩, 정수기 코웨이, 차 오설록 등). 국내 점유율만 보고 진출을 정하면 놓치는 부분이라, 첫 화면 맨 위에 두었습니다.

| 첫 화면 | 격차 목록 | 상세(김치) | 라면: 한국 순위 → 북미 순위 |
|---|---|---|---|
| <img src="docs/shots/1_home.png" width="190"> | <img src="docs/shots/2_gap.png" width="190"> | <img src="docs/shots/3_kimchi.png" width="190"> | <img src="docs/shots/4_bridge_ramyun.png" width="190"> |

(휴대폰 390px 화면. 첫 화면·카테고리 36쪽 전부 가로 넘침 0을 Playwright로 확인)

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

- 측정 주는 화면 위쪽과 각 단락 아래에 적혀 있고, 모든 화면에 **「출처: GenRank.com」**과 해당 GenRank 카테고리·브랜드 페이지 링크가 있습니다.
- GenRank 북미 지수는 매달, 한국 지수는 매주 측정합니다. 북미의 ▲▼는 다음 달 판(2027년 1월)부터 표시됩니다.
- API에는 일본 지수가 없어(`language`는 ko·en만 받음) 한국과 북미를 비교합니다.
- **지수를 그대로 옮기지 않습니다**: 카테고리마다 북미 상위 15개·한국 상위 10개와 그 판정에 필요한 값만 저장하고, 화면의 중심은 순위표가 아니라 「한국 브랜드가 있나·누가 말하나·어디에 실려야 하나」라는 판정입니다.

### 읽을 때 주의
- AI가 추천한 순서는 **판매량이나 품질 순위가 아닙니다.**
- 북미 측정은 카테고리마다 AI 한 곳당 답이 2~12개 정도입니다. 표본이 작으니 「경향」으로 읽으세요(화면에 「답 n개에서 m회 언급」으로 그대로 적습니다).
- 한국 브랜드 여부는 GenRank 브랜드 설명 문장(예: "from South Korea")으로 판별합니다. 잘못 판별된 브랜드는 `config/origin_overrides.json`에 `"slug": true/false`로 정정합니다.

## 화면 숫자가 API 응답과 맞는지

`scripts/verify.mjs`가 저장된 36개 카테고리를 GenRank API v2에 다시 물어 북미 순위·한국 순위·인용 사이트·측정 주를 하나씩 대조하고, 결과를 [`docs/VERIFY.md`](docs/VERIFY.md)에 남깁니다. **2026-12-22 대조 결과: 36개 카테고리 전부, 네 항목 모두 API 응답과 일치(36/36).** 시험(`npm test`, 20개)은 비율 계산·브랜드 대응·미리 그린 HTML을 확인합니다.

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

`.github/workflows/refresh.yml`이 매주 월요일 12:00(KST)과 매달 3일(북미 월간 판이 나온 뒤)에 실행되어 `data/`를 갱신하고 커밋합니다. 키는 저장소 **Settings → Secrets → `GENRANK_API_KEY`**에만 있습니다. GitHub Pages는 저장소 루트를 그대로 보여 줍니다.

## 폴더

```
index.html  style.css  js/        화면 (프레임워크 없음)
  js/app.js       주소(#c/카테고리)에 따라 화면 전환, 버튼 동작
  js/views.js     화면 조각과 요약 메모
  js/data.js      JSON 불러오기·오류 문구, 새 측정 알림, 지켜보기 저장
  js/labels.js    진출 신호·AI 이름·출처 종류 한글 라벨, GenRank 링크
scripts/fetch.mjs             GenRank API → data/categories/*.json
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
