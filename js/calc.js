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

export const brandSlug = (en) => String(en).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const prepPath = (key, brand) => `prep/${key}--${brandSlug(brand)}.html`;

export function prepRows(c) {
  return bridgeRows(c.kr.top, c.na.top).filter((r) => r.na_rank == null);
}

export function prepSheet(c, row, siteCount = 5) {
  const na = c.na;
  const b = krBrandOf(row.kr_name);
  const names = b ? b.en : [row.brand];
  const inText = (text) => names.some((e) => hasWord(String(text || ''), e));
  const sites = (na.citations.domains || []).slice(0, siteCount).map((d) => ({
    domain: d.domain, type: d.type, responses: d.responses, models: d.models,
    title: d.top_url?.title || '', url: d.top_url?.url || '', title_has_brand: inText(d.top_url?.title),
  }));
  const focus = na.focus && na.focus.sources?.length ? {
    name: na.focus.name, korean: !!na.focus.korean, weeks: na.focus.window?.weeks || null,
    rank: na.top.find((t) => t.slug === na.focus.slug)?.rank ?? null,
    sources: na.focus.sources.slice(0, siteCount).map((s) => ({ domain: s.domain, answers: s.answers, surfaces: s.surfaces })),
    overlap: na.focus.sources.filter((s) => sites.some((x) => x.domain === s.domain)).map((s) => s.domain),
  } : null;
  const co = (na.focus?.co_mentions || []).find((m) => inText(m.name)) || null;
  const lr = na.leader_row && na.leader_row.slug === na.top[0]?.slug ? na.leader_row : null;
  const answersBy = new Map((na.citations.answers || []).map((a) => [a.model_id, a]));
  const krBy = new Map((na.korean_by_surface || []).map((k) => [k.model_id, k]));
  const hasKorean = na.top.some((t) => t.korean);
  const ai = na.surfaces.map((s, i) => {
    const cell = lr?.cells[i];
    const ans = answersBy.get(s.model_id);
    const kr = hasKorean ? krBy.get(s.model_id) : null;
    return {
      model_id: s.model_id, name: s.name, weight: s.weight,
      leader_mentions: cell?.mentions ?? null, leader_trials: cell?.trials ?? null,
      korean_mentions: kr ? kr.mentions : null, korean_trials: kr ? kr.trials : null,
      cited: ans ? ans.cited_answers : null, answers: ans ? ans.answers : null,
    };
  });
  const measured = ai.filter((a) => a.leader_trials);
  const leaderMax = Math.max(0, ...measured.map((a) => a.leader_mentions));
  const krDomains = (c.kr.citations.domains || []).map((d) => d.domain);
  const naDomains = (na.citations.domains || []).map((d) => d.domain);
  return {
    key: c.key, name_ko: c.name_ko, name_en: c.name_en,
    brand: row.brand, kr_rank: row.kr_rank, kr_name: row.kr_name,
    na_size: na.top.length, na_last: na.top[na.top.length - 1]?.name || null,
    top3: na.top.slice(0, 3).map((t) => ({ rank: t.rank, name: t.name, korean: t.korean })),
    leader: lr ? { name: lr.name, mentions: lr.total.mentions, trials: lr.total.trials } : null,
    korean_in_na: (na.korean_rows || []).map((r) => ({ name: r.name, rank: r.rank, mentions: r.total.mentions, trials: r.total.trials })),
    sites, focus, co_mention: co ? { name: co.name, answers: co.answers, with: na.focus.name } : null,
    ai,
    ai_leader_top: measured.filter((a) => a.leader_mentions === leaderMax && leaderMax > 0).map((a) => a.model_id),
    ai_korean_zero: hasKorean ? ai.filter((a) => a.korean_trials > 0 && a.korean_mentions === 0).map((a) => a.model_id) : [],
    kr_domains: krDomains, na_domains: naDomains,
    shared_domains: krDomains.filter((d) => naDomains.includes(d)),
    weeks: { na: na.edition.week_start, kr: c.kr.edition.week_start, cit: na.citations.week_start },
  };
}
