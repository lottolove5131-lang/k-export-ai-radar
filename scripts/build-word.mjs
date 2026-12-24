import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { krBrandOf } from '../js/calc.js';
import { KR_BRANDS } from '../js/kr_brands.js';
import { countWord } from '../js/word.js';

const RAW = '.cache/answers';
if (!existsSync(RAW)) throw new Error('답변 원문이 없습니다. scripts/fetch-answers.mjs를 먼저 돌리세요.');
const facts = JSON.parse(readFileSync('data/call.json', 'utf8'));
const entities = JSON.parse(readFileSync('data/cache/entities_en.json', 'utf8'));
const cats = Object.fromEntries(readdirSync(RAW).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`${RAW}/${f}`, 'utf8'))]));
const brands = facts.map((f) => ({ key: f.key, brand: f.brand, names: krBrandOf(f.kr_name)?.en || [f.brand] }));
const pool = [...new Set([
  ...brands.flatMap((b) => b.names),
  ...KR_BRANDS.flatMap((b) => b.en),
  ...Object.values(entities).filter((e) => e.korean).map((e) => e.name),
])].filter((n) => n.length >= 2);
const out = countWord(cats, brands, pool);
writeFileSync('data/korean_word.json', JSON.stringify({ source: 'GenRank.com API v2 /questions/results', language: 'en', names: pool.length, ...out }, null, 1) + '\n');
console.log(`질문 ${out.all.questions}개 · 답 ${out.all.answers}편 · Korean이 든 질문 ${out.asked.questions}개`);
console.log('Korean 있음', out.asked, '없음', out.plain);
