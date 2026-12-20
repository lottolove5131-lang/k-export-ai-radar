import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GenRankClient } from './lib/genrank.mjs';
import { detectKorean, koreanBrands, inheritBrand } from './lib/origin.mjs';
import { signalOf, surfaceShare, typeShares } from './lib/signal.mjs';
import { buildIndex } from './lib/index-builder.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const CAT_DIR = path.join(DATA, 'categories');
const CACHE_FILE = path.join(DATA, 'cache', 'entities_en.json');
const OVERRIDES_FILE = path.join(ROOT, 'config', 'origin_overrides.json');

const NA_TOP = 15;
const KR_TOP = 10;
const FORCE = process.argv.includes('--force');
const FORCE_NA = FORCE || process.argv.includes('--force-na');

const readJson = async (file, fallback) =>
  existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : fallback;

const writeJson = async (file, value) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 1) + '\n');
};

function kstWeekday(date = new Date()) {
  return new Date(date.getTime() + 9 * 3600 * 1000).getUTCDay();
}

async function latestCompleted(client, language) {
  const res = await client.get('/runs', { language, scope: 'national', weeks: 8 });
  const done = res.runs.filter((r) => r.status === 'completed').map((r) => r.week_start).sort();
  return done.at(-1) || null;
}

async function originOf(client, cache, overrides, slug) {
  if (!cache[slug]) {
    const detail = await client.get(`/entities/${encodeURIComponent(slug)}`, { language: 'en' });
    cache[slug] = { name: detail.entity.name, type: detail.entity.type || null, description: detail.entity.description || '' };
  }
  const entry = cache[slug];
  delete entry.inherited;
  Object.assign(entry, detectKorean(entry.description, overrides, slug));
  if (!entry.korean && !Object.prototype.hasOwnProperty.call(overrides, slug)) {
    const inherited = inheritBrand(entry.name, koreanBrands(cache));
    if (inherited) Object.assign(entry, inherited);
  }
  return entry;
}

async function fetchNorthAmerica(client, key, cache, overrides) {
  const ranking = await client.get(`/categories/${key}/rankings`, { language: 'en', limit: NA_TOP });
  const top = [];
  for (const r of ranking.rankings) {
    const o = await originOf(client, cache, overrides, r.slug);
    top.push({
      rank: r.rank,
      previous_rank: r.previous_rank,
      name: r.name,
      slug: r.slug,
      korean: o.korean,
      evidence: o.korean ? o.evidence : null,
      description: o.description ? o.description.slice(0, 220) : null,
    });
  }
  const korean = top.filter((t) => t.korean);
  const pins = korean.map((t) => t.slug);
  const chunks = [];
  for (let i = 0; i < Math.max(1, pins.length); i += 5) chunks.push(pins.slice(i, i + 5));
  const matrices = [];
  for (const chunk of chunks) {
    matrices.push(await client.get(`/categories/${key}/matrix`, { language: 'en', limit: 1, pin: chunk }));
  }
  const matrix = matrices[0];
  const allRows = matrices.flatMap((m) => m.rows);
  const koreanRows = pins.map((slug) => allRows.find((r) => r.slug === slug)).filter(Boolean);
  const leaderRow = matrix.rows.find((r) => r.rank === 1) || null;
  const citations = await client.get(`/categories/${key}/citations`, { language: 'en', limit: 8, urls: 1 });
  const focus = korean[0] || top[0];
  let focusGraph = null;
  if (focus) {
    const g = await client.get(`/entities/${encodeURIComponent(focus.slug)}/graph`, { language: 'en', limit: 6 });
    focusGraph = {
      slug: focus.slug,
      name: focus.name,
      korean: focus.korean,
      window: g.window,
      sources: g.sources.slice(0, 6),
      co_mentions: g.co_mentions.slice(0, 6).map((c) => ({ name: c.name, slug: c.slug, answers: c.answers })),
    };
  }
  return {
    category: ranking.category,
    edition: {
      week_start: ranking.week_start,
      previous_week: ranking.previous_week,
      methodology_version: ranking.methodology_version,
      total: ranking.total,
    },
    top,
    signal: signalOf(korean.map((k) => k.rank)),
    surfaces: matrix.surfaces,
    window: matrix.window,
    korean_by_surface: surfaceShare(koreanRows, matrix.surfaces),
    korean_rows: koreanRows.map((r) => ({ name: r.name, slug: r.slug, rank: r.rank, cells: r.cells, total: r.total })),
    leader_row: leaderRow && { name: leaderRow.name, slug: leaderRow.slug, cells: leaderRow.cells, total: leaderRow.total },
    citations: {
      week_start: citations.week_start,
      answers: citations.answers,
      types: typeShares(citations.types),
      domains: citations.domains.map((d) => ({
        domain: d.domain,
        type: d.type,
        responses: d.responses,
        models: d.models,
        top_url: d.urls[0] ? { url: d.urls[0].url, title: d.urls[0].title } : null,
      })),
    },
    focus: focusGraph,
  };
}

async function fetchKorea(client, key) {
  const ranking = await client.get(`/categories/${key}/rankings`, { language: 'ko', limit: KR_TOP });
  const citations = await client.get(`/categories/${key}/citations`, { language: 'ko', limit: 6, urls: 0 });
  return {
    edition: {
      week_start: ranking.week_start,
      previous_week: ranking.previous_week,
      methodology_version: ranking.methodology_version,
      total: ranking.total,
    },
    top: ranking.rankings.map((r) => ({ rank: r.rank, previous_rank: r.previous_rank, name: r.name, slug: r.slug })),
    citations: {
      week_start: citations.week_start,
      types: typeShares(citations.types),
      domains: citations.domains.map((d) => ({ domain: d.domain, type: d.type, responses: d.responses })),
    },
  };
}

async function main() {
  if (kstWeekday() === 0 && !FORCE) {
    console.log('일요일(KST)은 GenRank 주간 측정일이라 갱신하지 않습니다.');
    return;
  }
  const client = new GenRankClient({ key: process.env.GENRANK_API_KEY, budget: Number(process.env.BUDGET || 900) });
  const config = await readJson(path.join(ROOT, 'config', 'categories.json'));
  const overrides = await readJson(OVERRIDES_FILE, {});
  const cache = await readJson(CACHE_FILE, {});

  const naWeek = await latestCompleted(client, 'en');
  const krWeek = await latestCompleted(client, 'ko');
  console.log(`최신 완료 측정: 북미 ${naWeek} · 한국 ${krWeek}`);

  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const keys = config.groups
    .flatMap((g) => g.keys.map((k) => ({ key: k, group: g.id })))
    .filter((k) => !only || only.includes(k.key));
  let saving = Promise.resolve();
  const saveCache = () => (saving = saving.then(() => writeJson(CACHE_FILE, cache)));
  let done = 0;
  let stoppedEarly = false;
  const queue = [...keys];
  const worker = async () => {
    while (queue.length && !stoppedEarly) {
      const { key, group } = queue.shift();
      const file = path.join(CAT_DIR, `${key}.json`);
      const prev = await readJson(file, null);
      const needNa = FORCE_NA || !prev || prev.na?.edition?.week_start !== naWeek;
      const needKr = FORCE || !prev || prev.kr?.edition?.week_start !== krWeek;
      if (!needNa && !needKr) {
        done++;
        console.log(`tick ${done}/${keys.length} ${key}: 최신이라 건너뜀`);
        continue;
      }
      try {
        const na = needNa ? await fetchNorthAmerica(client, key, cache, overrides) : prev.na;
        const kr = needKr ? await fetchKorea(client, key) : prev.kr;
        const { category, ...naRest } = na;
        await writeJson(file, {
          key,
          group,
          name_ko: category?.name_ko || prev?.name_ko,
          name_en: category?.name_en || prev?.name_en,
          na: naRest,
          kr,
          fetched_at: new Date().toISOString(),
        });
        await saveCache();
        done++;
        console.log(`tick ${done}/${keys.length} ${key}: 북미 ${na.signal} 한국브랜드 ${na.top.filter((t) => t.korean).length}개 · 누적 호출 ${client.used}`);
      } catch (e) {
        if (e.code === 'BUDGET' || e.code === 'QUOTA_EXCEEDED') {
          console.log(`호출 한도에 닿아 멈춥니다(${key}). 다음 실행이 이어서 합니다.`);
          stoppedEarly = true;
          return;
        }
        done++;
        console.log(`  ${key} 실패: ${e.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.CONCURRENCY || 4) }, worker));
  await saveCache();
  await buildIndex(ROOT, config, { naWeek, krWeek, calls: client.used, complete: !stoppedEarly });
  console.log(`끝: 이번 실행 API 호출 ${client.used}건`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
