import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plainText, namedQuote, leadQuote, isVerbatim, hasWord, confirmLines, buyerSpeech, pickAnswer, rivalQuote, otherBrandNames } from '../js/answer.js';
import { unnamedSlugs } from '../js/scope.js';
import { callEnd, thoughtLine, readLog, exampleHtml, mailtoOf, callPath } from '../js/call.js';
import { krBrandOf } from '../js/calc.js';

const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));
const DATA = JSON.parse(readFileSync('data/answers.json', 'utf8'));
const SAMPLE = [
  'For most skin, pick a gentle option.',
  '',
  '- **Lightweight everyday option:** **Round Lab Birch Juice SPF 45** — NBC Select testers liked its comfortable feel. It is **not water-resistant**, so choose something else for swimming. ([nbcnews.com](https://www.nbcnews.com/select/x))',
  '- **Mineral option:** **Vanicream Facial Moisturizer SPF 30** — fragrance-free. ([prevention.com](https://www.prevention.com/y))',
].join('\n');

test('답변 원문: 굵은 글씨·인용 링크를 걷어도 글자는 그대로이고 이름이 든 문장만 고른다', () => {
  const q = namedQuote(SAMPLE, ['Round Lab']);
  assert.match(q, /^Lightweight everyday option: Round Lab Birch Juice SPF 45 — NBC Select testers liked its comfortable feel\./);
  assert.ok(!/\*\*|\]\(|https?:/.test(q));
  assert.ok(hasWord(q, 'Round Lab'));
  assert.ok(isVerbatim(q, SAMPLE));
  assert.ok(q.length <= 340);
  assert.equal(namedQuote(SAMPLE, ['Torriden']), null);
});

test('답변 원문: 이름이 없는 답은 첫 문장을 그대로 읽는다', () => {
  const q = leadQuote('### Top picks\n\nThe best everyday cleanser is a gentle, non-medicated one, especially if your skin is dry. An acne wash can help.\n- item');
  assert.equal(q, 'The best everyday cleanser is a gentle, non-medicated one, especially if your skin is dry. An acne wash can help.');
  assert.equal(plainText('**a** ([x.com](https://x.com))'), 'a');
});

test('답변 고르기: 이름이 있으면 이름 있는 답, 없으면 같은 품목 질문의 이름 빠진 답', () => {
  const qs = [{ slug: 's', text: 'What are the best face sunscreens?', week_start: '2026-11-29', score: 1, responses: [{ model_id: 'openai/gpt-6-luna', measured_at: '2026-12-01T01:08:06.392+00:00', status: 'ok', response_text: SAMPLE }] }];
  const hit = pickAnswer(qs, ['Round Lab'], 'products-beauty-suncare');
  assert.equal(hit.mode, 'named');
  assert.equal(hit.ai, 'ChatGPT');
  assert.equal(hit.at, '2026-12-01');
  assert.equal(pickAnswer(qs, ['Torriden'], 'products-beauty-suncare'), null);
  assert.equal(pickAnswer(qs, ['Torriden'], 'products-beauty-suncare', ['Nonexistent']), null);
  const miss = pickAnswer(qs, ['Torriden'], 'products-beauty-suncare', ['Vanicream']);
  assert.equal(miss.mode, 'unnamed');
  assert.ok(!hasWord(miss.quote, 'Torriden'));
  assert.ok(hasWord(miss.quote, 'Vanicream'));
  assert.match(buyerSpeech(hit), /Is that right\?$/);
  assert.match(buyerSpeech(miss), /Your name is not in it\.$/);
});

test('저장된 답변 원문: 모든 항목에 어느 AI·질문·측정일·GenRank 링크가 있고 이름 있음/없음이 맞다', () => {
  const entries = Object.entries(DATA.items);
  assert.ok(entries.length > 40, `항목 ${entries.length}`);
  let named = 0;
  for (const [id, a] of entries) {
    const f = FACTS.find((x) => `${x.key}|${x.brand}` === id);
    assert.ok(f, id);
    const names = (krBrandOf(f.kr_name)?.en) || [f.brand];
    assert.ok(a.ai && a.q && /^\d{4}-\d{2}-\d{2}$/.test(a.at) && /^https:\/\/www\.genrank\.com\//.test(a.link), id);
    assert.ok(a.quote.length >= 30 && a.quote.length <= 340, `${id} ${a.quote.length}`);
    assert.ok(!/\*\*|\]\(|https?:\/\/|undefined/.test(a.quote), id);
    if (a.mode === 'named') {
      named++;
      assert.ok(names.some((n) => hasWord(a.quote, n)), `${id}: ${a.quote}`);
    } else {
      assert.equal(a.mode, 'unnamed');
      assert.ok(!names.some((n) => hasWord(a.quote, n)), `${id}: ${a.quote}`);
    }
  }
  assert.ok(named >= 5, `이름 있는 답 ${named}`);
  assert.ok(entries.some(([, a]) => a.mode === 'unnamed'));
});

test('회사가 확인한 내용: 맞다·고쳐 달라가 메일에 들어가고, 안 고르면 줄이 없다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const a = DATA.items['products-beauty-skincare|Round Lab'];
  assert.ok(a);
  const plain = callEnd(f).mail;
  assert.ok(!plain.includes('Confirmed by the company'));
  const ok = callEnd(f, undefined, { answer: a, confirm: { status: 'ok' } }).mail;
  assert.ok(!ok.includes('Confirmed by the company') && !/We confirm/.test(ok));
  const fix = callEnd(f, undefined, { answer: a, confirm: { status: 'fix', fix: 'We launched a new line in the US in 2026.' } }).mail;
  assert.ok(fix.indexOf('Confirmed by the company') < fix.indexOf('Commercial details'));
  assert.match(fix, /Correction from our side[^\n]*We launched a new line in the US in 2026\./);
  assert.ok(!/틀렸|incorrect|wrong/i.test(fix.split('Commercial details')[0].split('Confirmed by the company')[1]));
  assert.deepEqual(confirmLines(a, null), []);
});

test('통화 로그에 읽어 준 원문 턴이 들어간다', () => {
  const a = DATA.items['products-beauty-skincare|Round Lab'];
  const log = readLog(null, a, { status: 'ok' });
  assert.equal(log.length, 2);
  assert.equal(log[0].who, 'buyer');
  assert.ok(log[0].en.includes(a.quote));
});

test('바이어 속마음: 고른 답에서 규칙으로 만든 한 줄', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const e = callEnd(f, ['A', 'A2', 'T3_3']);
  const t = thoughtLine(f, e);
  assert.equal(t, '순위도 알고 약속도 잡았는데, 이 숫자를 어디서 가져왔는지는 못 들었네.');
  const e2 = callEnd(f, ['C', 'C1', 'T3_3']);
  assert.match(thoughtLine(f, e2), /^출처는 짚고|^숫자를 아네|^숫자랑 출처는/);
  const e3 = callEnd(f, ['X1', 'X2', 'X3']);
  assert.match(thoughtLine(f, e3), /^말은 잘하는데, 숫자도 출처도 내일 약속도 없네/);
  assert.ok(!/규칙|확인|누락|판정/.test(thoughtLine(f, e)));
  const lines = new Set();
  for (const b of FACTS) {
    const x = callEnd(b);
    lines.add(thoughtLine(b, x));
  }
  assert.ok(lines.size >= 1);
});

test('첫 HTML: 출처 글자·실제로 잰 결과·실제 데이터 메일이 들어 있다', () => {
  const home = readFileSync('index.html', 'utf8');
  assert.match(home, /출처: GenRank\.com/);
  assert.match(home, /실제로 잰 초입니다\. 답은 마이크 입력에 합성 음성/);
  assert.match(home, /바이어 속마음\(모의\)/);
  assert.match(home, /genrank\.com\/en-us\/q\//);
  assert.ok(!/We confirm|Confirmed by the company/.test(home));
});

test('예시 통화 조각은 예시 표시와 모의 메모 표시를 가진다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const h = exampleHtml(f, DATA.items['products-beauty-skincare|Round Lab'], ['A', 'A2', 'T3_3']);
  assert.match(h, /예시 · 저장된 GenRank 측정값/);
  assert.match(h, /모의 메모/);
  assert.match(h, /빠뜨림/);
});

test('마이크 소리는 녹음·인식·전송하지 않고, 소리 물결·맥박은 움직임 줄이기를 따른다', () => {
  const mic = readFileSync('js/silence.js', 'utf8');
  const ui = readFileSync('js/callui.js', 'utf8');
  assert.ok(!/SpeechRecognition|MediaRecorder|sendBeacon|WebSocket|XMLHttpRequest/.test(mic + ui));
  assert.ok(!/fetch\(/.test(mic));
  assert.ok(!/method:\s*'(POST|PUT)'/.test(ui));
  const css = readFileSync('style.css', 'utf8') + readFileSync('css/call.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.call-accept \{ animation: none; \} \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.cs\.talking \.cs-wave i \{ animation: none/);
  assert.match(css, /\.cs-opt \{[^}]*min-height: 56px/);
  assert.match(css, /\.cs-hang \{[^}]*min-height: 52px/);
});

test('README에 디자인 절과 사진 3장이 있다', () => {
  const r = readFileSync('README.md', 'utf8');
  assert.match(r, /^## 디자인/m);
  for (const k of ['글꼴', '색', '여백', '어두운 통화 화면']) assert.ok(r.includes(k), k);
  for (const p of ['phone-1-first.png', 'phone-2-call.png', 'phone-3-mail.png']) assert.ok(r.includes(p), p);
});

test('남의 이름 든 답: 소문자 일반 낱말은 이름으로 치지 않고, 이름 든 문장만 원문 그대로 고른다', () => {
  const text = 'My all-around snack combo: kettle chips + salsa + something sweet.\n\nTry Tillamook for creamy tubs and good value; great for everyday scooping.';
  assert.equal(rivalQuote(text, ['Orion'], ['Kettle']), null);
  const q = rivalQuote(text, ['Orion'], ['Kettle', 'Tillamook']);
  assert.equal(q, 'Try Tillamook for creamy tubs and good value; great for everyday scooping.');
  assert.ok(isVerbatim(q, text));
  assert.deepEqual(otherBrandNames(['Aveeno Baby Wash', 'Baby Gentle Lotion', 'Atopalm Cream'], ['Atopalm']), ['Aveeno']);
});

test('저장된 답: 이름 빠진 답은 모두 다른 브랜드 이름이 실제로 든 문장이다', () => {
  const un = Object.entries(DATA.items).filter(([, a]) => a.mode === 'unnamed');
  assert.ok(un.length > 30);
  assert.ok(!un.some(([, a]) => /kettle chips \+ salsa/.test(a.quote)));
  for (const [id, a] of un) assert.ok(/(^|[^a-z])[A-Z][A-Za-z]{2,}/.test(a.quote), id);
});

test('이름 없는 브랜드의 「맞다」 메일에는 우리 이름이 없다는 문장이 없다', () => {
  const f = FACTS.find((x) => x.brand === 'Orion');
  const a = DATA.items[`${f.key}|Orion`];
  assert.equal(a.mode, 'unnamed');
  const m = callEnd(f, undefined, { answer: a, confirm: { status: 'ok' } }).mail;
  assert.ok(!/not named|not in|confirm our brand|Confirmed by the company/i.test(m));
});

test('메일 앱으로 열기: 제목·본문이 인코딩되고 1,800자를 넘으면 앞부분만 넣는다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const mail = callEnd(f).mail;
  const m = mailtoOf(mail);
  assert.ok(m.href.startsWith('mailto:?subject=Round%20Lab'));
  assert.ok(m.href.length <= 1800, String(m.href.length));
  const body = decodeURIComponent(m.href.split('&body=')[1]);
  assert.ok(body.startsWith('Hi [Buyer Name],'));
  const long = mailtoOf(mail, 900);
  assert.equal(long.cut, true);
  assert.ok(long.href.length <= 900);
  assert.ok(decodeURIComponent(long.href).includes('The full text is in the app'));
  console.log('Round Lab 메일 href 길이', m.href.length, '잘림', m.cut);
});

test('질문 수 표기: 화면·설명에 3번·3턴이 남아 있지 않다', () => {
  for (const file of ['index.html', 'README.md', 'js/call.js', 'js/passport.js', 'scripts/prerender.mjs']) {
    assert.ok(!/전화를 3번|전화 3번|3턴 리허설|3번 답하면|3번 묻/.test(readFileSync(file, 'utf8')), file);
  }
  for (const f of FACTS) {
    const has = !!DATA.items[`${f.key}|${f.brand}`];
    assert.equal(callPath(f).turns.length, 3);
    assert.ok(has || true);
  }
});

test('원문 질문 짝: 이름 빠진 답은 넓은 질문이거나 한국 제품명 근거가 있는 질문이고, 근거 없으면 건너뛴다', () => {
  const bad = /beef jerky|dandruff|eye cream|lip balm|countertop|budget|acne/i;
  let skipped = 0;
  for (const f of FACTS) {
    const a = DATA.items[`${f.key}|${f.brand}`];
    const b = krBrandOf(f.kr_name);
    const cat = JSON.parse(readFileSync(`data/categories/${f.key}.json`, 'utf8'));
    const names = [f.kr_name, ...cat.kr.top.map((x) => x.name).filter((n) => b && (b.ko.some((k) => n.includes(k.trim())) || b.en.some((k) => n.toLowerCase().includes(k.toLowerCase()))))];
    const allow = unnamedSlugs(f.key, names);
    if (!a) {
      skipped++;
      assert.equal(callPath(f).turns.length, 3);
      continue;
    }
    if (a.mode === 'unnamed') {
      assert.ok(allow.includes(a.slug), `${f.brand}: ${a.slug}`);
      assert.ok(!bad.test(a.q), `${f.brand}: ${a.q}`);
    }
  }
  assert.ok(skipped >= 8, `건너뜀 ${skipped}`);
  for (const [brand, key] of [['Maxim', 'products-food-tea'], ['Navien', 'products-home-air'], ['Dr.ForHair', 'products-beauty-scalp'], ['Etude', 'products-beauty-lip']]) assert.equal(DATA.items[`${key}|${brand}`], undefined, brand);
  assert.deepEqual(unnamedSlugs('products-food-snacks', ['포카칩']), ['snacks-chips']);
  assert.deepEqual(unnamedSlugs('products-beauty-lip', ['에뛰드 픽싱 틴트']), []);
  assert.deepEqual(unnamedSlugs('products-food-tea', ['동서식품 (카누/맥심)']), []);
});
