import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { homeView, detailView } from '../js/views.js';
import { formatWeek, formatMonthEdition } from '../js/labels.js';

const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
const weeks = `북미 ${formatMonthEdition(index.na_week)} · 한국 ${formatWeek(index.kr_week)}`;
const shell = readFileSync('index.html', 'utf8');

const fill = (html, re, body) => {
  if (!re.test(html)) throw new Error(`표시 자리를 찾지 못했습니다: ${re}`);
  return html.replace(re, body);
};
const PRE_APP = /(<main id="app" tabindex="-1">)[\s\S]*?(<\/main>)/;
const PRE_WEEKS = /(<span class="weeks" id="weeks" aria-live="polite">)[\s\S]*?(<\/span>)/;

const home = homeView(index, { query: '', group: 'all', watch: [], fresh: [] })
  .replace(/href="#c\/([a-z0-9-]+)"/g, 'href="c/$1.html"');
let out = fill(shell, PRE_APP, `$1${home}$2`);
out = fill(out, PRE_WEEKS, `$1${weeks}$2`);
writeFileSync('index.html', out);

if (existsSync('c')) rmSync('c', { recursive: true });
mkdirSync('c');
let n = 0;
for (const f of readdirSync('data/categories')) {
  if (!f.endsWith('.json')) continue;
  const key = f.slice(0, -5);
  const c = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));
  const body = detailView(c, { watching: false })
    .replace(/<button type="button" class="btn" data-copy>[\s\S]*?<\/button>\s*<button type="button" class="btn ghost" data-watch[^>]*>[\s\S]*?<\/button>/,
      `<a class="btn" href="../#c/${key}">요약 복사·지켜보기는 여기서</a>`)
    .replace(/href="#c\/([a-z0-9-]+)"/g, 'href="$1.html"')
    .replace(/href="#"/g, 'href="../index.html"');
  let page = shell
    .replace(/href="style\.css"/, 'href="../style.css"')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${c.name_ko} — 수출 AI 레이더</title>`)
    .replace(/<a class="brand" href="#">/, '<a class="brand" href="../index.html">')
    .replace(/\s*<script type="module" src="js\/app\.js"><\/script>/, '');
  page = fill(page, PRE_APP, `$1${body}$2`);
  page = fill(page, PRE_WEEKS, `$1${weeks}$2`);
  writeFileSync(`c/${key}.html`, page);
  n++;
}
console.log(`첫 화면과 카테고리 ${n}쪽을 HTML로 미리 그렸습니다 (${weeks})`);
