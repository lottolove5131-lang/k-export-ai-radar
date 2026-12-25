import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { KOREAN_NAMES, koreanIn } from '../js/names.js';
import { asksKorean } from '../js/word.js';
import { saysKorea } from '../js/origin.js';

const RAW = '.cache/answers';
if (!existsSync(RAW)) throw new Error('답변 원문이 없습니다. scripts/fetch-answers.mjs를 먼저 돌리세요.');
const cats = [];
const lines = [['category', 'question_slug', 'question', 'korean_in_question', 'ai_model', 'measured_at', 'korean_brands', 'genrank_url', 'says_korea']];
const slugs = new Set();
let week = null;
for (const f of readdirSync(RAW).filter((x) => x.endsWith('.json')).sort()) {
  const key = f.slice(0, -5);
  const c = JSON.parse(readFileSync(`${RAW}/${f}`, 'utf8'));
  week = c.week;
  const row = { key, name_ko: JSON.parse(readFileSync(`data/categories/${key}.json`, 'utf8')).name_ko, week: c.week, answers: 0, named: 0 };
  for (const q of c.questions) {
    slugs.add(`${key}/${q.slug}`);
    for (const r of q.responses) {
      if (!r.response_text) continue;
      const names = koreanIn(r.response_text);
      row.answers += 1;
      if (names.length) row.named += 1;
      lines.push([key, q.slug, q.text, asksKorean(q.text) ? 'yes' : 'no', r.model_id, String(r.measured_at).slice(0, 10), names.join('; '), `https://www.genrank.com/en-us/q/${q.slug}`, names.length ? (saysKorea(r.response_text) ? 'yes' : 'no') : '']);
    }
  }
  cats.push(row);
}
const cell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
writeFileSync('data/answers_index.csv', '\uFEFF' + lines.map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n');
const sum = (k) => cats.reduce((a, c) => a + c[k], 0);
writeFileSync('data/korean_names.json', JSON.stringify({ source: 'GenRank.com API v2 /questions/results', language: 'en', week, names: KOREAN_NAMES.length, questions: slugs.size, answers: sum('answers'), named: sum('named'), cats }, null, 1) + '\n');
console.log(`품목 ${cats.length}개 · 답 ${sum('answers')}편 · 한국 브랜드가 나온 답 ${sum('named')}편`);
