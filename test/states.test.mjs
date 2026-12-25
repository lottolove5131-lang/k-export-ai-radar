import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SAY, AGAIN, SLOW_MS, STOP_MS, failText, withSlowNotice, isStale } from '../js/states.js';
import { hearLink, readHear, askedText } from '../js/share.js';
import { callTurn } from '../js/call.js';

const HOME = readFileSync('index.html', 'utf8');
const UI = readFileSync('js/callui.js', 'utf8');
const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));

test('느린 응답: 2.5초에 알리고 그 말이 첫 HTML에도 있다', () => {
  assert.equal(SLOW_MS, 2500);
  assert.match(UI, /withSlowNotice\(job/);
  assert.ok(HOME.includes(SAY.slow));
});

test('느린 응답: 기다리는 동안 말이 뜨고, 답이 오면 지워지고, 실패하면 이유가 남는다', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const seen = [];
  let done;
  const p = withSlowNotice(new Promise((ok) => { done = ok; }), (m) => seen.push(m));
  t.mock.timers.tick(2499);
  assert.deepEqual(seen, []);
  t.mock.timers.tick(1);
  assert.deepEqual(seen, [SAY.slow]);
  done(7);
  assert.equal(await p, 7);
  assert.deepEqual(seen, [SAY.slow, '']);
  assert.equal(await withSlowNotice(Promise.reject(new Error('500')), (m) => seen.push(m)), null);
  assert.equal(seen.at(-1), failText(new Error('500')));
});

test('응답 없음: 15초에 멈추고 오류와 다른 말을 한다', () => {
  assert.equal(STOP_MS, 15000);
  assert.match(UI, /AbortSignal\.timeout\(STOP_MS\)/);
  const e = new DOMException('x', 'TimeoutError');
  assert.equal(failText(e), `${SAY.stopped} ${AGAIN.call}`);
  assert.ok(HOME.includes(failText(e)));
});

test('오류: 다시 할 일을 함께 알린다', () => {
  assert.equal(failText(new Error('500')), `${SAY.failed} ${AGAIN.call}`);
  assert.equal(failText(new TypeError('x'), AGAIN.brand), `${SAY.failed} ${AGAIN.brand}`);
  assert.ok(HOME.includes(failText(new Error('500'))));
});

test('빈 결과: 측정값이 없는 브랜드와 답변 원문이 없는 때를 알린다', () => {
  for (const k of ['empty', 'noAnswer']) {
    assert.ok(HOME.includes(SAY[k]), k);
    assert.ok(UI.includes(`SAY.${k}`), k);
  }
});

test('늦은 측정: 다음 갱신일에서 이틀이 지나야 알린다', () => {
  assert.equal(isStale('2026-12-28', new Date('2026-12-29T12:00:00+09:00')), false);
  assert.equal(isStale('2026-12-28', new Date('2026-12-30T12:00:00+09:00')), true);
  assert.match(HOME, /data-next="\d{4}-\d\d-\d\d"/);
});

test('침묵 링크: 브랜드, 질문, 초만 담고 그대로 되읽는다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const want = { key: f.key, brand: f.brand, ms: 4000, again: 1200, turn: 'A' };
  const url = new URL(hearLink('https://x.test/#old', want));
  assert.deepEqual(readHear(url.hash), want);
  assert.deepEqual([...new URLSearchParams(url.hash.slice(6)).keys()].sort(), ['again', 'b', 'ms', 'q']);
  assert.equal(askedText(f, 'A'), callTurn(f, ['A']).buyer.en);
  assert.equal(askedText(f, ''), callTurn(f, []).buyer.en);
});

test('침묵 링크: 손댄 값은 읽지 않는다', () => {
  assert.equal(readHear('#hear?b=x%7Cy&ms=99999'), null);
  assert.equal(readHear('#hear?b=x&ms=10'), null);
  assert.equal(askedText(FACTS[0], '<img>'), null);
  assert.equal(askedText(FACTS[0], 'A.nope'), null);
});

test('README에 적은 파일과 줄에 그 코드가 실제로 있다', () => {
  const md = readFileSync('README.md', 'utf8');
  const refs = [...md.matchAll(/\[([\w./-]+):(\d+)\]\(([\w./-]+)#L(\d+)\) `([^`]+)`/g)];
  assert.ok(refs.length >= 15, String(refs.length));
  for (const [, file, line, href, l2, code] of refs) {
    assert.equal(href, file);
    assert.equal(l2, line);
    assert.ok((readFileSync(file, 'utf8').split(/\r?\n/)[line - 1] || '').includes(code), `${file}:${line} ${code}`);
  }
  for (const [, path] of md.matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(existsSync(path), path);
  for (const k of Object.values(SAY)) assert.ok(md.includes(k), k);
});

test('첫 HTML: 숫자와 인용이 있는 자리마다 GenRank 원문 링크가 있다', () => {
  const part = (a, b) => HOME.slice(HOME.indexOf(a), HOME.indexOf(b, HOME.indexOf(a)));
  const spots = { 측정값: part('data-call-fact', '</p>'), 네칸: part('data-flow', 'class="h-more"'), 틀린답: part('class="h-wrong"', '</section>'), 품목: part('class="h-names"', '</section>'), 단어: part('class="h-word"', '</section>'), 브랜드54: part('class="h-find"', 'class="h-three"'), 세브랜드: part('class="h-three"', '</section>'), 답변: part('class="h-heard"', '</section>') };
  for (const [k, h] of Object.entries(spots)) assert.match(h, /href="https:\/\/www\.genrank\.com\/(en-us|ko-kr)\/[cq]\/[^"]+"/, k);
  const quotes = (HOME.match(/class="fl-quote"|<blockquote lang="en">/g) || []).length;
  assert.ok((HOME.match(/class="gr" href="https:\/\/www\.genrank\.com\/en-us\/q\//g) || []).length >= quotes);
  const rows = part('class="h-names"', '</section>').match(/<tr/g).length;
  assert.equal(part('class="h-names"', '</section>').match(/class="gr"/g).length, rows);
});

test('이번 주 한국 순위가 바뀐 브랜드: 지난주 순위와 실제로 다르고 고르기 칸에 있다', () => {
  const cats = new Map(JSON.parse(readFileSync('data/index.json', 'utf8')).categories.map((c) => [c.key, c]));
  const part = HOME.slice(HOME.indexOf('class="h-moves"'), HOME.indexOf('</ul>', HOME.indexOf('class="h-moves"')));
  const picks = [...part.matchAll(/<br>(?:(\d+)위|10위 밖)에서 <b>(\d+)위<\/b>[\s\S]*?data-swap="([^"|]+)\|([^"]+)"/g)];
  assert.ok(picks.length > 0);
  for (const [, was, now, key, brand] of picks) {
    const f = FACTS.find((x) => x.key === key && x.brand === brand.replace(/&amp;/g, '&'));
    assert.equal(String(f.kr_rank), now);
    assert.equal(cats.get(key).brands_kr_prev[now - 1] ?? null, was ? Number(was) : null);
    assert.ok(HOME.includes(`<option value="${key}|${brand}"`), brand);
  }
});
