import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plainText, namedQuote, leadQuote, isVerbatim, hasWord, confirmLines, buyerSpeech, pickAnswer } from '../js/answer.js';
import { callEnd, thoughtLine, readLog, exampleHtml } from '../js/call.js';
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
  const miss = pickAnswer(qs, ['Torriden'], 'products-beauty-suncare');
  assert.equal(miss.mode, 'unnamed');
  assert.ok(!hasWord(miss.quote, 'Torriden'));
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
  assert.match(ok, /Confirmed by the company:\n- We confirm/);
  assert.ok(ok.indexOf('Confirmed by the company') < ok.indexOf('Commercial details'));
  const fix = callEnd(f, undefined, { answer: a, confirm: { status: 'fix', fix: 'We launched a new line in the US in 2026.' } }).mail;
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
  assert.match(t, /^순위 사실은 확인, 구글 AI 개요 누락 설명은 부족, 다음 약속은 잡음$/);
  const e2 = callEnd(f, ['C', 'C1', 'T3_3']);
  assert.match(thoughtLine(f, e2), /인용 출처도 짚음/);
  const e3 = callEnd(f, ['X1', 'X2', 'X3']);
  assert.match(thoughtLine(f, e3), /순위 숫자는 못 받음/);
});

test('첫 HTML: 출처 글자·접힌 예시 통화·실제 데이터 메일이 들어 있다', () => {
  const home = readFileSync('index.html', 'utf8');
  assert.match(home, /출처: GenRank\.com/);
  assert.ok(home.indexOf('출처: GenRank.com') < home.indexOf('class="call"'));
  assert.match(home, /<details class="call-example"><summary>예시 통화 결과 보기/);
  assert.match(home, /예시입니다, 내 통화 결과가 아닙니다/);
  assert.match(home, /바이어 속마음 한 줄/);
  assert.match(home, /Confirmed by the company:/);
  assert.ok(!/<details class="call-example" open/.test(home));
});

test('예시 통화 조각은 예시 표시와 모의 메모 표시를 가진다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const h = exampleHtml(f, DATA.items['products-beauty-skincare|Round Lab'], ['A', 'A2', 'T3_3']);
  assert.match(h, /예시 · 저장된 GenRank 측정값/);
  assert.match(h, /모의 메모/);
  assert.match(h, /빠뜨림/);
});

test('음성 인식은 만들지 않았고, 소리 물결·맥박은 움직임 줄이기를 따른다', () => {
  const ui = readFileSync('js/callui.js', 'utf8');
  assert.ok(!/SpeechRecognition|webkitSpeechRecognition|getUserMedia/.test(ui));
  const css = readFileSync('style.css', 'utf8');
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
