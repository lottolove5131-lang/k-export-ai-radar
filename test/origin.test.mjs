import test from 'node:test';
import assert from 'node:assert/strict';
import { detectKorean } from '../scripts/lib/origin.mjs';

test('한국 출신 설명을 찾아낸다', () => {
  assert.equal(detectKorean('A widely popular instant noodle brand from South Korea, known for its spicy broth.').korean, true);
  assert.equal(detectKorean('A South Korean food and beverage company founded in 1965.').korean, true);
  assert.equal(detectKorean('A Korean skincare brand known for snail mucin.').korean, true);
});

test('한국풍·한국식 표현은 한국 브랜드로 보지 않는다', () => {
  assert.equal(detectKorean('An American sauce maker with a Korean-style gochujang glaze.').korean, false);
  assert.equal(detectKorean('A Texas restaurant chain serving Korean BBQ plates.').korean, false);
  assert.equal(detectKorean('An American dermatologist-developed skincare brand.').korean, false);
});

test('설명이 없으면 한국 브랜드가 아니다', () => {
  assert.deepEqual(detectKorean(''), { korean: false, evidence: null });
  assert.deepEqual(detectKorean(null), { korean: false, evidence: null });
});

test('수동 판정이 설명보다 앞선다', () => {
  assert.equal(detectKorean('from South Korea', { 'x-brand': false }, 'x-brand').korean, false);
  assert.equal(detectKorean('An American brand', { 'y-brand': true }, 'y-brand').korean, true);
});

test('근거 문장을 돌려준다', () => {
  const r = detectKorean('Founded decades ago, this is a beauty brand from South Korea that sells sheet masks worldwide.');
  assert.match(r.evidence, /from South Korea/);
});
