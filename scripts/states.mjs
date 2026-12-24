import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SAY, AGAIN, SLOW_MS, STOP_MS } from '../js/states.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR || 'playwright');
const url = process.argv[2] || 'http://localhost:8080/';
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const accept = (p) => p.click('[data-call-start]');
const other = (p) => p.selectOption('[data-call-brand]', 'products-home-appliances-small|Cuckoo');
const live = '[data-call-live]';
const CASES = [
  { id: 'slow', name: '느린 응답(4초 늦춤)', file: 'call.json', route: async (r) => { await wait(4000); await r.continue(); }, act: accept, want: SAY.slow, then: '[data-cs]' },
  { id: 'stopped', name: '응답 없음', file: 'call.json', route: () => null, act: accept, want: `${SAY.stopped} ${AGAIN.call}` },
  { id: 'error', name: '오류 응답(HTTP 500)', file: 'call.json', route: (r) => r.fulfill({ status: 500, body: '' }), act: accept, want: `${SAY.failed} ${AGAIN.call}` },
  { id: 'cut', name: '브랜드를 바꿀 때 연결이 끊김', file: 'call.json', route: (r) => r.abort(), act: other, want: `${SAY.failed} ${AGAIN.brand}` },
  { id: 'empty', name: '빈 결과(측정값 없는 브랜드)', file: 'call.json', route: (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }), act: accept, want: SAY.empty },
  { id: 'answers', name: '답변 원문만 못 받음', file: 'answers.json', route: (r) => r.abort(), act: accept, want: SAY.noAnswer, at: '.cs-step + .cs-src' },
  { id: 'stale', name: '새 측정이 늦음(화면 시계를 30일 뒤로)', later: 30, act: async () => null, want: SAY.stale, at: '[data-next]' },
];
const b = await chromium.launch();
const rows = [];
for (const c of CASES) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  if (c.later) await p.clock.setFixedTime(new Date(Date.now() + c.later * 864e5));
  if (c.file) await p.route(`**/data/${c.file}`, c.route);
  await p.goto(url, { waitUntil: 'load' });
  const t0 = Date.now();
  await c.act(p);
  await p.waitForFunction(([q, w]) => document.querySelector(q)?.textContent.trim() === w, [c.at || live, c.want], { timeout: STOP_MS + 9000 });
  const ms = Date.now() - t0;
  await p.screenshot({ path: `docs/state-${c.id}.png` });
  const kept = c.act === other ? await p.inputValue('[data-call-brand]') : '';
  if (c.then) await p.waitForSelector(c.then, { timeout: 20000 });
  rows.push(`| ${c.name} | 「${c.want}」 | ${c.file ? `${(ms / 1000).toFixed(1)}초` : '열자마자'} | [화면](state-${c.id}.png) |`);
  console.log('tick', c.name, ms, kept, '오류', errs.length);
  if (errs.length) throw new Error(errs.join());
  await ctx.close();
}
await b.close();
writeFileSync('docs/states.md', `# 느리거나, 비었거나, 오류일 때의 화면

\`scripts/states.mjs\`가 크롬 390×844에서 자료 요청을 일부러 늦추고, 끊고, 비워서 화면에 뜬 말을 읽은 기록입니다. 알리는 기준은 ${SLOW_MS / 1000}초, 멈추는 기준은 ${STOP_MS / 1000}초입니다(\`js/states.js\`).

| 만든 상황 | 화면에 뜬 말 | 뜨기까지 | 캡처 |
|---|---|---|---|
${rows.join('\n')}

브랜드를 바꾸다 실패하면 고르기 칸도 먼저 있던 브랜드로 돌아가, 화면의 숫자와 이름이 어긋나지 않습니다.
`);
