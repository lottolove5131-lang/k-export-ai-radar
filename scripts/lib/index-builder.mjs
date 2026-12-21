import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const readJson = async (file) => (existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : null);

const latest = (rows, field) => rows.map((r) => r[field]).filter(Boolean).sort().at(-1) || null;

export async function buildIndex(root, config, run) {
  const DATA = path.join(root, 'data');
  const CAT_DIR = path.join(DATA, 'categories');
  const categories = [];
  for (const g of config.groups) {
    for (const key of g.keys) {
      const c = await readJson(path.join(CAT_DIR, `${key}.json`));
      if (!c) continue;
      const korean = c.na.top.filter((t) => t.korean);
      categories.push({
        key,
        group: g.id,
        name_ko: c.name_ko,
        name_en: c.name_en,
        signal: c.na.signal,
        korean_count: korean.length,
        best_korean: korean[0] ? { name: korean[0].name, rank: korean[0].rank } : null,
        na_leader: c.na.top[0]?.name || null,
        kr_leader: c.kr.top[0]?.name || null,
        brands_na: c.na.top.map((t) => t.name),
        brands_kr: c.kr.top.map((t) => t.name),
        brands_kr_prev: c.kr.top.map((t) => t.previous_rank ?? null),
        na_week: c.na.edition.week_start,
        kr_week: c.kr.edition.week_start,
      });
    }
  }
  const file = path.join(DATA, 'index.json');
  const before = await readJson(file);
  const next = {
    na_week: run.naWeek || latest(categories, 'na_week'),
    kr_week: run.krWeek || latest(categories, 'kr_week'),
    complete: run.complete,
    calls_last_run: run.calls,
    groups: config.groups.map((g) => ({ id: g.id, name: g.name })),
    categories,
  };
  const comparable = (o) => JSON.stringify({ ...o, generated_at: null, calls_last_run: null });
  if (before && comparable(before) === comparable({ generated_at: null, ...next })) return false;
  await writeFile(file, JSON.stringify({ generated_at: new Date().toISOString(), ...next }, null, 1) + '\n');
  return true;
}

