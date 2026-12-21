import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bridgeRows, krBrandOf } from '../js/calc.js';

test('한글 브랜드 이름을 영문 브랜드로 맞춘다', () => {
  assert.equal(krBrandOf('종가 총각김치').en[0], 'Jongga');
  assert.equal(krBrandOf('농심 신라면').en[0], 'Nongshim');
  assert.equal(krBrandOf('Apple AirPods Pro 3'), null);
});

test('한국 AI 순위의 한국 브랜드를 북미 AI 순위와 잇고, 없으면 null', () => {
  const kr = [{ rank: 1, name: '종가' }, { rank: 2, name: '종가 총각김치' }, { rank: 3, name: '노브랜드 포기김치' }, { rank: 4, name: '비비고' }];
  const na = [{ rank: 1, name: 'Jongga' }, { rank: 2, name: 'Bibigo' }];
  const rows = bridgeRows(kr, na);
  assert.deepEqual(rows.map((r) => [r.kr_rank, r.brand, r.na_rank]), [[1, 'Jongga', 1], [4, 'Bibigo', 2]]);
});

test('단어 경계로만 맞춘다(LG가 다른 단어 속에 들어가도 맞추지 않음)', () => {
  const rows = bridgeRows([{ rank: 1, name: 'LG전자' }], [{ rank: 1, name: 'Algae Serum' }, { rank: 2, name: 'LG OLED evo' }]);
  assert.equal(rows[0].na_rank, 2);
});
