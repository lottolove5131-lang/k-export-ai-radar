import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { speechAt, longest, gapLine, tapeSvg, sec, REFS, LINE_MS } from '../js/silence.js';

const frames = (fn, ms = 6000) => Array.from({ length: ms / 40 }, (_, i) => ({ t: i * 40, rms: fn(i * 40) }));

const room = (v) => Array.from({ length: 50 }, (_, i) => v * (1 + 0.1 * Math.sin(i)));
const voice = (t, from) => 0.03 + 0.07 * Math.abs(Math.sin((t - from) / 90));

test('말 시작: 2.0초에 커진 소리의 첫 순간을 돌려준다', () => {
  assert.equal(speechAt(frames((t) => (t < 2000 ? 0.004 : voice(t, 2000))), room(0.004)), 2000);
});

test('말 시작: 0.1초도 안 되는 딸깍 소리는 말로 치지 않는다', () => {
  assert.equal(speechAt(frames((t) => (t >= 1000 && t < 1080 ? 0.2 : t >= 3000 ? voice(t, 3000) : 0.004)), room(0.004)), 3000);
});

test('말 시작: 질문이 끝날 때 이미 나고 있던 고른 소음은 말로 치지 않는다', () => {
  const fan = (t) => 0.03 * (1 + 0.1 * Math.sin(t));
  assert.equal(speechAt(frames(fan), room(0.002)), null);
  assert.equal(speechAt(frames((t) => (t < 2400 ? fan(t) : fan(t) + voice(t, 2400))), room(0.002)), 2400);
  assert.equal(speechAt(frames((t) => (t < 480 ? fan(t) : fan(t) + voice(t, 480))), room(0.002)), 480);
});

test('말 시작: 시끄러운 방에서는 방금까지의 소리보다 커져야 말이다', () => {
  assert.equal(speechAt(frames((t) => 0.02 * (1 + 0.4 * Math.sin(t / 70))), room(0.02)), null);
});

test('가장 긴 침묵: 질문이 끝나기 전에 답한 턴은 빼고 고른다', () => {
  const g = [{ n: 1, ms: 900, via: 'voice' }, { n: 2, ms: 0, via: 'early' }, { n: 3, ms: 4200, via: 'tap' }];
  assert.equal(longest(g).n, 3);
  assert.equal(longest([g[1]]), null);
  assert.match(gapLine(null), /재지 못했습니다/);
  assert.match(gapLine(g[2]), /질문 3/);
  assert.match(gapLine({ n: 1, ms: LINE_MS, via: 'voice' }), /0\.7초 안에/);
});

test('침묵 띠: 막대 길이가 초에 비례하고 다시 받은 초가 겹쳐진다', () => {
  const s = tapeSvg([{ n: 1, ms: 2000, via: 'voice' }, { n: 2, ms: 4000, via: 'voice', again: 1000 }]);
  const w = [...s.matchAll(/class="t-(?:gap[^"]*|again)" x="\d+" y="[\d.]+" width="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(w.length, 3);
  assert.ok(Math.abs(w[1] / w[0] - 2) < 0.01);
  assert.ok(Math.abs(w[1] / w[2] - 4) < 0.02);
  assert.match(s, /다시 1\.0초/);
  assert.equal(sec(99999), '20.0');
});

test('근거 문헌 다섯 건이 저자·연도·주소와 함께 첫 HTML에 있다', () => {
  const home = readFileSync('index.html', 'utf8');
  assert.equal(REFS.length, 5);
  for (const r of REFS) {
    assert.ok(home.includes(r.url), r.id);
    assert.ok(home.includes(`(${r.year})`), r.id);
  }
  assert.match(home, /한계도 적습니다/);
});
