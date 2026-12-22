import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { GenRankClient } from './lib/genrank.mjs';
import { krBrandOf } from '../js/calc.js';
import { pickAnswer, isVerbatim, otherBrandNames } from '../js/answer.js';
import { unnamedSlugs } from '../js/scope.js';
import { KR_BRANDS } from '../js/kr_brands.js';

const OUT = 'data/answers.json';
const RAW = '.cache/answers';
mkdirSync(RAW, { recursive: true });
const facts = JSON.parse(readFileSync('data/call.json', 'utf8'));
const keys = [...new Set(facts.map((f) => f.key))];
const client = new GenRankClient({ key: process.env.GENRANK_API_KEY, budget: Number(process.env.BUDGET || 80), minGapMs: Number(process.env.GAP || 6500) });
const cats = {};
let i = 0;
for (const key of keys) {
  i++;
  const file = `${RAW}/${key}.json`;
  const week = facts.find((f) => f.key === key).na_week;
  if (existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).week === week) {
    cats[key] = JSON.parse(readFileSync(file, 'utf8'));
    console.log(`tick ${i}/${keys.length} ${key}: 저장본 사용`);
    continue;
  }
  const q = await client.get(`/categories/${key}/questions`, { language: 'en', limit: 50 });
  const active = q.questions.filter((x) => x.status === 'active');
  const slugs = active.map((x) => x.slug).slice(0, 50);
  const r = await client.get('/questions/results', { language: 'en', slugs: slugs.join(',') });
  const score = Object.fromEntries(active.map((x) => [x.slug, x.rank?.score ?? 0]));
  const questions = r.results.map((x) => ({ slug: x.question.slug, text: x.question.text, week_start: x.week_start, score: score[x.question.slug], responses: x.responses.map((y) => ({ model_id: y.model_id, measured_at: y.measured_at, status: y.status, response_text: y.response_text })) }));
  cats[key] = { week, questions };
  writeFileSync(file, JSON.stringify(cats[key]));
  console.log(`tick ${i}/${keys.length} ${key}: 질문 ${questions.length}개 · 호출 ${client.used}`);
}
const items = {};
let named = 0;
let unnamed = 0;
let none = 0;
const catData = (key) => JSON.parse(readFileSync(`data/categories/${key}.json`, 'utf8'));
for (const f of facts) {
  const b = krBrandOf(f.kr_name);
  const names = b ? b.en : [f.brand];
  const top = (catData(f.key).na.top || []).map((x) => x.name);
  const others = [...new Set([...otherBrandNames(top, names), ...KR_BRANDS.flatMap((x) => x.en).filter((n) => n.length >= 4 && !names.some((o) => o.toLowerCase() === n.toLowerCase()))])];
  const krTop = (catData(f.key).kr.top || []).map((x) => x.name);
  const krNames = [f.kr_name, ...krTop.filter((n) => b && (b.ko.some((t2) => n.includes(t2.trim())) || b.en.some((t2) => n.toLowerCase().includes(t2.toLowerCase()))))];
  const allow = unnamedSlugs(f.key, krNames);
  const a = pickAnswer(cats[f.key].questions, names, f.key, others, allow);
  if (!a) {
    none++;
    continue;
  }
  const src = cats[f.key].questions.find((x) => x.slug === a.slug).responses.find((x) => x.model_id === a.ai_id);
  if (!isVerbatim(a.quote, src.response_text)) throw new Error(`원문과 다릅니다: ${f.brand}`);
  items[`${f.key}|${f.brand}`] = a;
  if (a.mode === 'named') named++;
  else unnamed++;
}
writeFileSync(OUT, JSON.stringify({ fetched_at: new Date().toISOString(), language: 'en', source: 'GenRank.com API v2 /questions/results', items }, null, 1) + '\n');
console.log(`저장 ${OUT} · 이름 있는 답 ${named} · 남의 이름 든 답 ${unnamed} · 건너뜀 ${none} · 호출 ${client.used}건`);
