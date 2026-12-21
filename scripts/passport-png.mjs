import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_DIR || 'playwright');

const list = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
mkdirSync('passport', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1040, height: 900 }, deviceScaleFactor: 1 });
let i = 0;
for (const p of list) {
  const file = p.png.replace(/^passport\//, '').replace(/\.png$/, '.html');
  await page.goto(pathToFileURL(path.resolve('prep', file)).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('article.passport').screenshot({ path: p.png });
  if (++i % 10 === 0 || i === list.length) console.log(`tick ${i}/${list.length} ${p.png}`);
}
await browser.close();
