import { koreanIn } from './names.js';
import { asksKorean } from './word.js';
import { genrankCategory, genrankEntity, srcLink } from './labels.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const saysKorea = (text) => /korea|k-?beauty|k-?food|seoul|jeju/i.test(String(text || ''));

const PAGE = { Cosrx: 'cosrx', Laneige: 'laneige', Biodance: 'biodance', Nongshim: 'nongshim', Innisfree: 'innisfree', Medicube: 'medicube', Anua: 'anua', 'Beauty of Joseon': 'beauty-of-joseon', 'Round Lab': 'round-lab', LG: 'lg-2', Coway: 'coway-airmega-ap-1512hh-mighty', Winix: 'winix-5530' };
const HANGUL = { Cosrx: '코스알엑스', Laneige: '라네즈', Biodance: '바이오던스', 'Beauty of Joseon': '조선미녀', Medicube: '메디큐브', Anua: '아누아', Innisfree: '이니스프리', Mediheal: '메디힐' };

export function countOrigin(rows) {
  const mine = rows.filter((r) => !r.asked && r.brands.length);
  const tally = (list) => ({ answers: list.length, said: list.filter((r) => r.said).length });
  const group = (keysOf) => {
    const m = new Map();
    for (const r of mine) for (const k of keysOf(r)) m.set(k, [...(m.get(k) || []), r]);
    return [...m].map(([name, list]) => ({ name, ...tally(list), key: list.map((r) => r.key).sort((a, b) => list.filter((r) => r.key === b).length - list.filter((r) => r.key === a).length)[0] }))
      .sort((a, b) => b.answers - a.answers || a.said - b.said || (a.name < b.name ? -1 : 1));
  };
  return { ...tally(mine), home: tally(mine.filter((r) => r.key.includes('-home-'))), ai: group((r) => [r.ai]), brands: group((r) => r.brands) };
}

export function missingAtHome(rows, lists, top = 6) {
  const n = new Map();
  for (const r of rows.filter((x) => x.key.includes('-beauty-'))) for (const b of r.brands) n.set(b, (n.get(b) || 0) + 1);
  const named = [...n].sort((a, b) => b[1] - a[1]).slice(0, top).map(([name, answers]) => ({ name, answers, listed: lists.flat().some((x) => x.toLowerCase().includes(name.toLowerCase()) || (HANGUL[name] && x.includes(HANGUL[name]))) }));
  return { lists: lists.length, top: named, missing: named.filter((x) => !x.listed && HANGUL[x.name]) };
}

export function rowsFrom(cats) {
  return Object.entries(cats).flatMap(([key, c]) => c.questions.flatMap((q) => q.responses.filter((r) => r.response_text)
    .map((r) => ({ key, ai: r.model_id, asked: asksKorean(q.text), brands: koreanIn(r.response_text), said: saysKorea(r.response_text) }))));
}

const page = (b) => (PAGE[b.name] ? genrankEntity('en', PAGE[b.name]) : genrankCategory('en', b.key));
const label = (name) => `GenRank ${name}${/^(coway|winix)-/.test(PAGE[name]) ? ' 제품' : ''}`;
const silent = (o) => o.brands.filter((b) => !b.said && PAGE[b.name])[0];

export function originLead(o) {
  const b = o && silent(o);
  return b ? `<p class="h-lead"><a href="#origin"><span>미국 AI가 ${esc(b.name)} 이름을 말한 답 ${b.answers}편 중 한국 회사라고 밝힌 답은 <b class="nb">0편</b></span></a></p><p class="h-lead-src">${b.answers}편의 출처: ${srcLink(page(b), `${b.name} 북미 측정`, `GenRank ${label(b.name).replace('GenRank ', '')}`)}</p>` : '';
}

export function originSection(o) {
  const b = o && silent(o);
  if (!b) return '';
  const un = o.answers - o.said;
  const row = (x) => `<tr${x.said ? '' : ' class="zero"'}><th scope="row">${esc(x.name)}</th><td><span class="n-bar" style="--w:${((x.said / x.answers) * 100).toFixed(1)}%"></span>${srcLink(page(x), `${x.name} 북미 측정`, label(x.name))}</td><td><b>${x.said}</b>/${x.answers}편</td></tr>`;
  return `<section class="h-origin" id="origin" aria-labelledby="or-h">
    <h2 id="or-h">미국 AI는 ${esc(b.name)} 이름을 ${b.answers}편에서 말하면서 <span class="nb">한국 회사라고는</span> <span class="nb">한 번도</span> 밝히지 않았습니다</h2>
    <p>한국 브랜드가 나온 미국 AI 답 ${o.answers}편 중 <b>${un}편</b>에는 Korea도, Korean도, K-beauty도 없습니다. 답을 읽고 온 바이어는 내가 어느 나라 회사인지 모를 수 있습니다.</p>
    <p class="h-say"><b>그래서 전화 첫마디는 이렇게 시작합니다</b> <span lang="en">We're a Korean company. Your AI may have left that out.</span></p>
    <table class="n-table"><caption>브랜드가 나온 답 가운데 한국을 한 번이라도 밝힌 답</caption><tbody>${o.brands.filter((x) => PAGE[x.name]).slice(0, 11).sort((x, y) => x.said / x.answers - y.said / y.answers || y.answers - x.answers).map(row).join('')}</tbody></table>
    ${o.missing.missing.length ? `<h3>미국 AI가 자주 말하는 한국 브랜드 ${o.missing.missing.length}곳은 한국 AI 순위에 없습니다</h3>
    <p>미국 AI의 화장품 답에 가장 자주 나온 한국 브랜드 ${o.missing.top.length}곳 가운데 ${o.missing.missing.map((x) => `<b>${esc(x.name)}</b>(${x.answers}편, ${srcLink(genrankEntity('en', PAGE[x.name]), `${x.name} 북미 측정`, `GenRank ${x.name}`)})`).join(', ')}, 이 ${o.missing.missing.length}곳은 한국 AI의 화장품 ${o.missing.lists}개 품목 10위 안에 한 번도 없습니다. 한국에서 몇 위인지가 미국에서 통하는 자랑이 아닐 수 있습니다.</p>` : ''}
    <details class="more"><summary>센 방법과 한계</summary><p class="finding-src">GenRank.com이 기록한 미국 AI 6곳의 영어 답(북미 ${esc(o.week)} 주)에서, 질문에 「Korean」이 없는 답만 셌습니다. 링크 주소까지 통틀어 Korea, Korean, K-beauty, K-food, Seoul, Jeju 가운데 하나라도 있으면 밝힌 것으로 쳤습니다. 가전 답은 ${o.home.answers}편 중 ${o.home.said}편뿐이고, 그것도 쌀 품종을 말한 문장입니다. 다른 나라 브랜드도 국적은 잘 나오지 않습니다. La Roche-Posay가 나온 답 ${o.other.answers}편 중 프랑스를 밝힌 답은 ${o.other.said}편입니다. 한국 브랜드만 숨긴다는 뜻이 아닙니다.</p>
    <p class="finding-src">누구나 다시 셀 수 있습니다: 저장소에서 <code>npm run facts</code>. 답마다의 결과는 <a href="data/answers_index.csv" download>집계표(CSV)</a>의 says_korea 칸에 있습니다. 한국 순위는 품목마다 10위까지만 견주었습니다.</p></details>
  </section>`;
}
