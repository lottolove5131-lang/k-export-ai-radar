import test from 'node:test';
import assert from 'node:assert/strict';
import { percentages, typeRows, topSurfaces, leaderPhrase, matchesQuery, matchedBrand } from '../js/calc.js';

test('비율은 반올림해도 합이 100', () => {
  for (const v of [[57, 18, 14, 12, 11], [1, 1, 1], [26, 19, 13, 12, 10, 6, 1], [7, 0, 0]]) {
    assert.equal(percentages(v).reduce((a, b) => a + b, 0), 100, String(v));
  }
  assert.deepEqual(percentages([0, 0]), [0, 0]);
});

test('사이트 종류는 상위 5종과 「그 밖」 줄로, 합 100', () => {
  const types = [9, 8, 7, 6, 5, 4, 3].map((n, i) => ({ type: `t${i}`, responses: n }));
  const rows = typeRows(types);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.at(-1), { type: 'rest', responses: 7, count: 2, pct: rows.at(-1).pct });
  assert.equal(rows.reduce((a, r) => a + r.pct, 0), 100);
  assert.equal(typeRows(types.slice(0, 3)).length, 3);
});

test('가장 자주 꺼낸 AI가 동률이면 모두 돌려주고 문장도 동률로', () => {
  const rows = [
    { name: 'A', mentions: 1, trials: 6 }, { name: 'B', mentions: 1, trials: 6 },
    { name: 'C', mentions: 0, trials: 6 }, { name: 'D', mentions: 1, trials: 6 }, { name: 'E', mentions: 1, trials: 6 },
  ];
  const top = topSurfaces(rows);
  assert.equal(top.max, 1);
  assert.deepEqual(top.leaders.map((l) => l.name), ['A', 'B', 'D', 'E']);
  assert.equal(leaderPhrase(['Claude', 'Gemini', '구글 AI 모드', 'MS Copilot'], 1), 'Claude·Gemini 등 4곳이 같습니다(각 1회)');
  assert.equal(leaderPhrase(['Claude', 'Gemini'], 3), 'Claude·Gemini 2곳이 같습니다(각 3회)');
  assert.equal(leaderPhrase(['Gemini'], 5), 'Gemini(5회)');
  assert.deepEqual(topSurfaces([{ mentions: 0, trials: 4 }]), { max: 0, leaders: [] });
  assert.equal(topSurfaces([{ mentions: 3, trials: 0 }, { mentions: 1, trials: 4 }]).max, 1);
});

test('검색은 카테고리 이름과 북미·한국 표의 브랜드 이름까지 본다', () => {
  const feeding = { name_ko: '수유 및 이유 용품', name_en: 'Feeding', brands_na: ['Spectra S1 Plus', 'Elvie Pump'], brands_kr: ['스펙트라 Wearable', '헤겐'] };
  assert.equal(matchesQuery(feeding, '스펙트라'), true);
  assert.equal(matchesQuery(feeding, 'spectra'), true);
  assert.equal(matchesQuery(feeding, 'S1Plus'), true);
  assert.equal(matchesQuery(feeding, '수유'), true);
  assert.equal(matchesQuery(feeding, '라네즈'), false);
  assert.equal(matchedBrand(feeding, '스펙트라'), '스펙트라 Wearable');
  assert.equal(matchedBrand(feeding, '수유'), null);
});
