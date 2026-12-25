import { koreanIn } from '../js/names.js';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const j = (f) => JSON.parse(readFileSync(f, 'utf8'));
const cats = Object.fromEntries(readdirSync('data/categories').map((f) => [f.slice(0, -5), j(`data/categories/${f}`)]));
const passport = j('data/passport.json').categories;
const check = j('data/brand_check.json');
const trade = j('data/trade_us.json');
const hs = j('data/hs_map.json').categories;
const answers = Object.values(j('data/answers.json').items);
const rawDir = '.cache/answers';
if (!existsSync(rawDir)) throw new Error('답변 원문이 없습니다. scripts/fetch-answers.mjs를 먼저 돌리세요.');
const raw = Object.fromEntries(readdirSync(rawDir).map((f) => [f.slice(0, -5), j(`${rawDir}/${f}`)]));
const rows = [];
const add = (where, shown, got, src) => rows.push({ where, shown: String(shown), got: String(got), src, ok: String(shown) === String(got) });
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>|<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const home = strip(readFileSync('index.html', 'utf8'));
const room = strip(readFileSync('room.html', 'utf8'));
const see = (text, re) => {
  const m = text.match(re);
  return m ? m.slice(1).map((x) => x.replace(/\s+/g, '')).join(' / ') : '화면에 없음';
};

const texts = (key, pick) => raw[key].questions.filter(pick).flatMap((q) => q.responses.map((r) => r.response_text).filter(Boolean));
const withK = (q) => /korean/i.test(q.text);
const count = (list, re) => list.filter((t) => re.test(t)).length;
const sk = 'products-beauty-skincare';
const RL = /\bround lab\b/i;
const A = texts(sk, withK);
const B = texts(sk, (q) => !withK(q));
const R = '답변 원문(questions/results)';
add('첫 화면: Round Lab, 「Korean」이 든 질문', see(home, /「Korean」이 든 질문에서는 답 (\d+)편 중 (\d+)편/), `${A.length} / ${count(A, RL)}`, R);
add('첫 화면: Round Lab, 그 말이 없는 질문', see(home, /없는 질문에서는 (\d+)편 중 (\d+)편/), `${B.length} / ${count(B, RL)}`, R);
add('첫 화면: 그 말이 없는 스킨케어 질문 수', see(home, /그 말이 없는 질문 (\d+)개의 답/), raw[sk].questions.filter((q) => !withK(q)).length, R);
const others = [['선케어 및 자외선 차단제', 'products-beauty-suncare'], ['토너 및 패드', 'products-beauty-toner']];
for (const [n, k] of others) {
  const t = texts(k, () => true);
  add(`첫 화면: Round Lab, ${n} 답`, see(home, new RegExp(`${n} 답에서는 (\\d+)편 중 (\\d+)편`)), `${t.length} / ${count(t, RL)}`, R);
}
for (const [n, re] of [['Sulwhasoo', /\bsulwhasoo\b/i], ['Torriden', /\btorriden\b/i], ['Aestura', /\baestura\b/i], ['Illiyoon', /\billiyoon\b/i]]) {
  add(`첫 화면 표: ${n} 스킨케어`, see(home, new RegExp(`${n} (\\d+) /6편 (\\d+) /42편`)), `${count(A, re)} / ${count(B, re)}`, R);
}
add('첫 화면: Dr.G, IOPE 양쪽 0편', '0 / 0', `${count([...A, ...B], /\bdr\.? ?g\b/i)} / ${count([...A, ...B], /\biope\b/i)}`, R);
const all = Object.values(raw).flatMap((c) => c.questions);
add('첫 화면: 센 답변 수, 품목, 질문', see(home, /답변 원문 ([\d,]+)편\((\d+)개 품목, 질문 (\d+)개\)/).replace(/,/g, ''), `${all.flatMap((q) => q.responses).filter((r) => r.response_text).length} / ${Object.keys(raw).length} / ${all.length}`, R);
add('첫 화면: 「Korean」이 든 질문 수', see(home, /든 질문은 (\d+)개뿐/), all.filter(withK).length, R);
const AIS = [['구글 AI 개요', /ai-overview/], ['MS Copilot', /copilot/], ['ChatGPT', /openai|gpt/], ['Claude', /claude/i], ['Gemini', /gemini/i], ['구글 AI 모드', /ai-mode/]];
for (const [n, re] of AIS) {
  const t = raw[sk].questions.flatMap((q) => q.responses).filter((r) => re.test(r.model_id) && r.response_text).map((r) => r.response_text);
  add(`첫 화면 1번: Round Lab, ${n} 답`, see(home, new RegExp(`나온 편수입니다 .*?${n} (\\d+)/(\\d+)편`)), `${count(t, RL)} / ${t.length}`, R);
}
const inst = texts('products-food-instant', () => true);
add('첫 화면: Hetbahn, 라면·간편식 답', see(home, /이 품목 답 (60)편 중 (\d+)편/), `${inst.length} / ${count(inst, /hetbahn|hetban|haetbahn/i)}`, R);
const app = texts('products-home-appliances-small', () => true);
add('첫 화면: Cuckoo, 소형 주방가전 답', see(home, /이 품목 답 (72)편 중 (\d+)편/), `${app.length} / ${count(app, /\bcuckoo\b/i)}`, R);
add('첫 화면: 신라면·농심이 나온 답', see(home, /농심이 나온 (\d+)편/), count(inst, /shin (ramyun|ramen|black)|nongshim/i), R);
const flat = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[\\*_`]/g, '').replace(/\s+/g, ' ');
const same = answers.filter((a) => Object.values(raw).some((c) => c.questions.some((q) => q.slug === a.slug && q.responses.some((r) => r.model_id === a.ai_id && flat(r.response_text || '').includes(flat(a.quote))))));
add('통화: 읽어 주는 AI 답변이 원문과 같은 것', answers.length, same.length, R);

const N = '답변 원문(questions/results), 이름 목록은 js/names.js';
const plainText = (t) => t.replace(/https?:\/\/\S+/g, ' ').toLowerCase();
const NAME_LIST = readFileSync('js/names.js', 'utf8').split('const NAMES = [')[1].split('];')[0].match(/'(?:\\'|[^'])*'/g).flatMap((x) => x.slice(1, -1).replace(/\\'/g, "'").toLowerCase().split('|'));
const isWord = (ch) => ch !== undefined && /[a-z0-9]/i.test(ch);
const hasName = (t) => NAME_LIST.some((n) => { for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) if (!isWord(t[i - 1]) && t[i - 1] !== '-' && !isWord(t[i + n.length])) return true; return false; });
const byCat = Object.fromEntries(Object.keys(raw).map((k) => { const t = texts(k, () => true).map(plainText); return [k, [t.length, t.filter(hasName).length]]; }));
for (const [k, [t, n]] of Object.entries(byCat)) {
  const nm = cats[k].name_ko.replace(/[()]/g, '\\$&');
  add(`첫 화면 표: ${cats[k].name_ko} 답 가운데 한국 브랜드가 나온 답`, see(home, new RegExp(`(?:편|답) ${nm} GenRank 북미 순위 (\\d+) /(\\d+)편`)), `${n} / ${t}`, N);
}
const beautyZero = Object.entries(byCat).filter(([k, v]) => k.includes('-beauty-') && v[1] === 0);
add('첫 화면 제목: 마스크팩 / 한국 브랜드가 0편인 화장품 품목의 답', see(home, /마스크팩 답은 (\d+)편 중 (\d+)편에 한국 브랜드가 나오는데, .*? 답은 (\d+)편 중 0편/), [...byCat['products-beauty-masks'], beautyZero.reduce((a, [, v]) => a + v[0], 0)].join(' / '), N);
const allZero = Object.values(byCat).filter((v) => v[1] === 0);
add('첫 화면: 한국 브랜드가 0편인 품목 / 그 답 수', see(home, /모두 보면 (\d+)개 품목의 답 (\d+)편/), `${allZero.length} / ${allZero.reduce((a, v) => a + v[0], 0)}`, N);
add('첫 화면: 찾은 한국 브랜드 수', see(home, /한국 브랜드 (\d+)곳의 이름을/), readFileSync('js/names.js', 'utf8').split('const NAMES = [')[1].split('];')[0].match(/'(?:\\'|[^'])*'/g).length, N);
add('내려받는 집계표: 줄 수', readFileSync('data/answers_index.csv', 'utf8').trim().split(/\r?\n/).length - 1, Object.values(byCat).reduce((a, v) => a + v[0], 0), N);
add('첫 화면: 신라면 답 / 틀린 답', see(home, /틀리게 말한 답이 (\d+)편 중 (\d+)편/), `${count(inst, /shin (ramyun|ramen|black)|nongshim/i)} / ${j('data/wrong_answers.json').items.length}`, '답변 원문과 data/wrong_answers.json');
{
  const [, t, n] = home.match(/미국 AI 답 (\d+)편 중 (\d+)편 ?에 나옵니다/) || [];
  add('첫 화면 고르기 아래: Round Lab, 스킨케어 답 전체', `${t} / ${n}`, `${A.length + B.length} / ${count([...A, ...B], RL)}`, R);
}

{
  const F = j('data/call.json');
  const same = F.filter((f) => {
    const re = f.brand === 'Romand' ? /\brom&nd\b|\bromand\b/i : null;
    const n = f.brand.toLowerCase();
    const isLetter = (ch) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
    const t = texts(f.key, () => true).map(plainText);
    const hit = t.filter((x) => {
      if (re) return re.test(x);
      for (let i = x.indexOf(n); i >= 0; i = x.indexOf(n, i + 1)) if (!isLetter(x[i - 1]) && !isLetter(x[i + n.length])) return true;
      return false;
    }).length;
    return f.word.asked[1] + f.word.plain[1] === t.length && f.word.asked[0] + f.word.plain[0] === hit;
  }).length;
  const wrong = F.flatMap((f) => f.ai.filter((a) => a.m === 0).filter((a) => {
    const re = new RegExp(`(?<![A-Za-z0-9])${f.brand === 'Romand' ? 'rom&nd' : f.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9])`, 'i');
    return raw[f.key].questions.some((q) => q.responses.some((r) => r.model_id === a.id && re.test(String(r.response_text || '').replace(/https?:\/\/\S+/g, ' '))));
  }));
  add('통화·메일: 「이 AI에는 없다」고 적었는데 그 AI의 원문에 이름이 있는 것', 0, wrong.length, R);
  add('첫 화면 고르기 아래 한 줄: 브랜드·품목마다 답 수와 이름이 나온 답이 원문과 같은 것', F.length, same, R);
}

const S = '순위(rankings), AI별 언급(matrix)';
const na = (k, b) => passport[k].brands[b];
const kr = (k, re) => cats[k].kr.top.find((x) => re.test(x.name))?.rank;
add('첫 화면: Round Lab 한국 순위 / 북미 순위 / 북미 목록 수', see(home, /Round Lab 스킨케어 · 한국 AI (\d+)위 · 북미 (\d+)위\/(\d+)/), `${kr(sk, /라운드랩|독도/)} / ${na(sk, 'Round Lab').rank} / ${passport[sk].total}`, S);
add('첫 화면: Round Lab 도장(이름을 댄 AI 수)', see(home, /Round Lab 스킨케어 .*?입국 도장 (\d)\/6/), na(sk, 'Round Lab').cells.filter((c) => c.mentions > 0).length, S);
const RANKS = '저장된 순위(data/categories)';
const rlNa = na(sk, 'Round Lab');
const cell = (re) => rlNa.cells.find((x) => re.test(x.model_id));
const rlKr = kr(sk, /라운드랩|독도/);
add('첫 화면 1·2번: Round Lab 한국 순위', see(home, /Round Lab, 한국 AI (\d+)위.*?If you're number (\d+) in Korea/), `${rlKr} / ${rlKr}`, RANKS);
const missing = [['Google AI Overviews', /ai-overview/], ['Microsoft Copilot', /copilot/]].map(([n, re]) => `${n.replace(/ /g, '')} / ${cell(re).mentions} / ${cell(re).trials} / ${cats[sk].na.surfaces.find((x) => re.test(x.model_id)).weight}`).join(' / ');
add('첫 화면 4번: 메일에 남는 줄의 AI, 언급 수, 답 수, 비중(%)', see(home, /남는 줄 Not (?:yet )?mentioned by (Google AI Overviews) \((\d+)\/(\d+), (\d+)% weight\) and (Microsoft Copilot) \((\d+)\/(\d+), (\d+)% weight\)/), missing, RANKS);
add('첫 화면: Hetbahn 한국 순위 / 북미 목록 수', see(home, /Hetbahn 라면 및 간편식 · 한국 AI (\d+)위 · 북미 목록 (\d+)개/), `${kr('products-food-instant', /햇반/)} / ${passport['products-food-instant'].total}`, S);
add('첫 화면: Cuckoo 한국 순위 / 북미 순위 / 목록 수', see(home, /Cuckoo 소형 주방가전 · 한국 AI (\d+)위 · 북미 (\d+)위\/(\d+)/), `${kr('products-home-appliances-small', /쿠쿠/)} / ${na('products-home-appliances-small', 'Cuckoo').rank} / ${passport['products-home-appliances-small'].total}`, S);
const cos = (n) => cats[sk].na.korean_rows.find((x) => new RegExp(n, 'i').test(x.name));
for (const n of ['Cosrx', 'Beauty of Joseon']) add(`메일: ${n} 북미 순위 / 이름을 댄 AI`, see(home, new RegExp(`${n} \\(#(\\d+), (\\d) of 6`)), `${cos(n).rank} / ${cos(n).cells.filter((c) => c.mentions > 0).length}`, S);
const dom = (side, d) => cats[sk][side].citations.domains.find((x) => x.domain === d)?.responses;
add('메일: 한국 AI가 인용한 곳(네이버 블로그 / 올리브영 / 유튜브)', see(home, /blog\.naver\.com \((\d+)\), oliveyoung\.co\.kr \((\d+)\), and youtube\.com \((\d+)\)/), ['blog.naver.com', 'oliveyoung.co.kr', 'youtube.com'].map((d) => dom('kr', d)).join(' / '), '인용 출처(citations)');
add('메일: 미국 AI가 인용한 곳(구글 쇼핑 / 얼타)', see(home, /shopping\.google\.com appeared in (\d+) answers and ulta\.com in (\d+)/), ['shopping.google.com', 'ulta.com'].map((d) => dom('na', d)).join(' / '), '인용 출처(citations)');

const T = '브랜드 대조(data/brand_check.json, docs/BRAND_CHECK.md)';
const passes = Object.entries(passport).flatMap(([key, c]) => Object.entries(c.brands).map(([brand, v]) => ({ key, brand, v })));
const cur = new Set(j('data/passport_summary.json').map((p) => `${p.key}|${p.brand}`));
const P = passes.filter((p) => cur.has(`${p.key}|${p.brand}`));
const uniq = [...new Set(P.map((p) => p.brand))];
const st = (s) => uniq.filter((b) => (P.some((p) => p.brand === b && p.v) ? 'yes' : check.brands[b].state) === s);
add('첫 화면: 브랜드 수 / 찾지 못한 곳', see(home, /꼽은 브랜드 (\d+)곳 중 (\d+)곳/), `${uniq.length} / ${st('no').length}`, T);
add('첫 화면: 있음 / 없음 / 판정 불가', see(home, /있음 (\d+)곳, 없음 (\d+)곳, 판정 불가 (\d+)곳/), `${st('yes').length} / ${st('no').length} / ${st('unsure').length}`, T);
add('첫 화면: 대조한 품목 / 이름 수', see(home, /북미 순위 (\d+)개 품목의 이름 ([\d,]+)개/).replace(/,/g, ''), `${Object.keys(check.sizes).length} / ${Object.values(check.sizes).reduce((a, b) => a + b, 0)}`, T);
const cosKeys = Object.keys(hs).filter((k) => hs[k].hs.join() === '330499');
const cosB = [...new Set(P.filter((p) => cosKeys.includes(p.key)).map((p) => p.brand))];
add('첫 화면: 기초 화장품 품목 / 브랜드 / 찾지 못한 곳', see(home, /기초 화장품\((\d+)개 품목\)에서도 한국 AI 상위 브랜드 (\d+)곳 중 (\d+)곳/), `${cosKeys.length} / ${cosB.length} / ${cosB.filter((b) => st('no').includes(b)).length}`, T);
const uc = 'UN Comtrade 2024(data/trade_us.json)';
const eok = (v) => (v / 1e8).toFixed(1);
add('첫 화면: 기초 화장품 대미 수출(억 달러)', see(home, /대미 수출 ([\d.]+)억 달러 인 기초/), eok(trade.raw.find((r) => r.cmdCode === '330499').primaryValue), uc);
const groups = {};
for (const p of P) if (hs[p.key]?.hs.length) (groups[hs[p.key].hs.join('+')] ||= []).push(p);
const zero = Object.entries(groups).filter(([, l]) => l.every((p) => !p.v)).map(([h]) => h);
add('첫 화면: 그 품목 목록에 한국 상위 브랜드가 0곳인 품목 / 수출(억 달러)', see(home, /차 (\d+)개 품목\(2024년 대미 수출 ([\d.]+)억 달러\)/), `${zero.length} / ${eok(zero.flatMap((h) => h.split('+')).reduce((a, h) => a + trade.raw.find((r) => r.cmdCode === h).primaryValue, 0))}`, uc);
const M = '브랜드별 측정(data/passport.json)';
add('자료실: 여권 / 자기 품목 목록에 이름 없음', see(room, /여권 (\d+)장 중 (\d+)장/), `${P.length} / ${P.filter((p) => !p.v).length}`, M);
const krRank = Object.fromEntries(j('data/passport_summary.json').map((p) => [`${p.key}|${p.brand}`, p.kr_rank]));
const top1 = P.filter((p) => krRank[`${p.key}|${p.brand}`] === 1);
add('자료실: 한국 1위 여권 / 그중 이름 없음', see(room, /한국 AI 1위 여권 (\d+)장 중 (\d+)장/), `${top1.length} / ${top1.filter((p) => !p.v).length}`, M);
const by = (id) => P.filter((p) => p.v?.cells?.some((c) => c.model_id === id && c.mentions > 0)).length;
add('자료실: 도장 수, 구글 AI 개요 / Copilot / ChatGPT', [/구글 AI 개요 비중 28% (\d+)장/, /MS Copilot 비중 8% (\d+)장/, /ChatGPT 비중 20% (\d+)장/].map((re) => see(room, re)).join(' / '), [by('serpapi/google-ai-overview'), by('serpapi/bing-copilot'), by('openai/gpt-6-luna')].join(' / '), M);
add('자료실: 도장 수, Gemini / 구글 AI 모드 / Claude', [/Gemini 비중 16% (\d+)장/, /구글 AI 모드 비중 11% (\d+)장/, /Claude 비중 17% (\d+)장/].map((re) => see(room, re)).join(' / '), [by('google/gemini-3.5-flash-lite'), by('serpapi/google-ai-mode'), by('anthropic/claude-haiku-5.5')].join(' / '), M);
const sizes = [...new Set(P.map((p) => p.key))].map((k) => passport[k].total);
add('자료실: 품목당 측정 목록 크기', see(room, /품목당 (\d+)~(\d+)개/), `${Math.min(...sizes)} / ${Math.max(...sizes)}`, M);
add('자료실: 품목 카드 / HS가 대응하는 품목', `36 / ${see(room, /(\d+)\/36개 품목만/)}`, `${Object.keys(cats).length} / ${Object.values(hs).filter((x) => x.hs.length).length}`, uc);

{
  const cats = new Map(j('data/index.json').categories.map((c) => [c.key, c]));
  const F = j('data/call.json');
  const moved = F.filter((f) => { const p = cats.get(f.key).brands_kr_prev?.[f.kr_rank - 1]; return p !== undefined && p !== f.kr_rank; }).length;
  add('첫 화면: 이번 주 한국 순위가 바뀐 브랜드 / 연습할 수 있는 곳', see(home, /순위가 바뀐 브랜드 (\d+)곳.*?연습할 수 있는 (\d+)곳/), `${moved} / ${F.length}`, '지난주와 이번 주 한국 순위(data/index.json)');
}
const codeNum = (f, n) => Number(readFileSync(f, 'utf8').match(new RegExp(`const ${n} = (\\d+)`))[1]) / 1000;
{
  const said = /korea|k-?beauty|k-?food|seoul|jeju/i;
  const T = Object.entries(raw).flatMap(([key, c]) => c.questions.filter((q) => !withK(q)).flatMap((q) => q.responses.map((r) => ({ key, t: r.response_text || '' }))));
  const n = (re, home) => { const l = T.filter((x) => re.test(x.t.replace(/https?:\/\/\S+/g, ' ')) && (!home || x.key.includes('-home-'))); return `${l.length} / ${l.filter((x) => said.test(x.t)).length}`; };
  const O = j('data/origin.json');
  add('첫 화면: Coway가 나온 답 / 한국을 밝힌 답', see(home, /Coway 이름을 말한 답 (\d+)편 중 한국 회사라고 밝힌 답은 (\d+) ?편/), n(/\bcoway\b/i), R);
  for (const [b, re] of [['Winix', /\bwinix\b/i], ['LG', /(?<![A-Za-z0-9-])LG(?![A-Za-z0-9])/i], ['Cosrx', /\bcosrx\b/i], ['Laneige', /\blaneige\b/i]]) {
    const [a, s] = n(re).split(' / ');
    const x = O.brands.find((y) => y.name === b);
    add(`한국을 밝힌 답: ${b}`, `${x.said} / ${x.answers}`, `${s} / ${a}`, R);
  }
  const csv = readFileSync('data/answers_index.csv', 'utf8').trim().split(/\r?\n/).slice(1).filter((l) => /,no,[^,]+,\d{4}-/.test(l));
  add('첫 화면: 한국 브랜드가 나온 답 / 한국을 밝히지 않은 답', see(home, /한국 브랜드가 나온 미국 AI 답 (\d+)편 중 (\d+) ?편/), `${csv.filter((l) => /,(yes|no)$/.test(l)).length} / ${csv.filter((l) => /,no$/.test(l)).length}`, '집계표(data/answers_index.csv)');
  const appliance = T.filter((x) => x.key.includes('-home-') && said.test(x.t) && O.brands.some((b) => koreanIn(x.t).includes(b.name)));
  add('첫 화면: 한국 브랜드가 나온 가전 답 / 한국을 밝힌 답', see(home, /가전 답은 (\d+)편 중 (\d+) ?편뿐/), `${T.filter((x) => x.key.includes('-home-') && koreanIn(x.t).length).length} / ${appliance.length}`, R);
  add('첫 화면: 그 가전 답 가운데 쌀 품종(Korean short-grain)을 말한 문장', `${O.home.said}`, `${appliance.filter((x) => /korean short-grain/i.test(x.t) && (x.t.match(/korea|k-?beauty|k-?food|seoul|jeju/gi) || []).length === 1).length}`, R);
  const lrp = T.concat(Object.entries(raw).flatMap(([key, c]) => c.questions.filter(withK).flatMap((q) => q.responses.map((r) => ({ key, t: r.response_text || '' }))))).filter((x) => /la roche-posay/i.test(x.t));
  add('첫 화면: La Roche-Posay 답 / 프랑스를 밝힌 답', see(home, /La Roche-Posay가 나온 답 (\d+)편 중 프랑스를 밝힌 답은 (\d+)편/), `${lrp.length} / ${lrp.filter((x) => /france|french/i.test(x.t)).length}`, R);
  const beauty = Object.keys(cats).filter((k) => k.includes('-beauty-'));
  const kr = beauty.flatMap((k) => cats[k].kr.top.map((x) => x.name)).join('|');
  const bt = (re) => beauty.flatMap((k) => texts(k, () => true)).filter((t) => re.test(t.replace(/https?:\/\/\S+/g, ' '))).length;
  add('첫 화면: 화장품 답 편수 Biodance / Beauty of Joseon / 한국 10위 안', `${O.missing.missing.map((x) => x.answers).join(' / ')} / 0`, `${bt(/\bbiodance\b/i)} / ${bt(/beauty of joseon/i)} / ${(kr.match(/biodance|바이오던스|beauty of joseon|조선미녀/gi) || []).length}`, '답변 원문과 저장된 순위(data/categories)');
}
add('첫 화면: 늦다고 알리는 초 / 멈추는 초', see(home, /응답이 ([\d.]+)초를 넘으면.*? (\d+)초가 지나면/), `${codeNum('js/states.js', 'SLOW_MS')} / ${codeNum('js/states.js', 'STOP_MS')}`, '기다리는 시간 설정(js/states.js)');

const bad = rows.filter((r) => !r.ok);
writeFileSync('docs/NUMBERS.md', `# 화면의 숫자를 원자료에서 다시 센 표

\`node scripts/recount.mjs\`가 그려진 화면(\`index.html\`, \`room.html\`)에서 숫자를 읽고, 화면을 만드는 코드와 따로 원자료에서 다시 세어 견줍니다. **${rows.length}줄 가운데 ${rows.length - bad.length}줄 일치.** 북미 ${raw[sk].week} 판, 출처 GenRank.com과 UN Comtrade.

답변 원문 전체는 저장소에 넣지 않았습니다. \`scripts/fetch-answers.mjs\`로 받으면 같은 표를 다시 만들 수 있습니다. 근거 문헌의 숫자(0.7초, 0.21초, 28명 등)는 논문 원문을 인용한 것이라 여기서 세지 않습니다. 침묵 띠의 초(1.7, 1.4, 4.0, 1.7, 다시 1.2)는 통화 녹화에서 잰 값입니다(docs/tape.md).

| 자리 | 화면 | 다시 센 값 | 원자료 | 결과 |
|---|---|---|---|---|
${rows.map((r) => `| ${r.where} | ${r.shown} | ${r.got} | ${r.src} | ${r.ok ? '일치' : '**다름**'} |`).join('\n')}
`);
console.log(`${rows.length}줄 중 ${rows.length - bad.length}줄 일치`);
for (const r of bad) console.log('다름', r.where, '| 화면', r.shown, '| 다시 센 값', r.got);
if (bad.length) process.exit(1);
