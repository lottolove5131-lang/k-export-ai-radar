import { writeFileSync } from 'node:fs';

const { chromium } = await import(process.env.PLAYWRIGHT_DIR ? `file:///${process.env.PLAYWRIGHT_DIR}/index.mjs` : 'playwright');
const url = process.argv[2] || 'http://localhost:8080/';
const SIZES = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [768, 1024], [1440, 900]];

const measure = (sel) => {
  const vis = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && !e.disabled && !e.closest('p:not([class]), .h-ref, .call-src, figcaption, .foot'));
  const small = vis.filter((e) => Math.round(e.getBoundingClientRect().height) < 44).map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 16)}`);
  return { over: document.documentElement.scrollWidth - innerWidth, small };
};
const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ratio = (a, b) => {
  const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p);
  return ((x + 0.05) / (y + 0.05)).toFixed(1);
};

const b = await chromium.launch();
const rows = [];
let tokens;
for (const [w, h] of SIZES) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url, { waitUntil: 'networkidle' });
  const home = await p.evaluate(measure, 'button, select, summary, .h-btn, .h-src a, .h-room a');
  const accept = await p.evaluate(() => Math.round(document.querySelector('[data-call-start]').getBoundingClientRect().bottom));
  tokens = await p.evaluate(() => Object.fromEntries(['--night', '--ivory', '--ivory-2', '--hush', '--pick-2', '--paper', '--ink', '--ink-2', '--hush-ink'].map((n) => [n, getComputedStyle(document.documentElement).getPropertyValue(n).trim()])));
  await p.click('[data-call-start]');
  await p.waitForSelector('[data-phase="hush"]', { timeout: 40000 });
  const call = await p.evaluate(measure, '.cs button, .cs summary, .cs-src a');
  const speak = await p.evaluate(() => {
    const r = document.querySelector('[data-call-speak]').getBoundingClientRect();
    return { h: Math.round(r.height), end: Math.round(innerHeight - r.bottom) };
  });
  rows.push({ w, h, accept, home, call, speak, errs });
  console.log(`${w}x${h}`, accept, JSON.stringify(home), JSON.stringify(call), JSON.stringify(speak), errs.length);
  await c.close();
}
await b.close();
const cell = (m) => (m.small.length ? m.small.join(' / ') : '없음');
const pairs = [['--ivory', '--night', '통화 글자'], ['--ivory-2', '--night', '통화 보조 글자'], ['--hush', '--night', '침묵 초'], ['--pick-2', '--night', '입 뗀 뒤 초'], ['--ink', '--paper', '종이 글자'], ['--ink-2', '--paper', '종이 보조 글자'], ['--hush-ink', '--paper', '종이 위 침묵 초']];
writeFileSync('docs/phone-check.md', `# 휴대폰 화면 확인표

\`scripts/phone-check.mjs\`가 크롬 휴대폰 모드로 폭 ${SIZES.length}가지를 열어 첫 화면부터 첫 침묵까지 직접 눌러 보고 적은 값입니다. 실제 기기가 아니라 크롬의 화면 크기 흉내로 잰 값입니다.

| 화면 | 「받기」 아래 끝(첫 화면 높이) | 첫 화면 가로 넘침 | 44px 미만 버튼(첫 화면) | 통화 화면 가로 넘침 | 44px 미만 버튼(통화) | 「말 시작」 높이 · 바닥까지 | 오류 |
|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.w}×${r.h} | ${r.accept}px / ${r.h}px | ${r.home.over}px | ${cell(r.home)} | ${r.call.over}px | ${cell(r.call)} | ${r.speak.h}px · ${r.speak.end}px | ${r.errs.length}건 |`).join('\n')}

## 글자와 바탕의 대비(WCAG 비율, 본문 기준 4.5 이상)

| 자리 | 글자 | 바탕 | 비율 |
|---|---|---|---|
${pairs.map(([a, c, n]) => `| ${n} | \`${tokens[a]}\` | \`${tokens[c]}\` | ${ratio(tokens[a], tokens[c])} : 1 |`).join('\n')}
`);
