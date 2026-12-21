import { KR_BRANDS } from './kr_brands.js';
export function percentages(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - floors[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}

export function typeRows(types, show = 5) {
  const head = types.slice(0, show);
  const rest = types.slice(show);
  const rows = head.map((t) => ({ type: t.type, responses: t.responses }));
  if (rest.length) rows.push({ type: 'rest', responses: rest.reduce((a, t) => a + t.responses, 0), count: rest.length });
  const pct = percentages(rows.map((r) => r.responses));
  return rows.map((r, i) => ({ ...r, pct: pct[i] }));
}

export function topSurfaces(rows) {
  const measured = rows.filter((r) => r.trials > 0);
  const max = Math.max(0, ...measured.map((r) => r.mentions));
  if (max === 0) return { max: 0, leaders: [] };
  return { max, leaders: measured.filter((r) => r.mentions === max) };
}

export function leaderPhrase(names, max) {
  if (!names.length) return '';
  if (names.length === 1) return `${names[0]}(${max}회)`;
  if (names.length === 2) return `${names[0]}·${names[1]} 2곳이 같습니다(각 ${max}회)`;
  return `${names[0]}·${names[1]} 등 ${names.length}곳이 같습니다(각 ${max}회)`;
}

const norm = (s) => String(s ?? '').toLowerCase().replace(/[\s’'.\-·]/g, '');

export function matchesQuery(category, query) {
  const q = norm(query);
  if (!q) return true;
  const fields = [category.name_ko, category.name_en, ...(category.brands_na || []), ...(category.brands_kr || [])];
  return fields.some((f) => norm(f).includes(q));
}

export function matchedBrand(category, query) {
  const q = norm(query);
  if (!q || norm(category.name_ko).includes(q) || norm(category.name_en).includes(q)) return null;
  return [...(category.brands_na || []), ...(category.brands_kr || [])].find((b) => norm(b).includes(q)) || null;
}

const hasWord = (name, word) => {
  const w = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${w}($|[^a-z0-9])`, 'i').test(name);
};

export function krBrandOf(name) {
  return KR_BRANDS.find((b) => b.ko.some((k) => name.startsWith(k.trimEnd()) && (k.endsWith(' ') ? name.startsWith(k) || name === k.trim() : true))
    || b.en.some((e) => hasWord(name, e))) || null;
}

export function bridgeRows(krRows, naRows, limit = 10) {
  const seen = new Set();
  const rows = [];
  for (const k of krRows.slice(0, limit)) {
    const b = krBrandOf(k.name);
    if (!b || seen.has(b.en[0])) continue;
    seen.add(b.en[0]);
    const hit = naRows.find((n) => b.en.some((e) => hasWord(n.name, e)));
    rows.push({ kr_rank: k.rank, kr_name: k.name, brand: b.en[0], na_rank: hit ? hit.rank : null, na_name: hit ? hit.name : null });
  }
  return rows;
}

const asRows = (names = []) => names.map((name, i) => ({ rank: i + 1, name }));

export function homeGap(index) {
  return index.categories
    .map((c) => ({ c, row: bridgeRows(asRows(c.brands_kr), asRows(c.brands_na), 3)[0] }))
    .filter(({ row }) => row && row.kr_rank === 1 && row.na_rank == null)
    .sort((a, b) => a.row.kr_rank - b.row.kr_rank);
}
