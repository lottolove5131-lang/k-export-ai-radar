import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { GenRankClient } from './lib/genrank.mjs';
import { prepList } from '../js/prep.js';
import { krBrandOf } from '../js/calc.js';

const OUT = 'data/passport.json';
const FORCE = process.argv.includes('--force');
const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
const list = prepList(index);
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text, word) => new RegExp(`(^|[^a-z0-9])${escRe(word.toLowerCase())}($|[^a-z0-9])`, 'i').test(text);

const cats = {};
for (const f of readdirSync('data/categories')) if (f.endsWith('.json')) cats[f.slice(0, -5)] = JSON.parse(readFileSync(`data/categories/${f}`, 'utf8'));

const keys = [...new Set(list.map((p) => p.key))];
const fresh = keys.filter((k) => FORCE || !old?.categories?.[k] || old.categories[k].week_start !== cats[k].na.edition.week_start
  || list.filter((p) => p.key === k).some((p) => !(p.brand in old.categories[k].brands)));
if (!fresh.length) {
  console.log('여권 데이터: 북미 측정 주가 같아 새로 받지 않음');
  process.exit(0);
}

const client = new GenRankClient({ key: process.env.GENRANK_API_KEY, budget: Number(process.env.BUDGET || 300) });
const out = old && !FORCE ? old : { categories: {} };
let i = 0;
for (const key of fresh) {
  i++;
  const all = [];
  let total = Infinity;
  for (let offset = 0; offset < total; offset += 100) {
    const r = await client.get(`/categories/${key}/rankings`, { language: 'en', limit: 100, offset });
    total = r.total;
    all.push(...r.rankings);
    if (!r.rankings.length) break;
  }
  const brands = {};
  const pins = [];
  for (const p of list.filter((x) => x.key === key)) {
    const b = krBrandOf(p.kr_name);
    const names = b ? b.en : [p.brand];
    const hits = all.filter((e) => names.some((n) => hasWord(e.name, n))).sort((a, b2) => a.rank - b2.rank);
    brands[p.brand] = hits.length ? { slug: hits[0].slug, name: hits[0].name, rank: hits[0].rank, entities: hits.length } : null;
    if (hits.length && !pins.includes(hits[0].slug)) pins.push(hits[0].slug);
  }
  for (let j = 0; j < pins.length; j += 5) {
    const m = await client.get(`/categories/${key}/matrix`, { language: 'en', limit: 1, pin: pins.slice(j, j + 5) });
    for (const row of m.rows) {
      for (const v of Object.values(brands)) {
        if (v && v.slug === row.slug) Object.assign(v, { cells: row.cells.map((c) => ({ model_id: c.model_id, trials: c.trials, mentions: c.mentions })), total: row.total });
      }
    }
  }
  out.categories[key] = { week_start: cats[key].na.edition.week_start, total: Number.isFinite(total) ? total : all.length, listed: all.length, brands };
  console.log(`tick ${i}/${fresh.length} ${key}: 측정 목록 ${all.length}개 · 찾은 브랜드 ${Object.values(brands).filter(Boolean).length}/${Object.keys(brands).length} · 호출 ${client.used}`);
}
out.fetched_at = new Date().toISOString();
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`저장 ${OUT} · API 호출 ${client.used}건`);
