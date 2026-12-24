import { createRequire } from 'node:module';
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { formatMonthEdition } from '../js/labels.js';
import { esc } from '../js/call.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_DIR || 'playwright');
const tokens = readFileSync('css/tokens.css', 'utf8');

export function card(c) {
  const top = c.na.top.slice(0, 15);
  const kr = top.filter((b) => b.korean);
  const line = kr.length ? `가장 높은 것은 ${esc(kr[0].name)}, ${kr[0].rank}위` : `1위는 ${esc(top[0].name)}`;
  return `<!doctype html><meta charset="utf-8">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@600&display=swap">
  <style>${tokens}
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; padding: 64px 68px; background: var(--night); color: var(--ivory); font: 500 34px/1.4 var(--sans); word-break: keep-all; display: flex; flex-direction: column; }
  h1 { font-size: 88px; line-height: 1.1; letter-spacing: -.045em; font-weight: 800; }
  .t { margin-top: 14px; color: var(--ivory-2); }
  .n { margin-top: auto; display: flex; align-items: baseline; gap: 18px; font-size: 40px; font-weight: 700; }
  .n b { font: 600 132px/1 var(--mono); letter-spacing: -.06em; color: ${kr.length ? 'var(--dawn)' : 'var(--hush)'}; }
  .g { display: grid; grid-template-columns: repeat(15, 1fr); gap: 12px; margin-top: 20px; }
  .g i { height: 74px; border: 3px solid var(--night-3); font: 600 24px/68px var(--mono); text-align: center; color: var(--ivory-2); }
  .g .on { background: var(--dawn); border-color: var(--dawn); color: var(--ink); }
  .f { display: flex; justify-content: space-between; margin-top: 24px; font-size: 26px; color: var(--ivory-2); }
  </style><h1>${esc(c.name_ko)}</h1><p class="t">미국 AI에게 추천을 물으면 15위 안에 한국 브랜드와 제품은</p>
  <p class="n"><b>${kr.length}</b>개 <span style="font-weight:500;font-size:32px;color:var(--ivory-2)">${line}</span></p>
  <p class="g">${top.map((b) => `<i class="${b.korean ? 'on' : ''}">${b.rank}</i>`).join('')}</p>
  <p class="f"><span>출처: GenRank.com 북미 ${esc(formatMonthEdition(c.na.edition.week_start))}</span><span>내일 만날 바이어가 오늘 밤 전화합니다</span></p>`;
}

mkdirSync('og', { recursive: true });
const files = readdirSync('data/categories').filter((f) => f.endsWith('.json'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
for (const f of files) {
  const c = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));
  await page.setContent(card(c), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `og/${c.key}.png` });
  if (++n % 6 === 0) console.log(`tick ${n}/${files.length}`);
}
await browser.close();
if (!files.every((f) => existsSync(`og/${f.replace(/json$/, 'png')}`))) throw new Error('빠진 공유 그림이 있습니다');
