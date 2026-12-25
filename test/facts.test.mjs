import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { countOrigin, missingAtHome, saysKorea, originSection, originLead } from '../js/origin.js';

const O = JSON.parse(readFileSync('data/origin.json', 'utf8'));
const HOME = readFileSync('index.html', 'utf8');
const README = readFileSync('README.md', 'utf8');

test('한국을 밝혔는지는 링크 주소까지 넓게 본다', () => {
  for (const s of ['a South Korean brand', 'K-beauty favorite', 'https://x.com/korean-skincare', 'Jeju volcanic clay']) assert.equal(saysKorea(s), true, s);
  for (const s of ['Coway Airmega', 'K-carbon filter', '', null]) assert.equal(saysKorea(s), false, String(s));
});

test('질문에 Korean이 든 답과 한국 브랜드가 없는 답은 세지 않는다', () => {
  const row = (x) => ({ key: 'products-home-air', ai: 'a', asked: false, brands: ['Coway'], said: false, ...x });
  const c = countOrigin([row(), row({ said: true }), row({ asked: true }), row({ brands: [] })]);
  assert.deepEqual([c.answers, c.said, c.home.answers, c.brands[0].answers], [2, 1, 2, 2]);
  const m = missingAtHome([row({ key: 'products-beauty-masks', brands: ['Biodance', 'Cosrx'] })], [['코스알엑스 세럼']]);
  assert.deepEqual(m.missing.map((x) => x.name), ['Biodance']);
});

test('npm run facts가 내는 숫자와 화면, README가 같다', () => {
  const out = execFileSync(process.execPath, ['scripts/facts.mjs'], { encoding: 'utf8' });
  const all = out.match(/전체: 답 (\d+)편 중 한국을 밝힌 답 (\d+)편/).slice(1).map(Number);
  assert.deepEqual(all, [O.answers, O.said]);
  const coway = out.match(/Coway: 답 (\d+)편 중 한국을 밝힌 답 (\d+)편/).slice(1).map(Number);
  const b = O.brands.find((x) => x.name === 'Coway');
  assert.deepEqual(coway, [b.answers, b.said]);
  assert.ok(HOME.includes(originSection(O)) && HOME.includes(originLead(O)));
  for (const s of [`${all[0]}편 중 **${all[0] - all[1]}편**`, `| Coway | ${coway[0]} | **${coway[1]}** |`]) assert.ok(README.includes(s), s);
  for (const x of O.missing.missing) assert.ok(out.includes(`${x.name}: 미국 AI 화장품 답 ${x.answers}편, 한국 10위 안 0번`), x.name);
  assert.equal(originSection(null), '');
});
