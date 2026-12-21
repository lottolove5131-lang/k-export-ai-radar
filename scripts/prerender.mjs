import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { homeView, detailView } from '../js/views.js';
import { formatWeek, formatMonthEdition } from '../js/labels.js';
import { prepList, prepRows, prepSheet, prepView, prepHubView, prepFile, nextRefresh } from '../js/prep.js';

const SITE = 'https://lottolove5131-lang.github.io/k-export-ai-radar/';
const refresh = nextRefresh();
const escA = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const meta = (html, { title, desc, path }) => {
  let out = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escA(title)}</title>`);
  out = out.replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escA(desc)}">`);
  out = out.replace(/\s*<meta property="og:[^>]*>|\s*<meta name="twitter:[^>]*>|\s*<link rel="canonical"[^>]*>/g, '');
  const tags = [
    `<link rel="canonical" href="${SITE}${path}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escA(title)}">`,
    `<meta property="og:description" content="${escA(desc)}">`,
    `<meta property="og:url" content="${SITE}${path}">`,
    `<meta property="og:image" content="${SITE}og.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].map((t) => `
  ${t}`).join('');
  return out.replace(/(<meta name="description"[^>]*>)/, (m) => m + tags);
};

const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
const weeks = `북미 ${formatMonthEdition(index.na_week)} · 한국 ${formatWeek(index.kr_week)}`;
const shell = readFileSync('index.html', 'utf8');

const fill = (html, re, body) => {
  if (!re.test(html)) throw new Error(`표시 자리를 찾지 못했습니다: ${re}`);
  const inner = body.startsWith('$1') && body.endsWith('$2') ? body.slice(2, -2) : null;
  return inner == null ? html.replace(re, body) : html.replace(re, (m, a, b) => a + inner + b);
};
const PRE_APP = /(<main id="app" tabindex="-1">)[\s\S]*?(<\/main>)/;
const PRE_WEEKS = /(<span class="weeks" id="weeks" aria-live="polite">)[\s\S]*?(<\/span>)/;

const home = homeView(index, { query: '', group: 'all', watch: [], fresh: [] })
  .replace(/href="#c\/([a-z0-9-]+)"/g, 'href="c/$1.html"');
let out = fill(shell, PRE_APP, `$1${home}$2`);
const plist = prepList(index);
out = meta(out, { title: '수출 AI 레이더 — 바이어 미팅 전 한 장: 미국 AI에 실리기 위해 할 일', desc: `한국 AI는 추천하는데 북미 AI는 모르는 한국 브랜드 ${plist.length}개마다, 북미 AI가 인용한 사이트·기사와 북미 1위와의 차이를 GenRank.com 측정값으로 뽑은 인쇄용 체크리스트`, path: '' });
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
    .replace(/href="#"/g, 'href="../index.html"')
    .replace(/href="prep\//g, 'href="../prep/');
  let page = shell
    .replace(/href="style\.css"/, 'href="../style.css"')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${c.name_ko} — 수출 AI 레이더</title>`)
    .replace(/<a class="brand" href="#">/, '<a class="brand" href="../index.html">')
    .replace(/\s*<script type="module" src="js\/app\.js"><\/script>/, '');
  page = meta(page, { title: `${c.name_ko} — 북미 AI 추천 속 한국 브랜드 · 수출 AI 레이더`, desc: `${c.name_ko}(${c.name_en}): 북미 AI 추천 15위와 한국 AI 추천 10위, 한국 브랜드 판정, AI별 언급, 북미 AI 인용 사이트. 출처 GenRank.com`, path: `c/${key}.html` });
  page = fill(page, PRE_APP, `$1${body}$2`);
  page = fill(page, PRE_WEEKS, `$1${weeks}$2`);
  writeFileSync(`c/${key}.html`, page);
  n++;
}
const subShell = (title, desc, path) => meta(shell
  .replace(/href="style\.css"/, 'href="../style.css"')
  .replace(/<a class="brand" href="#">/, '<a class="brand" href="../index.html">')
  .replace(/\s*<script type="module" src="js\/app\.js"><\/script>/, ''), { title, desc, path });
if (existsSync('prep')) rmSync('prep', { recursive: true });
mkdirSync('prep');
let m = 0;
for (const f of readdirSync('data/categories')) {
  if (!f.endsWith('.json')) continue;
  const c = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));
  for (const row of prepRows(c)) {
    const sheet = prepSheet(c, row);
    const file = prepFile(c.key, row.brand);
    let page = subShell(`${row.brand} 북미 AI 노출 준비표 — ${c.name_ko} · 수출 AI 레이더`,
      `${row.brand}(${row.kr_name}): 한국 AI ${row.kr_rank}위, 북미 AI 추천 15위 밖. 북미 AI가 가장 많이 인용한 매체 ${sheet.media.map((s) => s.domain).slice(0, 3).join(', ')}, 북미 1위와의 언급 차이, 빠진 AI를 담은 바이어 미팅 전 준비표. 출처 GenRank.com`,
      `prep/${file}`);
    page = fill(page, PRE_APP, `$1${prepView(sheet, { refresh })}$2`);
    page = fill(page, PRE_WEEKS, `$1${weeks}$2`);
    writeFileSync(`prep/${file}`, page);
    m++;
  }
}
let hub = subShell(`한국 AI는 알고 북미 AI는 모르는 한국 브랜드 ${plist.length}개 — 수출 준비 체크리스트`,
  `한국 AI 추천 10위 안, 북미 AI 추천 15위 밖인 한국 브랜드 ${plist.length}개의 바이어 미팅 전 체크리스트 목록. 출처 GenRank.com`, 'prep/index.html');
hub = fill(hub, PRE_APP, `$1${prepHubView(plist, { refresh })}$2`);
hub = fill(hub, PRE_WEEKS, `$1${weeks}$2`);
writeFileSync('prep/index.html', hub);
if (m !== plist.length) throw new Error(`체크리스트 수 불일치: ${m} vs ${plist.length}`);
console.log(`준비표 ${m}쪽과 목록 쪽을 그렸습니다`);
console.log(`첫 화면과 카테고리 ${n}쪽을 HTML로 미리 그렸습니다 (${weeks})`);
