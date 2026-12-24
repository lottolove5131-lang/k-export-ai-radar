import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { krBrandOf } from '../js/calc.js';

const FILE = 'data/passport.json';
const pass = JSON.parse(readFileSync(FILE, 'utf8'));
const facts = JSON.parse(readFileSync('data/call.json', 'utf8'));
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let changed = 0;
const matcher = (names) => new RegExp(`(?<![A-Za-z0-9])(?:${names.map(escRe).join('|')})(?![A-Za-z0-9])`, 'i');
const countBy = (key, rx) => {
  const got = {};
  for (const q of JSON.parse(readFileSync(`.cache/answers/${key}.json`, 'utf8')).questions) {
    for (const r of q.responses) if (rx.test(String(r.response_text || '').replace(/https?:\/\/\S+/g, ' '))) got[r.model_id] = (got[r.model_id] || 0) + 1;
  }
  return got;
};
for (const f of facts) {
  const e = pass.categories[f.key]?.brands[f.brand];
  const raw = `.cache/answers/${f.key}.json`;
  if (!e?.cells || !existsSync(raw)) continue;
  const names = krBrandOf(f.kr_name)?.en || [f.brand];
  const got = countBy(f.key, matcher(names));
  const before = e.cells.map((c) => c.mentions).join();
  for (const c of e.cells) {
    const table = c.table ?? c.mentions;
    const n = got[c.model_id] || 0;
    delete c.table;
    c.mentions = Math.max(table, n);
    if (n > table) c.table = table;
  }
  if (e.total) e.total.mentions = e.cells.reduce((a, c) => a + c.mentions, 0);
  if (before !== e.cells.map((c) => c.mentions).join()) {
    changed += 1;
    console.log(`${f.brand} ${f.key}: ${before} → ${e.cells.map((c) => c.mentions).join()}`);
  }
}
for (const key of new Set(facts.map((f) => f.key))) {
  const file = `data/categories/${key}.json`;
  if (!existsSync(file) || !existsSync(`.cache/answers/${key}.json`)) continue;
  const rivals = {};
  for (const r of (JSON.parse(readFileSync(file, 'utf8')).na.korean_rows || []).slice(0, 2)) {
    const got = countBy(key, matcher([r.name]));
    const cells = r.cells.map((c) => Math.max(c.mentions, got[c.model_id] || 0));
    const m = cells.reduce((a, x) => a + x, 0);
    if (m > r.total.mentions) rivals[r.name] = { ais: cells.filter((x) => x > 0).length, m };
  }
  if (Object.keys(rivals).length) pass.categories[key].rivals = rivals;
  else delete pass.categories[key].rivals;
}
writeFileSync(FILE, JSON.stringify(pass, null, 1) + '\n');
console.log(`원문으로 바로잡은 브랜드 ${changed}건`);
