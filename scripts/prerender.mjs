import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { homeView, detailView } from '../js/views.js';
import { formatWeek, formatMonthEdition } from '../js/labels.js';
import { prepList, prepRows, weeklyMoves, prepSheet, prepView, prepHubView, prepFile, nextRefresh } from '../js/prep.js';
import { tradeOf, tradeRows, tradeSection, tradeLine, findingHtml, tradeForCall, uniqueBrands } from '../js/trade.js';
import { genrankCategory } from '../js/labels.js';
import { stateOf, EXTRA_KEYS } from '../js/brandcheck.js';
import { callFacts, callCard } from '../js/call.js';
import { homePage } from '../js/home.js';
import { wordFact } from '../js/word.js';
import { passportOf, passportPage, passportBand, passportHub, passPath, verdictLine } from '../js/passport.js';

const NO_PICTO = /\p{Extended_Pictographic}\uFE0F?\s?/gu;
const SITE = 'https://lottolove5131-lang.github.io/k-export-ai-radar/';
const refresh = nextRefresh();
const escA = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pngSize = (f) => { const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const meta = (html, { title, desc, path, image = 'og.png' }) => {
  let out = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escA(title)}</title>`);
  out = out.replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escA(desc)}">`);
  out = out.replace(/\s*<meta property="og:[^>]*>|\s*<meta name="twitter:[^>]*>|\s*<link rel="canonical"[^>]*>/g, '');
  const [iw, ih] = pngSize(existsSync(image) ? image : 'og.png');
  const tags = [
    `<link rel="canonical" href="${SITE}${path}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escA(title)}">`,
    `<meta property="og:description" content="${escA(desc)}">`,
    `<meta property="og:url" content="${SITE}${path}">`,
    `<meta property="og:image" content="${SITE}${image}">`,
    `<meta property="og:image:width" content="${iw}">`,
    `<meta property="og:image:height" content="${ih}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].map((t) => `
  ${t}`).join('');
  return out.replace(/(<meta name="description"[^>]*>)/, (m) => m + tags);
};

const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
const weeks = `북미 ${formatMonthEdition(index.na_week)} · 한국 ${formatWeek(index.kr_week)}`;
const shell = readFileSync('room.html', 'utf8');

const fill = (html, re, body) => {
  if (!re.test(html)) throw new Error(`표시 자리를 찾지 못했습니다: ${re}`);
  const inner = body.startsWith('$1') && body.endsWith('$2') ? body.slice(2, -2) : null;
  return inner == null ? html.replace(re, body) : html.replace(re, (m, a, b) => a + inner + b);
};
const PRE_APP = /(<main id="app" tabindex="-1">)[\s\S]*?(<\/main>)/;
const PRE_PP = /(<div id="pp-home">)[\s\S]*?(<\/div><!--pp-end-->)/;
const PASS = existsSync('data/passport.json') ? JSON.parse(readFileSync('data/passport.json', 'utf8')) : { categories: {} };
const CATS = Object.fromEntries(readdirSync('data/categories').filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'))]));
const HSMAP = JSON.parse(readFileSync('data/hs_map.json', 'utf8'));
const TRADE = existsSync('data/trade_us.json') ? JSON.parse(readFileSync('data/trade_us.json', 'utf8')) : null;
const passports = [];
for (const c of Object.values(CATS)) for (const row of prepRows(c)) {
  const pc = PASS.categories[c.key];
  const pp0 = passportOf(prepSheet(c, row), pc ? pc.brands[row.brand] : null, pc);
  pp0.trade = tradeOf(c.key, HSMAP, TRADE);
  passports.push(pp0);
}
const CHECK = JSON.parse(readFileSync('data/brand_check.json', 'utf8'));
const listedAny = new Set(passports.filter((p) => p.listed).map((p) => p.s.brand));
for (const p of passports) {
  p.found = stateOf(CHECK, p.s.brand, listedAny.has(p.s.brand));
  const h = !p.listed && p.found === 'yes' ? CHECK.brands[p.s.brand]?.hits?.find((x) => x.key !== p.s.key) : null;
  p.other = h ? { key: h.key, name_ko: CATS[h.key]?.name_ko || EXTRA_KEYS[h.key], rank: h.rank, name: h.name } : null;
}
const TROWS = tradeRows(passports, CATS, HSMAP, TRADE);
const TRADE_BY_KEY = tradeForCall(TROWS);
const UNIQ = { ...uniqueBrands(passports), passports: passports.length, lists: CHECK.lists, names: CHECK.names };
const WORD = existsSync('data/korean_word.json') ? JSON.parse(readFileSync('data/korean_word.json', 'utf8')) : null;
const NAMES = existsSync('data/korean_names.json') ? JSON.parse(readFileSync('data/korean_names.json', 'utf8')) : null;
const ORIGIN = existsSync('data/origin.json') ? JSON.parse(readFileSync('data/origin.json', 'utf8')) : null;
const nextWeek = (() => { const d = new Date(`${index.kr_week}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 8); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${"일월화수목금토"[d.getUTCDay()]})`; })();
const nextDay = (() => { const d = new Date(`${index.kr_week}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 8); return d.toISOString().slice(0, 10); })();
const wordOf = (f) => (WORD?.by?.[f.key]?.week === f.na_week ? wordFact(WORD, f.key, f.brand) : null);
const FACTS = passports.map((p) => ({ ...callFacts(CATS[p.s.key], p), found: p.found, other: p.other, uniq: UNIQ, trade: TRADE_BY_KEY.get(p.s.key) || null })).map((f) => ({ ...f, word: wordOf(f) }));
const factBy = new Map(FACTS.map((f) => [`${f.key}|${f.brand}`, f]));
const BRANDS = FACTS.map((f) => ({ key: f.key, brand: f.brand, name_ko: f.name_ko }));
writeFileSync('data/call.json', JSON.stringify(FACTS));
const ANSWERS = existsSync('data/answers.json') ? JSON.parse(readFileSync('data/answers.json', 'utf8')).items : {};
const passBy = new Map(passports.map((p) => [`${p.s.key}|${p.s.brand}`, p]));
const sampleP = passports.find((p) => p.s.key === 'products-beauty-skincare' && p.s.brand === 'Round Lab' && p.stamps > 0 && p.stamps < 6) || [...passports].filter((p) => p.stamps > 0 && p.stamps < 6).sort((a, b) => b.weight - a.weight || a.s.kr_rank - b.s.kr_rank)[0] || passports[0];
const PRE_WEEKS = /(<span class="weeks" id="weeks" aria-live="polite">)[\s\S]*?(<\/span>)/;

const home = homeView(index, { query: '', group: 'all', watch: [], fresh: [] })
  .replace(/href="#c\/([a-z0-9-]+)"/g, 'href="c/$1.html"');
let out = fill(shell, PRE_APP, `$1${home}$2`);
const bigRow = TROWS.find((r) => r.n > 0);
const bigKey = [...bigRow.keys].sort((a, b) => passports.filter((x) => x.s.key === b).length - passports.filter((x) => x.s.key === a).length)[0];
const MAPPED = Object.values(HSMAP.categories).filter((m) => m.hs.length).length;
const homeF = factBy.get(`${sampleP.s.key}|${sampleP.s.brand}`);
const FIND = findingHtml(TROWS, { weeks, enUrl: genrankCategory('en', bigKey), uniq: UNIQ });
const plist = prepList(index);
out = fill(out, PRE_PP, `$1${passportBand(passports, sampleP, { tradeHtml: tradeSection(TROWS, { mapped: MAPPED, total: Object.keys(CATS).length }), findHtml: FIND })}$2`);
out = meta(out, { title: '근거 자료실: 한국·미국 AI 추천 차이와 대미 수출액', desc: `바이어 모의 전화에 나오는 숫자의 근거입니다. 한국 브랜드 ${UNIQ.total}곳의 미국 AI 언급, 36개 품목의 한국·미국 순위, UN Comtrade 대미 수출액. 출처 GenRank.com`, path: 'room.html', image: passPath(sampleP.s.key, sampleP.s.brand) });
out = fill(out, PRE_WEEKS, `$1${weeks}$2`);
writeFileSync('room.html', out);

const orionF = FACTS.find((f) => ANSWERS[`${f.key}|${f.brand}`]?.mode === 'unnamed' && f.key === 'products-food-instant') || FACTS.find((f) => ANSWERS[`${f.key}|${f.brand}`]?.mode === 'unnamed');
let first = readFileSync('scripts/home.template.html', 'utf8');
first = first.replace('<!--home-->', () => homePage({
  f: homeF, answer: ANSWERS[`${homeF.key}|${homeF.brand}`] || null,
  orion: orionF ? { f: orionF, a: ANSWERS[`${orionF.key}|${orionF.brand}`] } : null,
  brands: BRANDS, pages: index.categories.map((c) => CATS[c.key]).filter(Boolean), uniq: UNIQ, word: homeF.word ? WORD : null, names: NAMES, next: nextWeek, nextDay, moves: weeklyMoves(index, FACTS), total: FACTS.length, three: ['Round Lab|products-beauty-skincare', 'Hetbahn|products-food-instant', 'Cuckoo|products-home-appliances-small'].map((x) => factBy.get(x.split('|').reverse().join('|'))).filter(Boolean), wrong: JSON.parse(readFileSync('data/wrong_answers.json', 'utf8')), origin: ORIGIN, answers: ANSWERS, findHtml: FIND.replace('href="#trade-h"', 'href="room.html#trade-h"'), weeks,
}));
first = meta(first, { title: '내일 만날 바이어가 오늘 밤 전화합니다 · 침묵을 재는 수출 상담 전화 연습', desc: `북미 바이어 미팅 전날 밤, 전화를 받고 영어 질문에 답하세요. 입을 떼기까지 몇 초 조용했는지 재고, 끊으면 영문 후속 메일이 나옵니다. 한국 소비재 브랜드 ${UNIQ.total}곳, 질문과 숫자의 출처 GenRank.com`, path: '', image: 'og.png' });
writeFileSync('index.html', first);
const PAGES = ['', 'room.html', 'screens.html', 'prep/index.html', ...Object.keys(CATS).map((k) => `c/${k}.html`), ...passports.map((p) => `prep/${prepFile(p.s.key, p.s.brand)}`)];
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);

const SHOTS = [
  ['phone-1-first.png', '첫 화면', '뉴욕 아침의 바이어와 서울 밤의 나. 브랜드를 고르면 그 브랜드의 측정값이 바로 아래에서 바뀝니다.'],
  ['phone-2-ear.png', '바이어 귀로 듣기', '마이크 없이도 4.0초가 얼마나 긴지 먼저 들어 봅니다.'],
  ['phone-2-call.png', '통화 중', '바이어 말이 끝난 순간부터 초가 오르고, 0.7초를 넘기면 첫마디가 뜹니다.'],
  ['phone-3-mail.png', '끊은 뒤 남는 종이', '질문마다 조용했던 초, 짚은 말과 빠뜨린 말, 후속 메일.'],
  ['phone-4-mine.png', '내 침묵 띠', '가장 길었던 질문만 다시 받아 줄어든 초를 봅니다.'],
  ['phone-7-wrong.png', '틀린 AI 답', '미국 AI의 답변 원문, 공식 쪽에서 확인한 사실, 전화에서 고쳐 말할 한 줄.'],
  ['phone-8-names.png', '품목 비교', '같은 한국 화장품이라도 AI 답에 나오는 정도가 품목마다 다릅니다.'],
  ['phone-9-share.png', '침묵 보내기', '끊은 뒤 단추를 누르면 브랜드, 질문, 초만 담은 링크가 복사됩니다.'],
  ['phone-5-word.png', '답변 원문 집계', 'AI 답 한 편을 네모 한 칸으로 그립니다.'],
  ['phone-6-plan.png', '다시 여는 때', '미팅 전날 밤 9시 알림을 달력에 넣습니다.'],
].filter(([f]) => existsSync(`docs/${f}`));
let screens = readFileSync('scripts/home.template.html', 'utf8').replace(/\s*<script>if[\s\S]*?<\/script>/, '').replace(/\s*<script type="module"[\s\S]*?<\/script>/, '');
screens = screens.replace('<!--home-->', () => `<section class="h-shots"><p><a href="index.html">전화 받으러 가기</a></p><h1>휴대폰 화면 모음</h1><p>실제 배포 화면을 폭 390px로 찍은 그림입니다. 순위와 AI 답은 GenRank.com 측정값이고, 초는 이 서비스가 잰 값입니다.</p>
    <ol>${SHOTS.map(([f, h, d]) => { const [w, hh] = pngSize(`docs/${f}`); return `<li><img src="docs/${f}" width="${w}" height="${hh}" alt="${h}: ${d}" loading="lazy"><h2>${h}</h2><p>${d}</p></li>`; }).join('')}</ol></section>`);
screens = meta(screens, { title: '휴대폰 화면 모음 · 내일 만날 바이어가 오늘 밤 전화합니다', desc: '첫 화면, 바이어 귀로 듣기, 통화, 침묵 띠, 후속 메일까지 390px 휴대폰 화면 모음. 출처 GenRank.com', path: 'screens.html', image: 'og.png' });
writeFileSync('screens.html', screens);

if (existsSync('c')) rmSync('c', { recursive: true });
mkdirSync('c');
let n = 0;
for (const f of readdirSync('data/categories')) {
  if (!f.endsWith('.json')) continue;
  const key = f.slice(0, -5);
  const c = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));
  const body = detailView(c, { watching: false })
    .replace(/<button type="button" class="btn" data-copy>[\s\S]*?<\/button>\s*<button type="button" class="btn ghost" data-watch[^>]*>[\s\S]*?<\/button>/,
      `<a class="btn" href="../room.html#c/${key}">요약 복사·지켜보기는 여기서</a>`)
    .replace(/href="#c\/([a-z0-9-]+)"/g, 'href="$1.html"')
    .replace(/href="#"/g, 'href="../index.html"')
    .replace(/href="prep\//g, 'href="../prep/');
  let page = shell.replace(PRE_PP, '$1$2')
    .replace(/href="(css\/|style\.css)/g, 'href="../$1')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${c.name_ko} — 바이어 전화 근거 자료</title>`)
    .replace(/<a class="brand" href="index\.html">/, '<a class="brand" href="../index.html">')
    .replace(/\s*<script type="module" src="js\/app\.js"><\/script>\s*<script type="module" src="js\/callui\.js"><\/script>/, '');
  page = meta(page, { title: `${c.name_ko} — 북미 AI 추천 속 한국 브랜드 · 바이어 전화 근거 자료`, desc: `${c.name_ko}(${c.name_en}): 북미 AI 추천 15위와 한국 AI 추천 10위, 한국 브랜드 판정, AI별 언급, 북미 AI 인용 사이트. 출처 GenRank.com`, path: `c/${key}.html`, image: existsSync(`og/${key}.png`) ? `og/${key}.png` : 'og.png' });
  const tl = tradeOf(key, HSMAP, TRADE);
  const tradeP = `<p class="trade-line">${tl ? `대미 수출(UN Comtrade): ${tradeLine(tl)} — 브랜드 수출액이 아니라 품목 전체입니다. <a href="${tl.url}" target="_blank" rel="noopener">원자료</a>` : `대미 수출: 이 품목은 HS 코드가 하나로 대응하지 않아 엮지 않았습니다(${HSMAP.categories[key]?.why || "대응표 없음"}).`}</p>`;
  page = fill(page, PRE_APP, `$1${tradeP}${body}$2`);
  page = fill(page, PRE_WEEKS, `$1${weeks}$2`);
  writeFileSync(`c/${key}.html`, page.replace(NO_PICTO, ''));
  n++;
}
const subShell = (title, desc, path, image) => meta(shell.replace(PRE_PP, '$1$2')
  .replace(/href="(css\/|style\.css)/g, 'href="../$1')
  .replace(/<a class="brand" href="index\.html">/, '<a class="brand" href="../index.html">')
  .replace(/\s*<script type="module" src="js\/app\.js"><\/script>\s*<script type="module" src="js\/callui\.js"><\/script>/, '\n  <script type="module" src="../js/callui.js"></script>'), { title, desc, path, image });
if (existsSync('prep')) rmSync('prep', { recursive: true });
mkdirSync('prep');
let m = 0;
for (const f of readdirSync('data/categories')) {
  if (!f.endsWith('.json')) continue;
  const c = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));
  for (const row of prepRows(c)) {
    const sheet = prepSheet(c, row);
    const file = prepFile(c.key, row.brand);
    const pp = passBy.get(`${c.key}|${row.brand}`);
    let page = subShell(`${row.brand}의 미국 AI 여권 — ${verdictLine(pp)} · ${c.name_ko} · 바이어 전화 근거 자료`,
      `${row.brand}(${row.kr_name}): 한국 AI ${row.kr_rank}위, 북미 AI 추천 15위 밖. 북미 AI가 가장 많이 인용한 매체 ${sheet.media.map((s) => s.domain).slice(0, 3).join(', ')}, 북미 1위와의 언급 차이, 빠진 AI를 담은 여권 한 장과 바이어 미팅 전 준비표. 출처 GenRank.com`,
      `prep/${file}`, passPath(c.key, row.brand));
    const sheetHtml = prepView(sheet, { refresh, stamps: pp.stamps }).replace(/<nav class="crumb noprint">[\s\S]*?<\/nav>/, '').replace(/<h1>([\s\S]*?)<\/h1>/, '<h2 class="as-h1">$1</h2>');
    page = fill(page, PRE_APP, `$1${passportPage(pp, sheetHtml, { callHtml: callCard(factBy.get(`${c.key}|${row.brand}`), { base: '../' }) })}$2`);
    page = fill(page, PRE_WEEKS, `$1${weeks}$2`);
    writeFileSync(`prep/${file}`, page);
    m++;
  }
}
let hub = subShell(`한국 AI는 알고 북미 AI는 모르는 한국 브랜드 여권 ${plist.length}장 — 수출 준비 체크리스트`,
  `한국 AI 추천 10위 안, 북미 AI 추천 15위 밖인 한국 브랜드 여권 ${plist.length}장의 바이어 미팅 전 체크리스트 목록. 출처 GenRank.com`, 'prep/index.html');
hub = fill(hub, PRE_APP, `$1${passportHub(passports)}${prepHubView(plist, { refresh }).replace(/<nav class="crumb">[\s\S]*?<\/nav>/, '').replace(/<h1>/, '<h2 class="as-h1">').replace(/<\/h1>/, '</h2>')}$2`);
hub = fill(hub, PRE_WEEKS, `$1${weeks}$2`);
writeFileSync('prep/index.html', hub);
writeFileSync('data/passport_summary.json', JSON.stringify(passports.map((p) => ({ key: p.s.key, brand: p.s.brand, kr_rank: p.s.kr_rank, stamps: p.stamps, weight: p.weight, listed: p.listed, na_rank: p.na_rank, png: passPath(p.s.key, p.s.brand) })), null, 1) + '\n');
if (m !== plist.length) throw new Error(`체크리스트 수 불일치: ${m} vs ${plist.length}`);
console.log(`준비표 ${m}쪽과 목록 쪽을 그렸습니다`);
console.log(`첫 화면과 카테고리 ${n}쪽을 HTML로 미리 그렸습니다 (${weeks})`);
