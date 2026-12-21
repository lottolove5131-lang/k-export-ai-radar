import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GenRankClient } from './lib/genrank.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAT_DIR = path.join(ROOT, 'data', 'categories');
const client = new GenRankClient({ key: process.env.GENRANK_API_KEY, budget: Number(process.env.BUDGET || 200) });

const RECORD = path.join(ROOT, 'docs', 'verify.json');
await mkdir(path.join(ROOT, 'docs'), { recursive: true });
const record = JSON.parse(await readFile(RECORD, 'utf8').catch(() => '{"rows":{}}'));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const files = (await readdir(CAT_DIR)).filter((f) => f.endsWith('.json')).sort();
let n = 0;
let stopped = '';
for (const f of files) {
  const c = JSON.parse(await readFile(path.join(CAT_DIR, f), 'utf8'));
  n++;
  const old = record.rows[c.key];
  if (old && old.na_week === c.na.edition.week_start && old.kr_week === c.kr.edition.week_start && old.naOk && old.krOk && old.citOk && old.weekOk) {
    console.log(`tick ${n}/${files.length} ${c.key}: 이미 대조함(${old.checked_at})`);
    continue;
  }
  try {
  const naApi = await client.get(`/categories/${c.key}/rankings`, { language: 'en', limit: c.na.top.length });
  const krApi = await client.get(`/categories/${c.key}/rankings`, { language: 'ko', limit: c.kr.top.length });
  const citApi = await client.get(`/categories/${c.key}/citations`, { language: 'en', limit: c.na.citations.domains.length, urls: 0 });
  const naOk = same(c.na.top.map((t) => `${t.rank}:${t.slug}`), naApi.rankings.map((t) => `${t.rank}:${t.slug}`));
  const krOk = same(c.kr.top.map((t) => `${t.rank}:${t.slug}`), krApi.rankings.map((t) => `${t.rank}:${t.slug}`));
  const citOk = same(c.na.citations.domains.map((d) => `${d.domain}:${d.responses}`), citApi.domains.map((d) => `${d.domain}:${d.responses}`));
  const weekOk = c.na.edition.week_start === (naApi.week_start || naApi.edition?.week_start) && c.kr.edition.week_start === (krApi.week_start || krApi.edition?.week_start);
  record.rows[c.key] = { key: c.key, name: c.name_ko, naOk, krOk, citOk, weekOk, na_week: c.na.edition.week_start, kr_week: c.kr.edition.week_start, api_na_week: naApi.week_start || naApi.edition?.week_start, api_kr_week: krApi.week_start || krApi.edition?.week_start, checked_at: new Date().toISOString() };
  await writeFile(RECORD, `${JSON.stringify(record, null, 1)}\n`);
  console.log(`tick ${n}/${files.length} ${c.key}: 북미 ${naOk ? '일치' : '다름'} · 한국 ${krOk ? '일치' : '다름'} · 출처 ${citOk ? '일치' : '다름'} · 측정 주 ${weekOk ? '일치' : '다름'}`);
  } catch (e) {
    if (e.status === 429 || e.code === 'BUDGET') { stopped = e.message.split('(')[0]; console.log(`멈춤: ${stopped}`); break; }
    throw e;
  }
}
const rows = files.map((f) => record.rows[f.slice(0, -5)]).filter(Boolean);
const ok = (b) => (b ? '일치' : '**다름**');
const count = (k) => rows.filter((r) => r[k]).length;
const md = `# 저장 데이터 ↔ GenRank API 대조 결과

화면의 숫자는 모두 \`data/categories/*.json\`에서 나옵니다. 이 문서는 \`scripts/verify.mjs\`가 같은 카테고리를 GenRank API v2에 다시 물어, 저장본과 응답이 같은지 비교한 기록입니다.

- 대조한 카테고리 ${rows.length}/${files.length} · 마지막 대조 ${rows.map((r) => r.checked_at).sort().at(-1) || '-'}${stopped ? `
- 이번 실행은 API 하루 한도에 걸려 멈췄습니다. 남은 카테고리는 한도가 풀린 뒤(00:00 KST) 같은 명령을 다시 돌리면 이어서 대조합니다.` : ''}
- 비교 항목: 북미 추천 순위(순위·브랜드 slug ${'`'}rankings language=en${'`'}), 한국 추천 순위(${'`'}language=ko${'`'}), 북미 AI 인용 사이트(도메인·답 수 ${'`'}citations${'`'}), 측정 주
- 결과: 북미 순위 ${count('naOk')}/${rows.length} · 한국 순위 ${count('krOk')}/${rows.length} · 인용 사이트 ${count('citOk')}/${rows.length} · 측정 주 ${count('weekOk')}/${rows.length}

| 카테고리 | 북미 순위 | 한국 순위 | 인용 사이트 | 측정 주(저장 / API) |
|---|---|---|---|---|
${rows.map((r) => `| ${r.name} | ${ok(r.naOk)} | ${ok(r.krOk)} | ${ok(r.citOk)} | 북미 ${r.na_week} / ${r.api_na_week} · 한국 ${r.kr_week} / ${r.api_kr_week} |`).join('\n')}

다시 돌리는 법: \`GENRANK_API_KEY=... node scripts/verify.mjs\` (키는 환경변수로만 받고 저장소에 두지 않습니다). 「다름」이 나오면 새 측정이 나온 것이므로 \`node scripts/fetch.mjs\`로 다시 받습니다.
`;
await writeFile(path.join(ROOT, 'docs', 'VERIFY.md'), md);
console.log(`끝: docs/VERIFY.md · 호출 ${client.used}건`);
