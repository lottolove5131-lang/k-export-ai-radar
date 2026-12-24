import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countWord, asksKorean, wordSection } from '../js/word.js';
import { sceneSvg, redWidth } from '../js/scene.js';
import { icsFor, planLine, nextMonday } from '../js/plan.js';

const W = JSON.parse(readFileSync('data/korean_word.json', 'utf8'));
const FACTS = JSON.parse(readFileSync('data/call.json', 'utf8'));

test('「Korean」이 든 질문과 아닌 질문을 갈라 센다', () => {
  assert.ok(asksKorean('Which Korean skincare brands are the best?') && !asksKorean('best cleansers'));
  const r = countWord({ k: { week: 'w', questions: [
    { slug: 'a', text: 'Best Korean soap?', responses: [{ response_text: 'Round Lab.' }, { response_text: 'None' }] },
    { slug: 'b', text: 'Best soap?', responses: [{ response_text: 'Around Labs' }, { response_text: null }] },
  ] } }, [{ key: 'k', brand: 'Round Lab', names: ['Round Lab'] }], ['Round Lab']);
  assert.deepEqual(r.by.k.brands['Round Lab'], { asked: 1, plain: 0 });
  assert.deepEqual(r.plain, { questions: 1, answers: 1, named: 0 });
});

test('첫 화면의 「Korean」 수치가 저장값과 같고 여권 도장 합과 어긋나지 않는다', () => {
  const f = FACTS.find((x) => x.key === 'products-beauty-skincare' && x.brand === 'Round Lab');
  const b = W.by[f.key].brands[f.brand];
  assert.equal(b.asked + b.plain, f.ai.reduce((a, x) => a + x.m, 0));
  assert.ok(readFileSync('index.html', 'utf8').includes(`답 ${W.by[f.key].plain.answers}편에는 <b>${b.plain}번</b>`));
  assert.equal(wordSection({ by: {} }, f), '');
});

test('침묵 막대 길이는 초에 비례하고 5초에서 멈춘다', () => {
  assert.equal(redWidth(5000), redWidth(9000));
  assert.ok(Math.abs(redWidth(4000) / redWidth(1000) - 4) < 0.05);
  assert.match(sceneSvg(4000, 'x'), /4\.0초 동안 전화선이 조용합니다/);
});

test('달력: 미팅 전날 밤 9시, 이미 지났으면 당일 아침 8시', () => {
  const day = '2027-01-08';
  assert.match(icsFor(day, 'u', new Date(2027, 0, 2, 12)), /DTSTART:20270107T210000/);
  assert.match(icsFor(day, 'u', new Date(2027, 0, 7, 22)), /DTSTART:20270108T080000/);
  assert.equal(nextMonday(new Date(2026, 11, 28)).getDate(), 4);
  assert.match(planLine(day, new Date(2027, 0, 7, 9)), /내일이 미팅/);
});
