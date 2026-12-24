import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { GenRankClient } from './lib/genrank.mjs';
import { checkAll, stateOf, EXTRA_KEYS } from '../js/brandcheck.js';
import { brandKey } from '../js/trade.js';
import { genrankCategory } from '../js/labels.js';

const OUT = 'data/brand_check.json';
const RAW = '.cache/na_full';
const RAW2 = '.cache/na_extra';
const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
const cats = readdirSync('data/categories').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(`data/categories/${f}`, 'utf8')));
const names = { ...Object.fromEntries(cats.map((c) => [c.key, c.name_ko])), ...EXTRA_KEYS };
const week = index.na_week;
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;

const cached = (key) => [RAW, RAW2].map((d) => `${d}/${key}.json`).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8'))).find((x) => x.week_start === week);
const keys = Object.keys(names);
let check = old;
if (old?.week !== week || keys.every(cached)) {
  const lists = [];
  let client = null;
  let i = 0;
  for (const key of keys) {
    i++;
    let c = cached(key);
    if (!c) {
      client ||= new GenRankClient({ key: process.env.GENRANK_API_KEY, budget: Number(process.env.BUDGET || 220) });
      const all = [];
      let total = Infinity;
      for (let offset = 0; offset < total; offset += 100) {
        const r = await client.get(`/categories/${key}/rankings`, { language: 'en', limit: 100, offset });
        total = r.total;
        all.push(...r.rankings);
        if (!r.rankings.length) break;
      }
      c = { key, week_start: week, total: all.length, rankings: all };
      mkdirSync(RAW, { recursive: true });
      writeFileSync(`${RAW}/${key}.json`, JSON.stringify(c));
      console.log(`tick ${i}/${keys.length} ${key} ${all.length}개 · 호출 ${client.used}`);
    }
    lists.push(c);
  }
  const res = checkAll(lists);
  check = {
    source: 'GenRank.com API v2 /categories/{key}/rankings (en)', week, lists: lists.length, names: lists.reduce((a, c) => a + c.rankings.length, 0),
    sizes: Object.fromEntries(lists.map((c) => [c.key, c.rankings.length])),
    brands: Object.fromEntries(Object.entries(res).map(([b, r]) => [b, { state: r.state, ...(r.why ? { why: r.why } : {}), found: r.hits.length, hits: r.hits.slice(0, 5) }])),
  };
  writeFileSync(OUT, `${JSON.stringify(check, null, 1)}\n`);
}

const sum = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
const mine = new Map();
for (const p of sum) {
  const k = brandKey(p.brand);
  const e = mine.get(k) || { brand: p.brand, here: false, from: [] };
  e.here ||= p.listed;
  e.from.push(p.key);
  mine.set(k, e);
}
const rows = [...mine.values()].map((e) => ({ ...e, state: stateOf(check, e.brand, e.here), r: check.brands[e.brand] }));
const of = (s) => rows.filter((r) => r.state === s).sort((a, b) => a.brand.localeCompare(b.brand));
const cell = (h) => `[${names[h.key] || h.key}](${genrankCategory('en', h.key)}) ${h.rank}위 ${h.name.replace(/\|/g, '/')}`;
const [yes, no, un] = [of('yes'), of('no'), of('unsure')];
writeFileSync('docs/BRAND_CHECK.md', `# 한국 브랜드 ${rows.length}곳, 미국 AI 목록에 이름이 있나

**있음 ${yes.length}곳 · 없음 ${no.length}곳 · 판정 불가 ${un.length}곳** (북미 ${check.week} 판, 출처 GenRank.com)

- **${rows.length}곳은 누구인가**: 이 서비스가 이름을 아는 한국 브랜드 가운데, 한국 AI 추천 10위 안이면서 같은 품목의 북미 추천 15위 밖인 곳입니다. 그 품목의 북미 15위 안에 이미 든 브랜드는 세지 않아, 한국 브랜드 전체의 비율이 아닙니다.
- **무엇과 대조했나**: 북미 품목 ${check.lists}개의 순위표를 끝까지 받아 이름 ${check.names.toLocaleString('en-US')}개와 대조했습니다. 서비스가 다루는 36개 품목에 아이 메이크업과 욕실 설비를 더했습니다.
- **어떻게 찾았나**: 영문 이름, 한글 이름, 다른 표기와 대표 제품 이름(농심이면 Shin Ramyun)을 낱말 단위로 찾았습니다. 품목이 달라도 한 번이라도 있으면 「있음」입니다. 2026-12-24에는 GenRank 이름 검색(\`entities/search\`)에 영문·한글로 한 번 더 물었고, 저장된 미국 AI 답변 원문 1,162편도 뒤졌습니다.
- **「없음」의 뜻**: 이 목록들에서 이름을 찾지 못했다는 뜻입니다. 미국에서 팔리지 않는다거나 AI가 전혀 모른다는 뜻이 아닙니다.
- **이름만 같은 다른 회사는 뺐습니다**: Orion Sleep System(침구), CJ Olive Young USA(화장품 매장).
- 세는 코드 \`js/brandcheck.js\`, 만드는 코드 \`scripts/build-brand-check.mjs\`, 결과 \`data/brand_check.json\`.

## 고친 내역 (2026-12-24)

앞 판은 「없음」을 8곳 많게 적었습니다. 브랜드마다 **한국 순위에 오른 그 품목**의 미국 목록만 보고, 화면에는 「어디에도 없다」고 넓게 썼기 때문입니다. 농심은 새우깡(스낵)으로만 대조해 라면 목록에 있는 신라면을 놓쳤습니다. 모든 품목과 대조하니 클리오·코웨이·에뛰드·경동나비엔·농심·불닭·토니모리 7곳은 있었고, CJ 1곳은 판정할 수 없었습니다. 이전 판의 숫자는 이 표로 바꿉니다.

## 있음 ${yes.length}곳

| 브랜드 | 찾은 자리(순위 높은 것부터 3개까지) |
|---|---|
${yes.map((r) => `| ${r.brand} | ${(r.r?.hits || []).slice(0, 3).map(cell).join('<br>')}${r.r?.found > 3 ? `<br>외 ${r.r.found - 3}개` : ''} |`).join('\n')}

## 판정 불가 ${un.length}곳

| 브랜드 | 까닭 |
|---|---|
${un.map((r) => `| ${r.brand} | ${r.r?.why || '이번 판에서 아직 대조하지 못했습니다'}: ${(r.r?.hits || []).slice(0, 3).map(cell).join(', ')} |`).join('\n')}

## 없음 ${no.length}곳

| 브랜드 | 한국 AI 10위 안에 든 품목 |
|---|---|
${no.map((r) => `| ${r.brand} | ${r.from.map((k) => names[k] || k).join(', ')} |`).join('\n')}
`);
console.log(`브랜드 ${rows.length}곳: 있음 ${yes.length} · 없음 ${no.length} · 판정 불가 ${un.length} (${check.week}, 목록 ${check.lists}개, 이름 ${check.names}개)`);
