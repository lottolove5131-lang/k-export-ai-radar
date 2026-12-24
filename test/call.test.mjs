import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { callTurn, callEnd, callPath, callFacts, josa, rankedAs, isMistake, tradeFact } from '../js/call.js';

const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));
const words = (t) => t.trim().split(/\s+/).length;
const nums = (t) => (t.match(/\d+/g) || []).length;

const everyPath = (f) => {
  const out = [];
  for (const a of callTurn(f, []).options) for (const b of callTurn(f, [a.id]).options) for (const c of callTurn(f, [a.id, b.id]).options) out.push([a.id, b.id, c.id]);
  return out;
};

test('전화 데이터: 여권 86장이 저장 데이터에서 만들어졌다', () => {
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
  assert.deepEqual(t1.options.filter((o) => !isMistake(o)).map((o) => o.id), ['A', 'B', 'C']);
});

test('모든 브랜드·모든 경로: 말은 20단어 이하·숫자 2개 이하, 고르는 턴 3개, 선택지 2개 이상', () => {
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
    const { trade, uniq, word, found, other, ...rest } = FACTS.find((x) => x.key === key && x.brand === row.brand);
    assert.deepEqual(callFacts(c, p), rest);
    assert.ok(trade && trade.value > 0 && trade.nb >= trade.nl);
  }
});

test('첫 화면·여권 쪽 HTML에 전화 카드와 대본 글이 들어 있다', () => {
  const home = readFileSync('index.html', 'utf8');
  assert.ok(home.includes('class="call h-top"'));
  assert.ok(home.includes('통화 대본 글로 보기') && home.includes('data-call-start'));
  assert.ok(/Subject: Round Lab — Pre-meeting/.test(home));
  const page = readFileSync('prep/products-beauty-skincare--torriden.html', 'utf8');
  assert.ok(page.includes('data-call-start') && page.includes('../js/callui.js'));
});

const byBrand = (brand, key) => FACTS.find((x) => x.brand === brand && (!key || x.key === key));
const EMOJI = /\p{Extended_Pictographic}/u;

test('제품 이름으로 순위에 오른 브랜드: 영어에는 「our top-ranked product」, 한글 이름은 한국어 줄에만 나온다', () => {
  const f = byBrand('Orion');
  assert.equal(rankedAs(f), '포카칩');
  const e = callEnd(f);
  assert.match(e.mail, /measured with our top-ranked product/);
  const say = e.path.turns.map((x) => x.pick.en + ' ' + x.turn.buyer.en).join(' ');
  assert.match(say, /with our top-ranked product/);
  assert.ok(!/[가-힣]/.test(say));
  assert.equal(rankedAs(byBrand('Round Lab', 'products-beauty-skincare')), null);
  assert.equal(rankedAs(byBrand('Torriden', 'products-beauty-skincare')), null);
  assert.equal(rankedAs(byBrand('Samsung', 'products-electronics-phones') || byBrand('Samsung')), null);
  assert.equal(rankedAs(byBrand('Atopalm')), '아토팜 MLE 로션');
});

test('빈 AI가 셋 이상이면 「~ 같은 곳은」, 하나면 단수, 둘이면 and', () => {
  const sam = FACTS.filter((x) => x.brand === 'Samsung' && x.stamps > 0 && x.ai.filter((a) => a.m === 0).length >= 3);
  assert.ok(sam.length > 0);
  for (const f of sam) {
    const q = callTurn(f, ['A']).buyer;
    assert.match(q.en, /services like .+ and .+ still miss you/, f.brand);
    assert.match(q.ko, /같은 곳은 아직 빼놓죠/);
  }
  const two = FACTS.find((x) => x.stamps > 0 && x.ai.filter((a) => a.m === 0).length === 2);
  assert.match(callTurn(two, ['A']).buyer.en, /why do .+ and .+ miss you/);
  const one = FACTS.find((x) => x.stamps > 0 && x.ai.filter((a) => a.m === 0).length === 1);
  if (one) assert.match(callTurn(one, ['A']).buyer.en, /why does .+ leave you out/);
});

test('북미 언급 0인 브랜드 메일에 「building on 0 of 6」이 없다', () => {
  const zero = FACTS.filter((f) => f.stamps === 0);
  assert.ok(zero.length > 10);
  for (const f of zero) {
    const all = [];
    const t1 = callTurn(f, []).options;
    for (const a of t1) for (const b of callTurn(f, [a.id]).options) for (const c of callTurn(f, [a.id, b.id]).options) all.push(callEnd(f, [a.id, b.id, c.id]).mail);
    for (const m of all) assert.ok(!/building on our current 0/.test(m) && !/is mentioned by 0 of 6/.test(m), f.brand);
  }
  const f = zero.find((x) => x.na_dom.filter((d) => d.n > 0).length >= 2);
  assert.match(callEnd(f, ['C', 'C2', 'T3_3']).mail, /as we prepare to establish our first US AI mentions/);
});

test('한글 조사: 도메인과 영문 이름 뒤 이/가·이나', () => {
  assert.equal(josa('ulta.com', '이가'), 'ulta.com이');
  assert.equal(josa('shopping.google.com', '이나'), 'shopping.google.com이나');
  assert.equal(josa('blog.naver.com', '이가'), 'blog.naver.com이');
  assert.equal(josa('oliveyoung.co.kr', '이가'), 'oliveyoung.co.kr이');
  assert.equal(josa('allure.io', '이가'), 'allure.io가');
  assert.equal(josa('Orion', '은는'), 'Orion은');
  assert.equal(josa('Hera', '와과'), 'Hera와');
  assert.equal(josa('포카칩', '을를'), '포카칩을');
  for (const f of FACTS) {
    for (const a of callTurn(f, []).options) {
      assert.ok(!/\.com가|\.com나 |\.org가|\.net가/.test(a.ko), `${f.brand} ${a.ko}`);
    }
  }
});

test('흔한 실수: 턴마다 1개, 선택 화면에는 실수 표시가 없고 위치가 섞이고 통화 뒤에만 코칭', () => {
  const positions = [new Set(), new Set(), new Set()];
  for (const f of FACTS) {
    const t1 = callTurn(f, []);
    const m1 = t1.options.filter(isMistake);
    assert.equal(m1.length, 1, f.brand);
    positions[0].add(t1.options.findIndex(isMistake));
    const t2 = callTurn(f, [m1[0].id]);
    assert.match(t2.buyer.en, /My team checks AI search/);
    assert.equal(t2.options.filter(isMistake).length, 1);
    assert.ok(t2.options.filter((o) => !isMistake(o)).length >= 2);
    positions[1].add(t2.options.findIndex(isMistake));
    const x2 = t2.options.find(isMistake);
    const t3 = callTurn(f, [m1[0].id, x2.id]);
    assert.match(t3.buyer.en, /isn't a plan/);
    positions[2].add(callTurn(f, ['A', callTurn(f, ['A']).options[0].id]).options.findIndex(isMistake));
    for (const t of [t1, t2, t3]) for (const o of t.options) {
      const shown = [o.label, o.en, o.ko, o.card].join(' ');
      assert.ok(!/실수|mistake|주의|wrong/i.test(shown), `${f.brand} ${o.id}`);
      assert.ok(!EMOJI.test(shown));
    }
  }
  assert.ok(positions.every((p) => p.size >= 2), '위치가 한 곳에 고정되지 않음');
  const f = byBrand('Round Lab', 'products-beauty-skincare');
  const e = callEnd(f, ['X1', 'R1', 'X3']);
  assert.equal(e.coaching.length, 2);
  assert.ok(e.coaching.every((c) => c.ko && c.en));
  assert.deepEqual(e.result.map((r) => r.ok), [true, false, false]);
  assert.equal(callEnd(f, ['A', 'A2', 'T3_3']).coaching.length, 0);
});

test('실수만 고르면 점수가 나빠지고 기본 통화는 실수가 아니다', () => {
  const f = byBrand('Round Lab', 'products-beauty-skincare');
  const worst = callEnd(f, ['X1', 'X2', 'X3']);
  assert.ok(worst.result.every((r) => !r.ok));
  assert.equal(worst.coaching.length, 3);
  const def = callPath(f);
  assert.ok(def.turns.every((x) => !isMistake(x.pick)));
});

test('통화 끝에 그 품목의 수출액·미국 AI 목록 수가 한 줄로 붙는다(데이터 있는 품목만)', () => {
  const f = byBrand('Round Lab', 'products-beauty-skincare');
  assert.match(callEnd(f).trade, /13\.1억 달러/);
  assert.ok(callEnd(f).trade.includes(`${f.trade.nb}곳 중 미국 AI 목록에서 이름을 찾지 못한 곳 ${f.trade.nn}곳`));
  assert.doesNotMatch(callEnd(f).trade, /31곳/);
  const none = FACTS.find((x) => !x.trade);
  if (none) assert.equal(callEnd(none).trade, null);
});

test('화면·소스 어디에도 이모지 아이콘이 없다', () => {
  for (const file of ['index.html', 'room.html', 'README.md', 'style.css', 'css/home.css', 'css/call.css', 'js/home.js', 'js/silence.js', 'js/call.js', 'js/callui.js', 'js/passport.js', 'js/prep.js', 'js/views.js', 'js/app.js', 'js/trade.js', 'js/answer.js', 'scripts/fetch-answers.mjs']) {
    const t = readFileSync(file, 'utf8');
    const m = t.match(EMOJI);
    assert.ok(!m, `${file}: ${m && m[0]}`);
  }
});

test('첫 화면 순서: 서비스 한 줄, 받기, 측정값이 질문·초·메일이 되는 길, 끊고 남는 종이, 발견, 다시 올 이유, 답변 원문, 근거 문헌', () => {
  const home = readFileSync('index.html', 'utf8');
  const i = ['class="svc"', 'data-call-start', 'id="fl-h"', 'data-call-open', 'class="tape"', 'data-ex-copy', 'mailto:', 'id="ex-mail"', 'id="wr-h"', 'data-again', 'id="wd-h"', 'class="finding"', 'id="hd-h"', 'id="why"', 'href="room.html"'].map((k) => home.indexOf(k));
  assert.ok(i.every((x) => x > 0));
  assert.deepEqual([...i].sort((a, b) => a - b), i);
  assert.match(home, /수출 담당자용 전화 연습입니다/);
  const u = FACTS[0].uniq;
  assert.ok(home.includes(`한국 AI가 꼽은 브랜드 <b>${u.total}곳 중 ${u.unlisted}곳</b>은 미국 AI 순위에서 이름을 찾지 못했습니다`));
  assert.match(home, /<details class="finding-more"><summary>근거 보기/);
  assert.match(home, /2024년 대미 수출 <b>13\.1억 달러<\/b>인 기초 화장품\(6개 품목\)에서도 한국 AI 상위 브랜드 \d+곳 중 <b>\d+곳<\/b>은 어느 품목/);
  assert.doesNotMatch(home, /상위 31곳|브랜드 86개|86개 브랜드|69곳 \/ 86곳/);
  assert.match(home, /다음 측정: 한국 순위 매주 월요일, 북미 답변 매달/);
  assert.ok(home.includes('<title>내일 만날 바이어가 오늘 밤 전화합니다'));
  assert.ok(home.includes('data-call-open'));
});

const brandKeyT = (b) => b.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');

const CHECK = JSON.parse(readFileSync('data/brand_check.json', 'utf8'));
const SUM = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
const verdicts = (list) => {
  const by = new Map();
  for (const p of list) {
    const k = brandKeyT(p.brand);
    const e = by.get(k) || { names: new Set(), state: CHECK.brands[p.brand]?.state || 'unsure' };
    e.names.add(p.brand);
    if (p.listed) e.state = 'yes';
    by.set(k, e);
  }
  const n = (s) => [...by.values()].filter((e) => e.state === s).length;
  return { by, total: by.size, listed: n('yes'), unlisted: n('no'), unsure: n('unsure') };
};

test('고유 브랜드 집계: 있음·없음·판정 불가를 더하면 브랜드 수이고, 화면이 쓰는 값과 대조 자료가 같다', () => {
  const v = verdicts(SUM);
  for (const e of v.by.values()) assert.equal(e.names.size, 1, [...e.names].join('/'));
  assert.equal(v.listed + v.unlisted + v.unsure, v.total);
  for (const f of FACTS) assert.deepEqual(f.uniq, { total: v.total, listed: v.listed, unlisted: v.unlisted, unsure: v.unsure, passports: SUM.length, lists: CHECK.lists, names: CHECK.names });
  const doc = readFileSync('docs/BRAND_CHECK.md', 'utf8');
  assert.ok(doc.includes(`**있음 ${v.listed}곳 · 없음 ${v.unlisted}곳 · 판정 불가 ${v.unsure}곳**`));
});

test('「없음」이라고 적은 브랜드는 저장된 순위와 AI 답변 인용 어디에도 이름이 없다', async () => {
  const { checkBrand } = await import('../js/brandcheck.js');
  const { KR_BRANDS } = await import('../js/kr_brands.js');
  const lists = readdirSync('data/categories').filter((x) => x.endsWith('.json')).map((x) => JSON.parse(readFileSync(`data/categories/${x}`, 'utf8'))).map((c) => ({ key: c.key, rankings: [...c.na.top, ...(c.na.korean_rows || [])] }));
  for (const [brand, r] of Object.entries(CHECK.brands)) {
    if (r.state === 'no') assert.equal(checkBrand(KR_BRANDS.find((b) => b.en[0] === brand), lists).state, 'no', brand);
    if (r.state === 'yes') assert.ok(r.hits.length > 0, brand);
  }
  const shin = checkBrand(KR_BRANDS.find((b) => b.en[0] === 'Nongshim'), [{ key: 'a', rankings: [{ rank: 3, name: 'Shin Ramyun' }] }]);
  assert.equal(shin.state, 'yes');
  assert.equal(checkBrand(KR_BRANDS.find((b) => b.en[0] === 'Orion'), [{ key: 'a', rankings: [{ rank: 9, name: 'Orion Sleep System' }] }]).state, 'no');
  assert.equal(checkBrand(KR_BRANDS.find((b) => b.en[0] === 'CJ'), [{ key: 'a', rankings: [{ rank: 2, name: 'Bibigo' }] }]).state, 'unsure');
});

test('바이어가 「미국 AI 순위에 없다」고 묶어 말하는 브랜드는 실제로 「없음」인 곳뿐이다', () => {
  for (const f of FACTS) {
    const t = callTurn(f, []).buyer.en;
    if (/including|included/.test(t)) assert.equal(CHECK.brands[f.brand].state, 'no', f.brand);
    if (f.stamps === 0 && f.found !== 'no') assert.match(t, /US AI answers for/, f.brand);
  }
});

test('기초 화장품: 브랜드 이름으로 묶어 세고, 미국 목록에서 찾지 못한 곳 수가 대조 자료와 같다', () => {
  const f = byBrand('Round Lab', 'products-beauty-skincare');
  const v = verdicts(SUM.filter((p) => /beauty-(skincare|moisturizer|serum|suncare|toner|masks)$/.test(p.key)));
  assert.equal(f.trade.nb, v.total);
  assert.equal(f.trade.nl, v.listed);
  assert.equal(f.trade.nn, v.unlisted);
});

test('틀린 AI 답: 세 건 이상, 인용문이 저장된 원문과 글자 그대로 같고 공식 쪽 링크가 있다', async () => {
  const { existsSync } = await import('node:fs');
  const { quoteOf } = await import('../js/wrong.js');
  const { isVerbatim } = await import('../js/answer.js');
  const w = JSON.parse(readFileSync('data/wrong_answers.json', 'utf8'));
  const home = readFileSync('index.html', 'utf8');
  assert.ok(w.items.length >= 3);
  const raw = `.cache/answers/${w.key}.json`;
  const qs = existsSync(raw) ? JSON.parse(readFileSync(raw, 'utf8')) : null;
  for (const x of w.items) {
    assert.match(x.url, /^https:\/\/nongshimusa\.com\//);
    assert.ok(home.includes(`<mark>${x.wrong}</mark>`) && home.includes(x.url) && home.includes(x.slug));
    if (qs?.week !== w.week) continue;
    const q = qs.questions.find((y) => y.slug === x.slug);
    const r = q.responses.find((y) => y.model_id === x.ai_id);
    assert.equal(q.text, x.q);
    assert.equal(r.measured_at.slice(0, 10), x.at);
    assert.ok(isVerbatim(quoteOf(x), r.response_text), x.slug);
  }
});

test('4개 품목(정수기·헤어·아이스크림·차) 2.5억 달러: 각 품목 미국 목록에 오른 한국 상위 브랜드 0곳', () => {
  const home = readFileSync('room.html', 'utf8');
  assert.match(home, /정수기·헤어·아이스크림·차 4개 품목\(2024년 대미 수출 2\.5억 달러\)/);
  const map = JSON.parse(readFileSync('data/hs_map.json', 'utf8')).categories;
  const sum = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
  const trade = JSON.parse(readFileSync('data/trade_us.json', 'utf8'));
  const groups = new Map();
  for (const p of sum) {
    const m = map[p.key];
    if (!m || !m.hs.length) continue;
    const g = groups.get(m.hs.join('+')) || { ps: [], hs: m.hs };
    g.ps.push(p);
    groups.set(m.hs.join('+'), g);
  }
  const zero = [...groups.values()].filter((g) => g.ps.every((p) => !p.listed));
  assert.equal(zero.length, 4);
  assert.equal(Math.round(zero.reduce((a, g) => a + g.hs.reduce((b, h) => b + trade.value_usd[h], 0), 0) / 1e7) / 10, 2.5);
});

test('영어 첫 마디: 고유 브랜드 수가 쓰이고 31·86이 브랜드 수로 나오지 않는다', () => {
  const f = byBrand('Round Lab', 'products-beauty-skincare');
  assert.match(callTurn(f, []).buyer.en, /^[A-Z][a-z]+(-[a-z]+)? of [a-z-]+ Korean brands miss US AI lists\. Round Lab is listed, but not in/);
  const none = FACTS.find((x) => x.stamps === 0 && x.found === 'no');
  assert.match(callTurn(none, []).buyer.en, /US AI lists, (including|\w+ included)|US AI lists, .* included/);
  for (const x of FACTS) {
    for (const p of [[], ['A']]) {
      assert.ok(!/\b(31|86) (top )?(Korean )?brands/.test(callTurn(x, p).buyer.en), x.brand);
    }
  }
});

test('옛 페이지 이름은 모든 쪽과 스크립트에 없다', () => {
  const files = ['index.html', 'js/app.js', 'scripts/prerender.mjs'];
  for (const d of ['c', 'prep']) for (const f of readdirSync(d)) if (f.endsWith('.html')) files.push(`${d}/${f}`);
  for (const f of files) assert.ok(!readFileSync(f, 'utf8').includes('수출 AI 레이더'), f);
  assert.ok(!/document\.title\s*=\s*'[^']*레이더/.test(readFileSync('js/app.js', 'utf8')));
});

test('영어 대사와 메일 속에 한글 제품명이 없고, 바이어 첫 마디에 Korean이 있다', () => {
  for (const f of FACTS) {
    const e = callEnd(f);
    const first = callTurn(f, []).buyer.en;
    const en = [first, e.mail, ...e.log.map((l) => l.en)].join('\n');
    assert.ok(!/[가-힣]/.test(en), `${f.brand}: ${(en.match(/.{0,20}[가-힣]+.{0,10}/) || [''])[0]}`);
    if (f.uniq && f.uniq.unlisted > 0 && (f.stamps > 0 || f.found === 'no')) assert.match(first, /Korean brands/, f.brand);
  }
});

test('품목 이름에 괄호 묶음이 있으면 품목이 두 번 나오지 않는다', () => {
  for (const f of FACTS) {
    const t = tradeFact(f);
    if (t) assert.ok(!/품목\)\s*품목/.test(t), t);
  }
});
