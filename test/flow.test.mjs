import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flowHtml, mailProof, mainQuestion, sampleMail } from '../js/flow.js';

const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));
const ANSWERS = JSON.parse(readFileSync('data/answers.json', 'utf8')).items;
const HOME = readFileSync('index.html', 'utf8');
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('첫 HTML에 Round Lab의 측정값, 답변 원문, 질문, 메일 줄이 차례로 있다', () => {
  const f = FACTS.find((x) => x.brand === 'Round Lab' && x.key === 'products-beauty-skincare');
  const flow = plain(HOME.slice(HOME.indexOf('data-flow'), HOME.indexOf('class="h-more"')));
  const at = [ANSWERS[`${f.key}|${f.brand}`].quote, mainQuestion(f).en, '4.0초', mailProof(f)].map((x) => flow.indexOf(x));
  assert.ok(at.every((x) => x > 0), at.join());
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test('모든 브랜드: 메일에 남는 줄은 메일 전문에 그대로 있고, 안 나온 AI는 질문이나 메일에서 짚는다', () => {
  for (const f of FACTS) {
    const line = mailProof(f);
    assert.ok(sampleMail(f, null).mail.includes(line), f.brand);
    const html = flowHtml(f, ANSWERS[`${f.key}|${f.brand}`] || null, null);
    assert.doesNotMatch(html, /undefined|NaN|null/, f.brand);
    assert.match(html, /class="fl-mail" lang="en">.*<mark>/, f.brand);
    for (const x of f.ai.filter((y) => y.t)) assert.ok(plain(html).includes(`${x.ko} ${x.m}/${x.t}편`), `${f.brand} ${x.ko}`);
  }
});

test('다른 브랜드를 고르면 Round Lab에서 잰 초를 그 브랜드의 초처럼 적지 않는다', () => {
  for (const f of FACTS) assert.doesNotMatch(flowHtml(f, null, null), /4\.0초|1\.2초/);
});
