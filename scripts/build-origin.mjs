import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { countOrigin, missingAtHome, rowsFrom } from '../js/origin.js';

const RAW = '.cache/answers';
if (!existsSync(RAW)) throw new Error('답변 원문이 없습니다. scripts/fetch-answers.mjs를 먼저 돌리세요.');
const cats = Object.fromEntries(readdirSync(RAW).filter((x) => x.endsWith('.json')).sort().map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`${RAW}/${f}`, 'utf8'))]));
const rows = rowsFrom(cats);
const lists = readdirSync('data/categories').filter((f) => f.includes('-beauty-')).map((f) => JSON.parse(readFileSync(`data/categories/${f}`, 'utf8')).kr.top.map((x) => x.name));
const texts = Object.values(cats).flatMap((c) => c.questions.flatMap((q) => q.responses.map((r) => r.response_text || ''))).filter((t) => /la roche-posay/i.test(t));
const out = { source: 'GenRank.com API v2 /questions/results', week: Object.values(cats)[0].week, ...countOrigin(rows), missing: missingAtHome(rows, lists), other: { name: 'La Roche-Posay', answers: texts.length, said: texts.filter((t) => /france|french/i.test(t)).length } };
writeFileSync('data/origin.json', JSON.stringify(out, null, 1) + '\n');
console.log(`한국 브랜드가 나온 답 ${out.answers}편 · 한국을 밝힌 답 ${out.said}편`);
