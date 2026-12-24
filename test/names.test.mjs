import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { koreanIn, namesSection } from '../js/names.js';
import { factLine } from '../js/call.js';

const W = JSON.parse(readFileSync('data/korean_names.json', 'utf8'));
const HOME = readFileSync('index.html', 'utf8');

test('한국 브랜드 이름은 낱말로만 찾고 링크 주소와 붙임표 낱말은 세지 않는다', () => {
  assert.deepEqual(koreanIn('COSRX and Tony Moly'), ['Tonymoly', 'Cosrx']);
  assert.deepEqual(koreanIn('multi-round lab analysis, skin barrier, https://a.com/laneige'), []);
  assert.deepEqual(koreanIn(null), []);
});

test('내려받는 집계표를 다시 세면 품목별 편수와 같다', () => {
  const lines = readFileSync('data/answers_index.csv', 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1);
  assert.equal(lines.length, W.answers);
  for (const c of W.cats) {
    const mine = lines.filter((l) => l.startsWith(`${c.key},`));
    assert.equal(mine.length, c.answers, c.key);
    assert.equal(mine.filter((l) => !/,\d{4}-\d\d-\d\d,,https/.test(l)).length, c.named, c.key);
  }
});

test('첫 화면에 품목 비교와 측정일, 다음 갱신일, 브랜드 고르기가 받기보다 먼저 있다', () => {
  const at = ['class="h-when"', '다음 갱신', '<h1>', 'data-call-brand', 'data-call-fact', 'data-call-start'].map((k) => HOME.indexOf(k));
  assert.ok(at.every((x) => x > 0));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
  assert.match(HOME, /다음 갱신 \d+월 \d+일\(월\)/);
  for (const c of W.cats) assert.ok(HOME.includes(`<b>${c.named}</b>/${c.answers}편`), c.key);
  assert.ok(HOME.includes('href="data/answers_index.csv" download'));
  assert.equal(namesSection(null), '');
});

test('브랜드를 고르면 바로 아래 한 줄이 그 브랜드의 측정값으로 바뀐다', () => {
  const F = JSON.parse(readFileSync('data/call.json', 'utf8'));
  const lines = new Set(F.map(factLine));
  assert.ok(lines.size > F.length / 2);
  for (const f of F) assert.ok(factLine(f).includes(`<b>${f.kr_rank}위</b>`), f.brand);
});
