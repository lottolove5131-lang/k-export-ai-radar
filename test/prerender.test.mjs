import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('첫 화면 HTML에 판정과 카테고리 카드가 미리 들어 있다', () => {
  const html = readFileSync('index.html', 'utf8');
  const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
  assert.ok(!html.includes('불러오는 중'));
  assert.equal((html.match(/class="card card-/g) || []).length, index.categories.length);
  assert.ok(html.includes('출처: GenRank.com'));
});

test('카테고리마다 미리 그린 쪽이 있고 자바스크립트 없이 읽힌다', () => {
  const keys = readdirSync('data/categories').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  for (const k of keys) {
    const page = readFileSync(`c/${k}.html`, 'utf8');
    assert.ok(page.includes('<h1'), k);
    assert.ok(!page.includes('js/app.js'), k);
    assert.ok(page.includes('../style.css'), k);
  }
});
