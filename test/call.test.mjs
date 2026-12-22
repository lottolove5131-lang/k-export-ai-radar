import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { callTurn, callEnd, callPath, callFacts } from '../js/call.js';

const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));
const words = (t) => t.trim().split(/\s+/).length;
const nums = (t) => (t.match(/\d+/g) || []).length;

const everyPath = (f) => {
  const out = [];
  for (const a of callTurn(f, []).options) for (const b of callTurn(f, [a.id]).options) for (const c of callTurn(f, [a.id, b.id]).options) out.push([a.id, b.id, c.id]);
  return out;
};

test('전화 데이터: 브랜드 86개가 저장 데이터에서 만들어졌다', () => {
  assert.equal(FACTS.length, 86);
  const sum = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
  for (const s of sum) {
    const f = FACTS.find((x) => x.key === s.key && x.brand === s.brand);
    assert.ok(f, `${s.key} ${s.brand}`);
    assert.equal(f.stamps, s.stamps);
    assert.equal(f.weight, s.weight);
    assert.equal(f.na_rank, s.na_rank);
    assert.equal(f.kr_rank, s.kr_rank);
  }
});

test('Round Lab 스킨케어 전화 숫자 = 저장 데이터', () => {
  const f = FACTS.find((x) => x.key === 'products-beauty-skincare' && x.brand === 'Round Lab');
  assert.equal(f.kr_rank, 3);
  assert.equal(f.kr_total, 285);
  assert.equal(f.na_rank, 25);
  assert.equal(f.na_total, 245);
  assert.equal(f.stamps, 4);
  assert.equal(f.weight, 64);
  assert.equal(f.co.answers, 10);
  assert.equal(f.na_dom.find((x) => x.d === 'ulta.com').n, 10);
  assert.equal(f.na_ans, 48);
  const t1 = callTurn(f, []);
  assert.match(t1.buyer.en, /Google AI Overviews/);
  assert.deepEqual(t1.options.map((o) => o.id), ['A', 'B', 'C']);
});

test('모든 브랜드·모든 경로: 말은 20단어 이하·숫자 2개 이하, 질문 3턴, 선택지 2개 이상', () => {
  for (const f of FACTS) {
    const paths = everyPath(f);
    assert.ok(paths.length >= 4, `${f.brand} 경로 ${paths.length}`);
    for (const p of paths) {
      const path = callPath(f, p);
      assert.equal(path.turns.length, 3);
      for (const x of path.turns) {
        assert.ok(x.turn.options.length >= 2, `${f.brand} ${x.turn.id}`);
        for (const t of [x.turn.buyer.en, ...x.turn.options.map((o) => o.en)]) {
          assert.ok(words(t) <= 20, `${f.brand} ${x.turn.id}: ${t}`);
          assert.ok(nums(t) <= 2, `${f.brand} ${x.turn.id}: ${t}`);
          assert.ok(!/undefined|NaN|null/.test(t), t);
        }
        for (const o of x.turn.options) {
          assert.ok(o.ko && o.card && !/undefined|NaN|null/.test(o.ko + o.card), `${f.brand} ${o.id}`);
        }
      }
    }
  }
});

test('앞 대답에 따라 다음 질문이 갈린다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const q = ['A', 'B', 'C'].map((id) => callTurn(f, [id]).buyer.en);
  assert.equal(new Set(q).size, 3);
});

test('채점은 선택지 태그 합집합이다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const e = callEnd(f, ['A', 'A2', 'T3_3']);
  assert.deepEqual(e.result.map((r) => r.ok), [true, false, true]);
  const e2 = callEnd(f, ['C', 'C2', 'T3_1']);
  assert.deepEqual(e2.result.map((r) => r.ok), [true, true, true]);
  const e3 = callEnd(f, ['C', 'C1', 'T3_3']);
  assert.deepEqual(e3.result.map((r) => r.ok), [false, true, true]);
});

test('후속 메일: 측정값만, 모르는 값은 빈칸, 틀 문구 남지 않음', () => {
  for (const f of FACTS) {
    for (const p of everyPath(f)) {
      const m = callEnd(f, p).mail;
      assert.ok(!/\{\{|undefined|NaN|null/.test(m), `${f.brand} ${p}`);
      assert.ok(m.includes('[Pricing / MOQ / Lead time]') && m.includes('[Buyer Name]'));
      assert.ok(m.includes(`#${f.kr_rank}`));
      assert.ok(m.includes(`${f.stamps} of 6`));
    }
  }
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const m = callEnd(f, ['A', 'A1', 'T3_1']).mail;
  assert.match(m, /#25 of 245/);
  assert.match(m, /#3 of 285/);
  assert.match(m, /ulta\.com appeared in 10 answers|ulta\.com in 10|shopping\.google\.com appeared in 11/);
});

test('데이터가 없으면 그 질문을 건너뛴다: 경쟁 한국 브랜드·동반 언급이 없는 브랜드는 B 선택지가 없다', () => {
  const none = FACTS.filter((f) => !f.co && !f.rivals.length);
  assert.ok(none.length > 0);
  for (const f of none) assert.ok(!callTurn(f, []).options.some((o) => o.id === 'B'), f.brand);
});

test('저장 데이터에서 다시 만든 값과 data/call.json이 같다', async () => {
  const { prepRows, prepSheet } = await import('../js/prep.js');
  const { passportOf } = await import('../js/passport.js');
  const key = 'products-beauty-skincare';
  const c = JSON.parse(readFileSync(`data/categories/${key}.json`, 'utf8'));
  const pass = JSON.parse(readFileSync('data/passport.json', 'utf8')).categories[key];
  for (const row of prepRows(c)) {
    const p = passportOf(prepSheet(c, row), pass.brands[row.brand], pass);
    assert.deepEqual(callFacts(c, p), FACTS.find((x) => x.key === key && x.brand === row.brand));
  }
});

test('첫 화면·여권 쪽 HTML에 전화 카드와 대본 글이 들어 있다', () => {
  const home = readFileSync('index.html', 'utf8');
  assert.ok(home.indexOf('class="call"') < home.indexOf('class="pp-kicker"'));
  assert.ok(home.includes('Incoming call') && home.includes('통화 대본 보기') && home.includes('data-call-start'));
  assert.ok(/Subject: Round Lab — Pre-meeting/.test(home));
  const page = readFileSync('prep/products-beauty-skincare--torriden.html', 'utf8');
  assert.ok(page.includes('data-call-start') && page.includes('../js/callui.js'));
});
