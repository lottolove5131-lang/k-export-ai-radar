import test from 'node:test';
import assert from 'node:assert/strict';
import { detectKorean, koreanBrands, inheritBrand } from '../scripts/lib/origin.mjs';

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

test('한국 식품을 파는 미국 회사는 한국 브랜드가 아니다', () => {
  assert.equal(detectKorean('American food company based in Oregon, specializing in authentic Korean fermented foods like kimchi since 1985.').korean, false);
  assert.equal(detectKorean('U.S. food brand specializing in Korean products, including kimchi.').korean, false);
  assert.equal(detectKorean('A Korean hydrogel sheet mask by BIODANCE.').korean, true);
});

test('한국 브랜드 이름으로 시작하는 제품은 그 브랜드 출신을 물려받는다', () => {
  const brands = koreanBrands({
    samsung: { name: 'Samsung', korean: true, evidence: 'South Korean multinational' },
    sam: { name: 'Samsung T7', korean: true, inherited: true, evidence: 'x' },
    apple: { name: 'Apple', korean: false },
  });
  assert.deepEqual(brands.map((b) => b.name), ['Samsung']);
  assert.equal(inheritBrand('Samsung T9', brands).korean, true);
  assert.equal(inheritBrand('Samsonite Freeform', brands), null);
  assert.equal(inheritBrand('Samsung', brands), null);
});

test('설명에 출신이 없는 한국 브랜드는 수동 판정 이유를 근거로 남긴다', () => {
  const overrides = { 'spectra-s1-plus': '스펙트라(Spectra)는 한국 유진메디케어의 유축기 브랜드' };
  const r = detectKorean('A popular hospital-grade electric breast pump known for its quiet motor.', overrides, 'spectra-s1-plus');
  assert.equal(r.korean, true);
  assert.match(r.evidence, /유진메디케어/);
  assert.equal(detectKorean('A popular hospital-grade electric breast pump.', {}, 'spectra-s1-plus').korean, false);
});
