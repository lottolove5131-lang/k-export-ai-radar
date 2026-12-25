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

const contrast = () => {
  const px = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 ? m : [...m, 1]; };
  const L = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { for (let x = e; x; x = x.parentElement) { const c = px(getComputedStyle(x).backgroundColor); if (c[3] > 0) return c; } return [255, 255, 255, 1]; };
  let n = 0;
  const bad = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const e = w.currentNode.parentElement;
    if (!w.currentNode.data.trim() || e.closest('svg, script, noscript, option') || !e.checkVisibility()) continue;
    const st = getComputedStyle(e);
    const [a, z] = [L(px(st.color)), L(back(e))].sort((p, q) => q - p);
    const big = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.66 && Number(st.fontWeight) >= 700);
    const v = (a + 0.05) / (z + 0.05);
    n += 1;
    if (v < (big ? 3 : 4.5)) bad.push(`${w.currentNode.data.trim().slice(0, 20)} ${v.toFixed(2)}`);
  }
  return { n, bad };
};
const PARTS = [['.h-when', '측정일과 다음 갱신일'], ['.h-head h1', '제목'], ['.svc', '무엇을 하는 서비스인지 한 줄'], ['.scene', '두 도시 그림'], ['.ear-row', '바이어 귀로 듣기'], ['.h-pick', '내 브랜드 고르기'], ['.h-fact', '고른 브랜드의 측정값 한 줄'], ['.h-ask', '그래서 바이어가 묻는 말'], ['[data-call-start]', '받기'], ['.h-lead', '데이터에서 찾은 사실 한 줄'], ['.h-flow', '측정값이 질문, 초, 메일이 되는 네 칸'], ['.fl-mail', '메일에 남는 줄'], ['.h-more', '첫 질문, 마이크(접음)'], ['.h-sheet', '끊고 남는 종이'], ['[data-ex-copy]', '메일 복사'], ['.h-origin', '한국 회사라고 밝히지 않는 AI 답'], ['.h-wrong', '틀리게 말한 AI 답'], ['.h-again', '미팅 날짜, 달력'], ['.h-names', '품목 비교'], ['.h-word', '「Korean」 유무'], ['.h-find', '54곳 가운데 32곳'], ['.h-three', '브랜드 셋 비교']];
const b = await chromium.launch();
let map = null;
let aa = null;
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
  if (w === 390) {
    map = await p.evaluate((parts) => parts.map(([q, n]) => { const x = document.querySelector(q).getBoundingClientRect(); return [n, Math.round(x.top + scrollY), Math.round(x.height)]; }), PARTS);
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    aa = await p.evaluate(contrast);
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = false; }));
    console.log('대비', aa.n, aa.bad);
  }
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

## 390×844에서 잰 첫 화면 순서

| 위에서(px) | 높이(px) | 자리 |
|---|---|---|
${map.map(([n, y, h], i) => `${i && y >= 844 && map[i - 1][1] < 844 ? '| 844 | | **여기까지가 첫 화면** |\n' : ''}| ${y} | ${h} | ${n} |`).join('\n')}

## 글자와 바탕의 대비(WCAG AA, 본문 4.5 이상)

접힌 곳까지 모두 펼치고 첫 화면의 글자 ${aa.n}곳을 하나씩 잰 결과 기준에 못 미치는 곳은 **${aa.bad.length}곳**입니다${aa.bad.length ? `: ${aa.bad.join(', ')}` : ''}. 그림 속 글자는 빼고 쟀습니다.

| 자리 | 글자 | 바탕 | 비율 |
|---|---|---|---|
${pairs.map(([a, c, n]) => `| ${n} | \`${tokens[a]}\` | \`${tokens[c]}\` | ${ratio(tokens[a], tokens[c])} : 1 |`).join('\n')}
`);
