import { readFileSync, readdirSync } from 'node:fs';

const rows = readFileSync('data/answers_index.csv', 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((l) => {
  const c = l.match(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g).map((x) => x.replace(/,$/, ''));
  return { key: c[0], asked: c[3] === 'yes', brands: c[6].split('; ').filter(Boolean), said: c[8] === 'yes' };
});
const mine = rows.filter((r) => !r.asked && r.brands.length);
const show = (name, list) => console.log(`${name}: 답 ${list.length}편 중 한국을 밝힌 답 ${list.filter((r) => r.said).length}편`);
console.log(`1. 한국 브랜드가 나온 미국 AI 답(질문에 Korean이 없는 것), 집계표 ${rows.length}줄에서 셈`);
show('전체', mine);
show('가전', mine.filter((r) => r.key.includes('-home-')));
for (const b of ['Coway', 'Winix', 'LG', 'Cosrx', 'Laneige', 'Biodance']) show(b, mine.filter((r) => r.brands.includes(b)));

const n = {};
for (const r of rows.filter((x) => x.key.includes('-beauty-'))) for (const b of r.brands) n[b] = (n[b] || 0) + 1;
const order = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6);
const beauty = readdirSync('data/categories').filter((f) => f.includes('-beauty-'));
const top = beauty.flatMap((f) => JSON.parse(readFileSync(`data/categories/${f}`, 'utf8')).kr.top.map((x) => x.name));
console.log(`2. 화장품 ${beauty.length}개 품목의 한국 AI 10위 안 이름 ${top.length}개와 대조`);
console.log(`미국 AI 화장품 답에 자주 나온 한국 브랜드: ${order.map(([b, c], i) => `${i + 1}. ${b} ${c}편`).join(', ')}`);
for (const [b, re] of [['Biodance', /biodance|바이오던스/i], ['Beauty of Joseon', /beauty of joseon|조선미녀/i], ['Cosrx', /cosrx|코스알엑스/i]]) {
  const n = rows.filter((r) => r.key.includes('-beauty-') && r.brands.includes(b)).length;
  console.log(`${b}: 미국 AI 화장품 답 ${n}편, 한국 10위 안 ${top.filter((x) => re.test(x)).length}번`);
}
