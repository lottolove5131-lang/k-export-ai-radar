import { wordLine } from './word.js';
import { genrankCategory, srcLink, formatMonthEdition, formatWeek } from './labels.js';
import { KR_BRANDS } from './kr_brands.js';
import { usd, hsLabel, BRAND_CHECK_URL } from './trade.js';
import { confirmLines, buyerSpeech } from './answer.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const AI_EN = {
  'serpapi/google-ai-overview': 'Google AI Overviews',
  'serpapi/google-ai-mode': 'Google AI Mode',
  'serpapi/bing-copilot': 'Microsoft Copilot',
  'openai/gpt-6-luna': 'ChatGPT',
};
export const aiEn = (id, fallback) => AI_EN[id] || (/claude/i.test(id) ? 'Claude' : /gemini/i.test(id) ? 'Gemini' : fallback || id);

const DOM_EN = {
  'shopping.google.com': 'Google Shopping',
  'ulta.com': 'Ulta',
  'allure.com': 'Allure',
  'reddit.com': 'Reddit',
  'blog.naver.com': 'Naver Blog',
  'oliveyoung.co.kr': 'Olive Young',
  'hwahae.co.kr': 'Hwahae',
  'youtube.com': 'YouTube',
};
const dn = (d) => DOM_EN[d] || d;

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const w = (n) => (n >= 0 && n <= 10 ? NUM[n] : String(n));
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const numEn = (n) => (n < 10 ? NUM[n] : n < 20 ? TEENS[n - 10] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${NUM[n % 10]}` : '') : String(n));
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const PRODUCT_ALIAS = new Set(['포카칩', '빈츠', '새우깡', '신라면', '독도 토너', '독도 클렌저', '녹두모공', '녹두 ', '불닭', '갤럭시', '맥심', '카누', '삼양']);
const BRAND_REST = /^(?:\s*(?:전자|식품|제일제당|Electronics)|\s*\([^)]*\))?$/;

export function rankedAs(f) {
  const name = String(f.kr_name || '').trim();
  if (!name) return null;
  const entry = KR_BRANDS.find((b) => b.en.some((e) => e.toLowerCase() === String(f.brand).toLowerCase()));
  if (!entry) return null;
  const names = [...entry.ko, ...entry.en].filter((k) => !PRODUCT_ALIAS.has(k)).map((k) => k.trim());
  const lower = name.toLowerCase();
  for (const k of names) {
    if (lower.startsWith(k.toLowerCase()) && BRAND_REST.test(name.slice(k.length))) return null;
  }
  return name;
}

export function hasBatchim(word) {
  const w0 = String(word).trim().replace(/[)\]"'.,]+$/, '');
  const dom = w0.match(/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.([a-z]{2,3})$/i);
  if (dom) return ['com', 'org', 'net', 'kr', 'us', 'nl'].includes(dom[1].toLowerCase());
  const ch = w0.at(-1);
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 !== 0;
  if (/[0-9]/.test(ch)) return '013678'.includes(ch);
  return /[lmngr]/i.test(ch);
}

export function josa(word, kind) {
  const pair = { 은는: ['은', '는'], 이가: ['이', '가'], 을를: ['을', '를'], 와과: ['과', '와'], 이나: ['이나', '나'] }[kind];
  return `${word}${hasBatchim(word) ? pair[0] : pair[1]}`;
}

const andList = (a) => (a.length <= 1 ? a.join('') : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);
const koList = (a) => a.join('·');
const words = (t) => String(t).trim().split(/\s+/).length;
const numCount = (t) => (String(t).match(/\d+/g) || []).length;
const fit = (...c) => c.filter(Boolean).find((t) => words(t) <= 20 && numCount(t) <= 2) || c.filter(Boolean).at(-1);

const monthEn = (week) => {
  const d = new Date(`${week}T00:00:00+09:00`);
  d.setDate(d.getDate() + 3);
  return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'Asia/Seoul' });
};


export function callFacts(c, p) {
  const s = p.s;
  const na = c.na;
  const answersTotal = (na.citations.answers || []).reduce((a, x) => a + (x.answers || 0), 0);
  const krAnswers = c.kr.citations.types?.[0]?.answers ?? null;
  const domains = (list) => [...(list || [])].sort((a, b) => b.responses - a.responses).slice(0, 5).map((d) => ({ d: d.domain, n: d.responses }));
  const rivals = (na.korean_rows || []).slice(0, 2).map((r) => ({
    name: r.name, rank: r.rank, ais: p.rivals?.[r.name]?.ais ?? r.cells.filter((x) => x.mentions > 0).length, m: p.rivals?.[r.name]?.m ?? r.total.mentions, t: r.total.trials,
  }));
  return {
    key: s.key, brand: s.brand, kr_name: s.kr_name, name_ko: s.name_ko, name_en: s.name_en,
    kr_rank: s.kr_rank, kr_total: c.kr.edition.total ?? null,
    na_rank: p.na_rank, na_total: p.na_total,
    stamps: p.stamps, weight: p.weight,
    ai: p.slots.map((x) => ({ id: x.model_id, ko: x.label, share: x.share, m: x.mentions, t: x.trials })),
    rivals,
    co: s.co_mention ? { name: s.co_mention.with, answers: s.co_mention.answers, weeks: na.focus?.window?.weeks ?? null, rank: s.focus?.rank ?? null } : null,
    na_dom: domains(na.citations.domains), na_ans: answersTotal || null,
    kr_dom: domains(c.kr.citations.domains), kr_ans: krAnswers,
    na_week: s.weeks.na, kr_week: s.weeks.kr,
  };
}

const V = (f) => {
  const missing = f.ai.filter((x) => x.m === 0).sort((a, b) => b.share - a.share);
  const none = f.stamps === 0;
  const mode = none ? 'none' : missing.length ? 'gap' : 'full';
  const rival = f.rivals[0] || null;
  const rname = f.co ? f.co.name : rival ? rival.name : null;
  const cat = f.name_en.toLowerCase();
  const naDom = f.na_dom.filter((x) => x.n > 0);
  const krDom = f.kr_dom.filter((x) => x.n > 0);
  const edKo = formatMonthEdition(f.na_week);
  const wkKo = formatWeek(f.kr_week);
  const naPhraseEn = f.na_rank != null ? `number ${f.na_rank}` : 'not yet listed';
  const prod = rankedAs(f);
  const asEn = prod ? (/[가-힣]/.test(prod) ? ' with our top-ranked product' : ` as ${prod}`) : '';
  const krK = prod ? `${f.kr_rank}위(${prod})` : `${f.kr_rank}위`;
  return { missing, none, mode, rival, rname, cat, naDom, krDom, edKo, wkKo, naPhraseEn, prod, asEn, krK };
};

const O = (id, o) => ({ id, tags: [], ...o });

const MIS = {
  T1: {
    id: 'X1',
    label: '오프라인 진열 강조',
    en: "Honestly, buyers don't shop through AI yet — our packaging sells on the shelf.",
    ko: '솔직히 바이어들이 아직 AI 보고 사진 않잖아요. 매장 패키지가 더 중요하죠.',
    card: '오프라인 진열·패키지 중심 대응 (AI 검색 수치 미인용)',
    buyer: {
      en: 'My team checks AI search before every shelf review. Do you have any actual numbers?',
      ko: '우리 팀은 입점 검토 전에 AI 검색부터 봅니다. 실제 근거 숫자 없으세요?',
    },
    coach: {
      ko: '첫째 답: AI 검색을 대수롭지 않게 넘기면 바이어가 미팅 전에 흥미를 잃습니다. 빈칸을 인정하고 측정된 숫자부터 꺼내야 합니다.',
      en: 'Turn 1: Dismissing AI search loses buyer trust fast. Acknowledge the gap honestly and lead with measured numbers.',
    },
  },
  T2: {
    id: 'X2',
    label: '국내 인지도 강조',
    en: "Don't worry, we're big in Korea, so US AIs will pick us up soon.",
    ko: '걱정 마세요, 한국에서 잘나가니까 미국 AI도 곧 알아서 올려 줄 겁니다.',
    card: '국내 인지도 중심 구두 설명 (미국 출처 미확인)',
    buyer: {
      en: "Hoping AI catches up isn't a plan. Send me real facts before tomorrow.",
      ko: '곧 오를 거란 기대는 계획이 아니에요. 내일 전까지 진짜 근거를 보내세요.',
    },
    coach: {
      ko: '둘째 답: 근거 없이 「곧 오를 것」이라 답하면 준비 부족으로 보입니다. 실제 순위·언급 수나 확인할 인용 도메인을 짚어야 합니다.',
      en: 'Turn 2: Vague optimism sounds unprepared. Cite measured AI coverage or name the exact US domains you plan to check.',
    },
  },
  T3: {
    id: 'X3',
    label: '일반 소개서 송부',
    en: "I'll send our general brand deck tonight and we can figure out details later.",
    ko: '오늘 밤 일반 브랜드 소개서 보낼게요. 세부 내용은 나중에 얘기하죠.',
    card: '일반 브랜드 소개서 송부 (세부 일정 추후 협의)',
    coach: {
      ko: '셋째 답: 일반 소개서만 보낸다고 하면 바이어가 팀에 공유할 한 줄이 없습니다. GenRank 원문 링크·샘플·미팅 안건 중 하나를 못 박으세요.',
      en: 'Turn 3: A generic brand deck gives the buyer nothing to forward. Lock in source links, samples, or a concrete meeting agenda.',
    },
  },
};

const seedOf = (f) => [...`${f.key}|${f.brand}`].reduce((a, ch) => a + ch.charCodeAt(0), 0);
const withMistake = (f, turn, opts, m) => {
  const arr = [...opts];
  arr.splice((seedOf(f) + turn * 2 + 1) % (arr.length + 1), 0, O(m.id, { label: m.label, en: m.en, ko: m.ko, card: m.card, mistake: true, next: 'M' }));
  return arr;
};
export const isMistake = (o) => !!o.mistake;

function cardRank(f, v) {
  const out = [];
  if (v.mode === 'gap') out.push(`${v.missing[0].ko} ${v.missing[0].m}/${v.missing[0].t} (비중 ${v.missing[0].share}%)`);
  out.push(`미국 AI ${f.stamps}/6 (가중치 ${f.weight}%)`);
  out.push(f.na_rank != null ? `미국 ${f.na_rank}위 / ${f.na_total}개 (${v.edKo})` : `미국 측정 목록 ${f.na_total}개 안에 이름 없음 (${v.edKo})`);
  const krn = v.prod ? `한국 ${f.kr_rank}위(${v.prod})` : `한국 ${f.kr_rank}위`;
  out.push(f.kr_total ? `${krn} / ${f.kr_total}개 (${v.wkKo})` : `${krn} (${v.wkKo})`);
  return out.join(' · ');
}
const cardDom = (list, n, label) => `${label}${n ? `(${n}답)` : ''}: ${list.slice(0, 3).map((x) => `${x.d} ${x.n}회`).join(' · ')}`;
const cardRivals = (f) => [
  ...f.rivals.map((r) => `${r.name} ${r.rank}위 (AI ${r.ais}/6 · ${r.m}/${r.t})`),
  ...(f.co ? [`${f.co.name} 동반 언급 ${f.co.answers}회${f.co.weeks ? ` (최근 ${f.co.weeks}주)` : ''}`] : []),
].join(' · ');

function t1(f, v) {
  const gap = v.missing[0];
  const u = f.uniq;
  const wide = u && u.unlisted > 0 && (v.mode !== 'none' || f.found === 'no');
  const buyer =
    wide && v.mode === 'gap'
      ? { en: fit(`${cap(numEn(u.unlisted))} of ${numEn(u.total)} top Korean brands aren't on US AI lists. ${f.brand} is, but not in ${aiEn(gap.id)}. Why?`,
          `${cap(numEn(u.unlisted))} of ${numEn(u.total)} Korean brands miss US AI lists. ${f.brand} is listed, but not in ${aiEn(gap.id)}. Why?`,
          `${cap(numEn(u.unlisted))} of ${numEn(u.total)} top brands aren't on US AI lists. ${f.brand} is, but not in ${aiEn(gap.id)}. Why?`,
          `${cap(numEn(u.unlisted))} of ${numEn(u.total)} brands aren't on US AI lists. ${f.brand} is, but not in ${aiEn(gap.id)}. Why?`,
          `${cap(numEn(u.unlisted))} of ${numEn(u.total)} aren't on US AI lists. ${f.brand} is, but not in ${aiEn(gap.id)}. Why?`,
          `Quick question before tomorrow. I checked ${aiEn(gap.id)} for ${v.cat} — ${f.brand} didn't show up. Why?`),
          ko: `한국 AI 상위 브랜드 ${u.total}곳 중 ${u.unlisted}곳은 미국 AI 순위에서 이름을 못 찾겠더군요. ${josa(f.kr_name, '은는')} 나오긴 하는데 ${gap.ko}엔 없던데요. 왜죠?` }
      : wide && v.mode === 'none'
        ? { en: fit(`${cap(numEn(u.unlisted))} of ${numEn(u.total)} top Korean brands aren't on US AI lists, including ${f.brand}. Why bring you in?`,
            `${cap(numEn(u.unlisted))} of ${numEn(u.total)} Korean brands miss US AI lists, ${f.brand} included. Why bring you in?`,
            `${cap(numEn(u.unlisted))} of ${numEn(u.total)} top brands aren't on US AI lists, including ${f.brand}. Why bring you in?`,
            `I checked US AI answers for ${v.cat} and ${f.brand} isn't listed yet. Why bring you in?`),
            ko: `한국 AI 상위 브랜드 ${u.total}곳 중 ${u.unlisted}곳은 미국 AI 순위에 이름이 없는데, ${f.name_ko}의 ${f.kr_name}도 없더군요. 왜 들여와야 하죠?` }
      : v.mode === 'gap'
      ? { en: fit(`Quick question before tomorrow. I checked ${aiEn(gap.id)} for ${v.cat} — ${f.brand} didn't show up. Why?`, `I checked ${aiEn(gap.id)} for ${v.cat} — ${f.brand} didn't show up. Why?`),
          ko: `내일 미팅 전에 하나만요. ${gap.ko}에서 ${f.name_ko} 찾아봤는데 ${f.kr_name}, 안 나오던데요. 왜죠?` }
      : wide && v.mode === 'full'
      ? { en: fit(`${cap(numEn(u.unlisted))} of ${numEn(u.total)} Korean brands miss US AI lists. ${f.brand} is on all six, but at number ${f.na_rank}. Why?`),
          ko: `한국 AI 상위 브랜드 ${u.total}곳 중 ${u.unlisted}곳은 미국 AI 순위에서 이름을 못 찾겠더군요. ${josa(f.kr_name, '은는')} 6곳 모두에 나오는데 ${f.na_rank}위네요. 왜죠?` }
      : v.mode === 'none'
        ? { en: fit(`I checked US AI answers for ${v.cat} and ${f.brand} isn't listed yet. Why bring you in?`, `${f.brand} isn't in US AI answers for ${v.cat} yet. Why bring you in?`),
            ko: `미국 AI 답에서 ${f.name_ko} 찾아봤는데 ${f.kr_name}, 아직 안 나오네요. 왜 들여와야 하죠?` }
        : { en: `You're on all six US AIs, but only at number ${f.na_rank}. What's the plan?`,
            ko: `미국 AI 6곳 모두에 나오는데 ${f.na_rank}위뿐이네요. 계획이 뭐죠?` };
  const opts = [];
  opts.push(O('A', {
    next: 'A', label: '순위·커버리지', tags: ['rank_cited'],
    en: v.mode === 'gap' ? fit(`Fair catch — that's our gap. Still, ${w(f.stamps)} of six US AI services already mention us.`)
      : v.mode === 'none' ? fit(`Fair — we're not listed yet. In Korea AI answers we're already number ${f.kr_rank}${v.asEn}.`, `Fair — we're not listed yet. In Korea AI answers we're already number ${f.kr_rank}.`)
        : fit(`Fair. We're on all six, and we want to climb from number ${f.na_rank}.`),
    ko: v.mode === 'gap' ? `정확히 보셨어요. 그게 딱 저희 빈칸입니다. 대신 미국 AI 6곳 중 ${f.stamps}곳엔 이미 언급됩니다.`
      : v.mode === 'none' ? `맞습니다, 아직 목록에 없어요. 대신 한국 AI 답에서는 이미 ${v.krK}입니다.`
        : `맞습니다. 6곳 모두 나오고, ${f.na_rank}위에서 올라가고 싶습니다.`,
    card: cardRank(f, v),
  }));
  if (v.rname && (f.co || v.rival)) {
    opts.push(O('B', {
      next: 'B', label: '한국 경쟁사·동반 언급', tags: ['rank_cited'],
      en: f.co ? fit(`${f.co.name} sits ahead, yet US AI co-mentioned ${f.brand} ${f.co.answers} times with ${f.co.name}.`, `Yet US AI co-mentioned ${f.brand} ${f.co.answers} times with ${f.co.name}.`)
        : fit(`${v.rival.name} ranks number ${v.rival.rank} on ${w(v.rival.ais)} of six US AIs. We plan to study how.`),
      ko: f.co ? `${josa(f.co.name, '이가')} 앞에 있지만, 미국 AI가 ${josa(f.co.name, '을를')} 답할 때 ${f.kr_name}도 ${f.co.answers}번 함께 언급됐어요.`
        : `${josa(v.rival.name, '은는')} 미국 AI 6곳 중 ${v.rival.ais}곳에서 ${v.rival.rank}위입니다. 어떻게 올랐는지 살필 계획입니다.`,
      card: cardRivals(f),
    }));
  }
  if (v.naDom.length >= 2) {
    const l3 = andList(v.naDom.slice(0, 3).map((x) => dn(x.d)));
    opts.push(O('C', {
      next: 'C', label: '인용 도메인', tags: ['source_named'],
      en: fit(`Across US AI answers, ${l3} show up often. We plan to audit those first.`),
      ko: `미국 AI 답 전체에서 ${josa(koList(v.naDom.slice(0, 3).map((x) => x.d)), '이가')} 자주 인용됩니다. 그 도메인들부터 점검할 계획입니다.`,
      card: cardDom(v.naDom, f.na_ans, '북미 AI 6곳 합계'),
    }));
  }
  return { id: 'T1', buyer, options: withMistake(f, 1, opts, MIS.T1) };
}

const FALLBACK = (f, v) => O('F', {
  label: '측정된 사실만', tags: [],
  en: `We only measured AI visibility so far. We plan to bring sales data tomorrow.`,
  ko: `지금까지 측정한 건 AI 노출뿐입니다. 판매 자료는 내일 가져갈 계획입니다.`,
  card: `한국 ${f.kr_rank}위 · 미국 AI ${f.stamps}/6 (가중치 ${f.weight}%) · 판매 자료: [빈칸]`,
});

const missQuestion = (f, v) => {
  const m = v.missing;
  const en = (x) => aiEn(x.id);
  if (m.length >= 3) {
    return {
      en: fit(`If you're number ${f.kr_rank} in Korea${v.asEn} and on ${w(f.stamps)} US AIs, why do services like ${en(m[0])} and ${en(m[1])} still miss you?`,
        `If you're number ${f.kr_rank} in Korea, why do services like ${en(m[0])} and ${en(m[1])} still miss you?`,
        `Why do services like ${en(m[0])} and ${en(m[1])} still miss you?`),
      ko: `한국 ${v.krK}에 미국 AI ${f.stamps}곳에 나오는데 왜 ${m[0].ko}, ${m[1].ko} 같은 곳은 아직 빼놓죠?`,
    };
  }
  if (m.length === 2) {
    return {
      en: fit(`If you're number ${f.kr_rank} in Korea${v.asEn} and on ${w(f.stamps)} US AIs, why do ${en(m[0])} and ${en(m[1])} miss you?`,
        `If you're number ${f.kr_rank} in Korea, why do ${en(m[0])} and ${en(m[1])} miss you?`),
      ko: `한국 ${v.krK}에 미국 AI ${f.stamps}곳에 나오는데 왜 ${m[0].ko}, ${m[1].ko}만 빼놓죠?`,
    };
  }
  return {
    en: fit(`If you're number ${f.kr_rank} in Korea${v.asEn} and on ${w(f.stamps)} US AIs, why does ${en(m[0])} leave you out?`,
      `If you're number ${f.kr_rank} in Korea, why does ${en(m[0])} leave you out?`),
    ko: `한국 ${v.krK}에 미국 AI ${f.stamps}곳에 나오는데 왜 ${m[0].ko}만 빼놓죠?`,
  };
};

function rankOption(f, v, id, label) {
  return O(id, {
    label, tags: ['rank_cited'],
    en: f.stamps ? fit(`In Korea AI answers we're number ${f.kr_rank}${v.asEn}, and ${w(f.stamps)} of six US AIs already mention us.`, `In Korea AI answers we're number ${f.kr_rank}, and ${w(f.stamps)} of six US AIs already mention us.`)
      : fit(`In Korea AI answers we're number ${f.kr_rank}${v.asEn}. The US side is our gap, and we're measuring it.`, `In Korea AI answers we're number ${f.kr_rank}. The US side is our gap, and we're measuring it.`),
    ko: f.stamps ? `한국 AI 답에선 이미 ${v.krK}이고, 미국에서도 6곳 중 ${f.stamps}곳이 이미 저희를 언급하고 있습니다.` : `한국 AI 답에선 ${v.krK}입니다. 미국은 저희 빈칸이고, 그걸 측정하고 있습니다.`,
    card: cardRank(f, v),
  });
}

function t2(f, v, branch) {
  const rn = v.rname;
  let buyer;
  let opts = [];
  if (branch === 'A') {
    buyer = v.mode === 'gap'
      ? missQuestion(f, v)
      : v.mode === 'none'
        ? { en: fit(`If you're number ${f.kr_rank} in Korea${v.asEn}, why does no US AI name you?`, `If you're number ${f.kr_rank} in Korea, why does no US AI name you?`), ko: `한국 ${v.krK}인데 미국 AI는 왜 한 곳도 이름을 안 꺼내죠?` }
        : { en: `On all six US AIs at number ${f.na_rank} — what's holding you back?`, ko: `미국 AI 6곳 모두 나오는데 ${f.na_rank}위에 머무는 이유가 뭐죠?` };
    if (v.krDom.length >= 2 && v.naDom.length >= 2) {
      opts.push(O('A1', {
        label: '한·미 출처 차이', tags: ['source_named'],
        en: fit(`AI cites different sources by market — ${andList(v.krDom.slice(0, 2).map((x) => dn(x.d)))} in Korea, ${andList(v.naDom.slice(0, 2).map((x) => dn(x.d)))} here.`),
        ko: `시장마다 AI가 보는 출처가 다릅니다. 한국은 ${koList(v.krDom.slice(0, 2).map((x) => x.d))}, 미국은 ${josa(koList(v.naDom.slice(0, 2).map((x) => x.d)), '이가')} 많습니다.`,
        card: `${cardDom(v.krDom, f.kr_ans, '한국')} · ${cardDom(v.naDom, f.na_ans, '북미 6곳 합계')}`,
      }));
    }
    if (v.rival) {
      opts.push(O('A2', {
        label: '경쟁사 대비 현황', tags: ['rank_cited'],
        en: fit(`${v.rival.name} appears on ${w(v.rival.ais)} of six AIs. We're at ${w(f.stamps)} — we plan to audit the gaps.`, `${v.rival.name} appears on ${w(v.rival.ais)} of six AIs. We're at ${w(f.stamps)}.`),
        ko: `${josa(v.rival.name, '은는')} AI 6곳 중 ${v.rival.ais}곳에 나옵니다. 저희는 ${f.stamps}곳이고, 빈 곳을 점검할 계획입니다.`,
        card: `${cardRivals(f)} · ${f.brand} ${f.stamps}/6 (${f.weight}%)${v.missing.length ? ` · 미언급: ${v.missing.map((x) => `${x.ko}(${x.share}%)`).join(', ')}` : ''}`,
      }));
    }
  } else if (branch === 'B') {
    const rk = v.rival && v.rival.name === rn ? v.rival.rank : f.co?.rank ?? null;
    buyer = { en: fit(`Nice co-mentions, but ${rn} is already ahead${rk ? ` at number ${rk}` : ''}. Why give ${f.brand} shelf space?`, `Nice co-mentions, but ${rn} is ahead. Why give ${f.brand} shelf space?`),
      ko: `동반 언급은 좋은데 ${josa(rn, '이가')} 이미 앞서 있잖아요${rk ? `(${rk}위)` : ''}. 왜 ${f.kr_name}에 매대를 주죠?` };
    opts.push(rankOption(f, v, 'B1', '한국 순위·미국 사실'));
    if (v.naDom.length >= 2) {
      opts.push(O('B2', {
        label: '상위 도메인 점검 계획', tags: ['source_named'],
        en: fit(`Fair point. We plan to audit our coverage on top-cited US domains like ${dn(v.naDom[0].d)} and ${dn(v.naDom[1].d)}.`),
        ko: `맞는 지적입니다. 미국 AI가 많이 인용하는 ${v.naDom[0].d}·${v.naDom[1].d} 노출부터 점검할 계획입니다.`,
        card: `${cardDom(v.naDom.slice(0, 2), f.na_ans, '북미 6곳 합계')} · 자사 게재 확인 예정`,
      }));
    }
  } else if (branch === 'M') {
    buyer = MIS.T1.buyer;
    opts.push(rankOption(f, v, 'R1', '측정 순위부터 제시'));
    if (v.naDom.length >= 2) {
      opts.push(O('R2', {
        label: '인용 도메인 제시', tags: ['source_named'],
        en: fit(`Fair point. We plan to audit our coverage on top-cited US domains like ${dn(v.naDom[0].d)} and ${dn(v.naDom[1].d)}.`),
        ko: `맞는 지적입니다. 미국 AI가 많이 인용하는 ${v.naDom[0].d}·${v.naDom[1].d} 노출부터 점검할 계획입니다.`,
        card: `${cardDom(v.naDom.slice(0, 2), f.na_ans, '북미 6곳 합계')} · 자사 게재 확인 예정`,
      }));
    }
  } else {
    const d1 = v.naDom[0];
    const d2 = v.naDom[1];
    buyer = { en: fit(`Hold on — is ${f.brand} actually on those ${dn(d1.d)} or ${dn(d2.d)} pages right now?`), ko: `잠깐 — 그 ${josa(d1.d, '이나')} ${d2.d} 페이지에 지금 ${f.kr_name}, 들어가 있긴 해요?` };
    opts.push(O('C1', {
      label: '정직 인정 + 확인 예정', tags: ['source_named'],
      en: fit(`To be straight, our data shows which domains AI cites, not our listing. We plan to verify today.`),
      ko: `솔직히 AI가 인용한 도메인만 측정되고 자사 게재 여부는 모릅니다. 오늘 직접 확인할 계획입니다.`,
      card: `GenRank 범위: 카테고리 인용 도메인만 측정 (${d1.d} ${d1.n}/${f.na_ans ?? '-'}, ${d2.d} ${d2.n}/${f.na_ans ?? '-'}) · 자사 게재 확인 필요`,
    }));
    opts.push(O('C2', {
      label: '정직 인정 + 사실 병행', tags: ['rank_cited', 'source_named'],
      en: f.stamps ? fit(`We'll verify those pages before claiming it. Separately, ${w(f.stamps)} of six US AIs mention ${f.brand} today.`, `We'll verify those pages before claiming it. Separately, ${w(f.stamps)} of six US AIs mention us today.`)
        : fit(`We'll verify those pages before claiming it. Separately, we're number ${f.kr_rank}${v.asEn} in Korea AI answers.`, `We'll verify those pages before claiming it. Separately, we're number ${f.kr_rank} in Korea AI answers.`),
      ko: f.stamps ? `게재 여부는 확인 후 말씀드리겠습니다. 그와 별개로 미국 AI ${f.stamps}곳은 이미 ${josa(f.kr_name, '을를')} 언급하고 있습니다.` : `게재 여부는 확인 후 말씀드리겠습니다. 그와 별개로 한국 AI 답에서는 ${v.krK}입니다.`,
      card: `자사 게재 확인 예정 · 실측: ${cardRank(f, v)}`,
    }));
  }
  if (opts.length < 2) opts.push(FALLBACK(f, v));
  return { id: `T2_${branch}`, buyer, options: withMistake(f, 2, opts, MIS.T2) };
}

function t3(f, v, cold) {
  const buyer = cold
    ? MIS.T2.buyer
    : { en: `Alright, you know your numbers. Send a one-page note for my team. What goes on top?`, ko: `좋아요, 숫자는 알고 있네요. 팀에 돌릴 한 장 요약 보내줘요. 맨 위에 뭘 올릴 건가요?` };
  const opts = [];
  if (v.naDom.length >= 2) {
    opts.push(O('T3_1', {
      label: '격차 요약 + 점검 도메인 + 샘플', tags: ['rank_cited', 'source_named', 'next_step_locked'],
      en: fit(`Our Korea number ${f.kr_rank}${v.asEn} versus US ${v.naPhraseEn} snapshot, the domains we're checking, and a sample sheet.`, `Our Korea number ${f.kr_rank} versus US ${v.naPhraseEn} snapshot, the domains we're checking, and a sample sheet.`, `Our Korea number ${f.kr_rank} versus US snapshot, the domains we're checking, and a sample sheet.`),
      ko: `한국 ${v.krK} 대 미국 ${f.na_rank != null ? `${f.na_rank}위` : '미등재'} 요약, 확인할 미국 도메인 목록, 그리고 샘플 안내를 올리겠습니다.`,
      card: `한국 ${v.krK}/${f.kr_total ?? '-'} · 미국 ${f.na_rank != null ? `${f.na_rank}위/${f.na_total}` : `미등재/${f.na_total}`} (${f.stamps}/6) · 확인 대상: ${v.naDom.slice(0, 3).map((x) => x.d).join(', ')}`,
    }));
  } else {
    opts.push(O('T3_1', {
      label: '격차 요약 + 샘플', tags: ['rank_cited', 'next_step_locked'],
      en: fit(`Our Korea number ${f.kr_rank}${v.asEn} versus US snapshot and a sample sheet.`, `Our Korea number ${f.kr_rank} versus US snapshot and a sample sheet.`),
      ko: `한국 ${v.krK} 대 미국 요약과 샘플 안내를 올리겠습니다.`,
      card: cardRank(f, v),
    }));
  }
  if (v.rname) {
    opts.push(O('T3_2', {
      label: '경쟁사 비교 + 미팅 안건', tags: ['rank_cited', 'next_step_locked'],
      en: fit(`Our side-by-side GenRank snapshot with ${v.rname}${f.co ? ` — ${w(f.co.answers)} co-mentions —` : ''} plus tomorrow's meeting agenda.`, `Our side-by-side GenRank snapshot with ${v.rname} plus tomorrow's meeting agenda.`),
      ko: `${josa(v.rname, '와과')}의 GenRank 비교표${f.co ? `(동반 언급 ${f.co.answers}회)` : ''}와 내일 미팅 안건을 올리겠습니다.`,
      card: `${f.brand} (${f.na_rank != null ? `미국 ${f.na_rank}위` : '미국 미등재'}, ${f.stamps}/6) vs ${cardRivals(f)} · 미팅 안건`,
    }));
  }
  opts.push(O('T3_3', {
    label: '원문 링크 + 단가·MOQ', tags: ['next_step_locked'],
    en: fit(`Direct GenRank links so your team can verify every number, along with pricing and MOQ.`),
    ko: `팀에서 숫자를 직접 검증하실 수 있게 GenRank 원문 링크와 단가·MOQ를 보내겠습니다.`,
    card: `${genrankCategory('ko', f.key).replace('https://www.', '')} · ${genrankCategory('en', f.key).replace('https://www.', '')} · [단가/MOQ]`,
  }));
  return { id: cold ? 'T3_cold' : 'T3', buyer, options: withMistake(f, 3, opts, MIS.T3) };
}

export function callTurn(f, picks = []) {
  const v = V(f);
  if (picks.length === 0) return t1(f, v);
  if (picks.length === 1) {
    const first = t1(f, v).options.find((o) => o.id === picks[0]);
    return t2(f, v, first.next);
  }
  if (picks.length === 2) return t3(f, v, picks[1] === MIS.T2.id);
  return null;
}

export function callPath(f, picks) {
  const turns = [];
  const chosen = [];
  for (let i = 0; i < 3; i++) {
    const t = callTurn(f, chosen);
    const id = picks?.[i] ?? t.options.find((x) => !isMistake(x)).id;
    const o = t.options.find((x) => x.id === id);
    turns.push({ turn: t, pick: o });
    chosen.push(id);
  }
  return { turns, picks: chosen };
}

const CHECKS = (f, v) => ({
  rank_cited: {
    label: '순위·AI 언급 현황', miss: `순위와 AI별 언급 현황을 한 번도 짚지 않았습니다. 말에 한국 ${f.kr_rank}위, 미국 AI ${f.stamps}/6을 넣어 보세요.`,
  },
  source_named: {
    label: 'AI 인용 출처', miss: `AI가 인용하는 출처를 짚지 않았습니다.${v.naDom.length ? ` 측정된 상위 인용 도메인: ${v.naDom.slice(0, 3).map((x) => x.d).join(', ')}.` : ''}`,
  },
  next_step_locked: {
    label: '다음 약속', miss: '다음 약속(샘플·미팅 안건·원문 링크)을 잡지 않았습니다. 바이어가 통화 뒤 할 일을 하나 쥐여 주세요.',
  },
});

function mailBullets(f, v, ids) {
  const [, t2id, t3id] = ids;
  const cat = f.name_en;
  const lines = [];
  lines.push(`- Korea AI Rank: #${f.kr_rank}${f.kr_total ? ` of ${f.kr_total}` : ''} in ${cat}${v.prod ? (/[가-힣]/.test(v.prod) ? ', measured with our top-ranked product' : `, measured as ${v.prod}`) : ''} (GenRank.com, week of ${f.kr_week}).`);
  lines.push(f.na_rank != null
    ? `- North America AI Rank: #${f.na_rank} of ${f.na_total} in ${cat} (GenRank.com, ${monthEn(f.na_week)} edition).`
    : `- North America AI Rank: not among the ${f.na_total} brands and products measured in ${cat} (GenRank.com, ${monthEn(f.na_week)} edition).`);
  const hit = f.ai.filter((x) => x.m > 0).map((x) => `${aiEn(x.id, x.ko)} ${x.m}/${x.t}`);
  const miss = v.missing.map((x) => `${aiEn(x.id, x.ko)} (${x.t ? `${x.m}/${x.t}, ` : ''}${x.share}% weight)`);
  lines.push(`- US AI Coverage: mentioned by ${f.stamps} of 6 scored AI services (${f.weight}% weighted coverage${hit.length ? ` — ${hit.join(', ')}` : ''}).${v.none ? ' Not mentioned by any of the 6 AI services in the measured answers.' : miss.length ? ` Not yet mentioned by ${andList(miss)}.` : ''}`);
  const d = v.naDom;
  const building = f.stamps > 0 ? `while building on our current ${f.stamps} of 6 US AI mentions` : `as we prepare to establish our first US AI mentions`;
  const dyn = {
    A1: () => `- Source comparison: In Korea${f.kr_ans ? ` (${f.kr_ans} answers)` : ''}, AI cited ${andList(v.krDom.slice(0, 3).map((x) => `${x.d} (${x.n})`))}. Across all 6 US AI services${f.na_ans ? ` (${f.na_ans} answers)` : ''}, ${d[0].d} appeared in ${d[0].n} answers and ${d[1].d} in ${d[1].n}. We plan to review our US source presence next.`,
    A2: () => `- Peer snapshot: ${andList(f.rivals.map((r) => `${r.name} (#${r.rank}, ${r.ais} of 6 AI services)`))} rank${f.rivals.length === 1 ? 's' : ''} ahead in North America. ${f.stamps > 0 ? `${f.brand} is mentioned by ${f.stamps} of 6 (${f.weight}% weighted coverage).` : `${f.brand} is not yet mentioned by any of the 6 AI services.`}`,
    B1: () => (f.co ? `- Peer snapshot: ${f.brand} was co-mentioned ${f.co.answers} times${f.co.weeks ? ` in ${f.co.weeks} weeks` : ''} in US AI answers about ${f.co.name}${f.co.rank ? ` (#${f.co.rank})` : ''}, alongside a #${f.kr_rank} rank in Korea.` : `- Position: #${f.kr_rank} in Korea AI answers; ${f.stamps > 0 ? `${f.stamps} of 6 US AI services mention ${f.brand}` : `no US AI service mentions ${f.brand} yet`}.`),
    B2: () => `- Next focus: Across all 6 US AI services${f.na_ans ? ` (${f.na_ans} answers)` : ''}, ${d[0].d} (${d[0].n}) and ${d[1].d} (${d[1].n}) are among the top cited domains. We plan to check our coverage there and prepare editorial outreach.`,
    R1: () => `- Position: #${f.kr_rank} in Korea AI answers; ${f.stamps > 0 ? `${f.stamps} of 6 US AI services mention ${f.brand}` : `no US AI service mentions ${f.brand} yet`}.`,
    R2: () => `- Next focus: Across all 6 US AI services${f.na_ans ? ` (${f.na_ans} answers)` : ''}, ${d[0].d} (${d[0].n}) and ${d[1].d} (${d[1].n}) are among the top cited domains. We plan to check our coverage there and prepare editorial outreach.`,
    C1: () => `- Source transparency: GenRank tracks which domains all 6 US AI services cite for the category (including ${d[0].d} in ${d[0].n}${f.na_ans ? ` of ${f.na_ans}` : ''} answers and ${d[1].d} in ${d[1].n}), not whether ${f.brand} is listed inside each page. We plan to verify placement and share product details for future updates.`,
    C2: () => `- Source transparency: We plan to verify our exact listing on top-cited domains (${d[0].d}, ${d[1].d}) ${building}.`,
    F: () => '',
    X2: () => '',
  };
  const b = dyn[t2id]?.();
  if (b) lines.push(b);
  if (f.word?.q && f.word.asked[0]) lines.push(`- Quick check for your team: ask an AI "${f.word.q.text}" ${f.word.asked[0]} of ${f.word.asked[1]} services named ${f.brand} (GenRank.com, ${monthEn(f.na_week)} edition).`);
  lines.push({
    T3_1: () => `- Next step: Sharing our sample sheet${v.naDom.length >= 2 ? ' and the top US cited domains we plan to review' : ''} ahead of the call.`,
    T3_2: () => `- Next step: Reviewing the ${f.brand} vs. ${v.rname} visibility snapshot${f.co ? ` (including ${f.co.answers} co-mentions${f.co.weeks ? ` in ${f.co.weeks} weeks` : ''})` : ''} during our meeting.`,
    T3_3: () => '- Next step: Please review the direct GenRank links below; we will walk through pricing and MOQ live.',
    X3: () => '- Next step: We will send our general brand deck; the meeting agenda and samples are still to be confirmed.',
  }[t3id]());
  return lines;
}

export function tradeFact(f) {
  const t = f.trade;
  if (!t) return null;
  return `${t.group}${/\)$/.test(t.group) ? ` · HS ${hsLabel(t.hs)}` : ` 품목(HS ${hsLabel(t.hs)})`} ${t.year}년 한국 대미 수출 ${usd(t.value)} · 한국 AI 상위 브랜드 ${t.nb}곳 중 미국 AI 목록에서 이름을 찾지 못한 곳 ${t.nn}곳 (브랜드 이름으로 묶어 센 값, UN Comtrade와 GenRank 미국 측정을 엮음, 품목 전체 수출액이며 브랜드 수출액이 아님)`;
}

export function callEnd(f, picks, extra = {}) {
  const v = V(f);
  const path = callPath(f, picks);
  const tags = new Set(path.turns.flatMap((x) => x.pick.tags));
  const checks = CHECKS(f, v);
  const result = ['rank_cited', 'source_named', 'next_step_locked'].map((t) => ({ tag: t, ok: tags.has(t), label: checks[t].label, miss: checks[t].miss }));
  const log = path.turns.flatMap((x) => [
    { who: 'buyer', en: x.turn.buyer.en, ko: x.turn.buyer.ko },
    { who: 'me', en: x.pick.en, ko: x.pick.ko },
  ]);
  const coaching = path.turns.map((x, i) => (x.pick.mistake ? MIS[`T${i + 1}`].coach : null)).filter(Boolean);
  const confirmed = extra.answer && extra.confirm ? confirmLines(extra.answer, extra.confirm) : [];
  const mail = [
    `Subject: ${f.brand} — Pre-meeting AI visibility summary (GenRank.com)`,
    '',
    'Hi [Buyer Name],',
    '',
    'Thank you for the quick call ahead of our meeting on [Meeting Date/Time]. Here is the one-page summary using measured GenRank.com data:',
    '',
    ...mailBullets(f, v, path.picks),
    ...(confirmed.length ? ['', ...confirmed] : []),
    '',
    'Commercial details (to be confirmed during our call):',
    '- Hero SKUs & samples: [SKU list]',
    '- Wholesale pricing / MOQ / lead time: [Pricing / MOQ / Lead time]',
    '',
    'Direct source links for your team:',
    `- Korea ${f.name_en} ranking: ${genrankCategory('ko', f.key)}`,
    `- North America ${f.name_en} ranking: ${genrankCategory('en', f.key)}`,
    '',
    'Best regards,',
    '[Your Name] / [Company] / [Email]',
  ].join('\n');
  return { path, log, result, coaching, trade: tradeFact(f), mail, tags: [...tags] };
}

const THOUGHT = {
  '111': '숫자를 아네. 출처까지 짚고 내일 일정도 잡았으니, 샘플부터 보자.',
  '110': '숫자랑 출처는 맞는데, 그래서 내일 뭘 보여 준다는 거지?',
  '101': '순위도 알고 약속도 잡았는데, 이 숫자를 어디서 가져왔는지는 못 들었네.',
  '011': '출처는 짚고 약속도 잡았는데, 정작 순위는 한 번도 안 나왔네.',
  '100': '순위는 말했는데, 어디서 나온 숫자인지도, 내일 뭘 보내는지도 없네.',
  '010': '출처는 맞게 짚었는데, 순위도 내일 약속도 없네.',
  '001': '내일 약속은 잡았는데, 믿고 볼 숫자가 하나도 없네.',
  '000': '말은 잘하는데, 숫자도 출처도 내일 약속도 없네. 뭘 보고 판단하지?',
};

export function thoughtLine(f, e) {
  const tags = new Set(e.tags);
  const key = ['rank_cited', 'source_named', 'next_step_locked'].map((t) => (tags.has(t) ? '1' : '0')).join('');
  const line = THOUGHT[key];
  return e.coaching.length ? `${line} 답 하나는 좀 아쉬웠고.` : line;
}

const MAIL_URL_MAX = 1800;

export function mailtoOf(mail, max = MAIL_URL_MAX) {
  const lines = String(mail).split('\n');
  const subject = lines[0].replace(/^Subject:\s*/, '');
  const body = lines.slice(2);
  const make = (arr) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(arr.join('\r\n'))}`;
  let href = make(body);
  if (href.length <= max) return { href, cut: false };
  const note = ['', '[Draft shortened here. The full text is in the app: use Copy and paste it.]'];
  let keep = body.length;
  while (keep > 1) {
    keep -= 1;
    href = make([...body.slice(0, keep), ...note]);
    if (href.length <= max) break;
  }
  return { href, cut: true };
}

export function summaryLine(f) {
  const prod = rankedAs(f);
  const na = f.na_rank != null ? `북미 ${f.na_rank}위/${f.na_total}` : `북미 목록 ${f.na_total}개에 이름 없음${f.other ? `(${f.other.name_ko} 목록에는 ${f.other.rank}위 ${esc(f.other.name)})` : ''}`;
  return `<b>${esc(f.brand)}</b> ${esc(f.name_ko)} · 한국 AI ${f.kr_rank}위${prod ? `(${esc(prod)})` : ''} · ${na} · 입국 도장 ${f.stamps}/6 · 가중치 ${f.weight}% · 측정 ${esc(formatMonthEdition(f.na_week))}·${esc(formatWeek(f.kr_week))} · <a href="${genrankCategory('en', f.key)}" target="_blank" rel="noopener">GenRank 원문</a>${f.word ? `<br>${esc(wordLine(f.word))} ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 답변`)}` : ''}`;
}

const numLink = (url, html) => `<a class="num" href="${url}" target="_blank" rel="noopener">${html}</a>`;

export function factLine(f) {
  const w = f.word;
  const t = w ? w.asked[1] + w.plain[1] : 0;
  const na = f.na_rank != null ? `북미 ${numLink(genrankCategory('en', f.key), `${f.na_rank}위`)}` : '북미 목록에 없음';
  return `한국 AI ${numLink(genrankCategory('ko', f.key), `<b>${f.kr_rank}위</b>`)} ${srcLink(genrankCategory('ko', f.key), `한국 ${f.name_ko} 순위`, 'GenRank 원문')}, ${na} ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 순위`, 'GenRank 원문')}.${t ? ` 미국 AI 답 ${t}편 중 ${numLink(genrankCategory('en', f.key), `<b>${w.asked[0] + w.plain[0]}편</b>`)}에 나옵니다 ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 답변`, 'GenRank 원문')}.` : ` 미국 AI 6곳 중 ${f.stamps}곳이 이름을 댑니다.`}`;
}

export function readLog(f, a, c) {
  if (!a) return [];
  const me = c?.status === 'fix' && c.fix ? { en: c.fix, ko: '이렇게 고쳐 달라고 적음' } : a.mode === 'named' ? { en: 'Yes, that is right.', ko: '맞다고 확인' } : { en: 'Right, our name is not in it.', ko: '이름이 없는 게 맞다고 확인' };
  return [{ who: 'buyer', en: buyerSpeech(a), ko: a.mode === 'named' ? `${a.ai}에 「${a.q}」를 물었더니 위처럼 답했다며 맞는지 묻습니다. (AI 답변 원문 발췌)` : `${a.ai}의 같은 품목 질문 답을 읽어 주며 이 답에 이름이 없다고 짚습니다. (AI 답변 원문 발췌)` }, { who: 'me', ...me }];
}

const logOl = (log) => `<ol class="call-log">${log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('')}</ol>`;

export function exampleHtml(f, a, picks) {
  const c = a ? { status: 'ok' } : null;
  const e = callEnd(f, picks, { answer: a, confirm: c });
  const log = [...e.log.slice(0, 2), ...readLog(f, a, c), ...e.log.slice(2)];
  return `<details class="call-example"><summary>예시 통화 결과 보기 <small>${esc(f.brand)} · 예시입니다, 내 통화 결과가 아닙니다</small></summary>
  <div class="call-ex-body"><p class="call-tag">예시 · 저장된 GenRank 측정값과 답변 원문으로 미리 만든 한 편 · 내 선택이 아닙니다</p>
  <h3 class="call-h">통화 기록</h3>${logOl(log)}
  <h3 class="call-h">짚은 것·빠뜨린 것</h3>
  <ul class="call-check">${e.result.map((r) => `<li class="${r.ok ? 'ok' : 'no'}"><b>${r.ok ? '짚음' : '빠뜨림'}</b> ${esc(r.label)}${r.ok ? '' : `<small>${esc(r.miss)}</small>`}</li>`).join('')}</ul>
  <p class="call-thought"><b>바이어 속마음 한 줄</b> <span>${esc(thoughtLine(f, e))}</span> <small>모의 메모: 고른 답에서 규칙으로 만든 문장입니다</small></p>
  <h3 class="call-h">후속 영문 메일 완성본</h3>
  <pre class="call-mail" lang="en">${esc(e.mail)}</pre></div></details>`;
}

export const BUYER = { name: 'Mock Buyer', role: 'U.S. Retail Buyer', tag: 'Practice · Simulated US Retail Buyer · Powered by GenRank measured data' };

export function openingLine(f) {
  const t = callTurn(f, []);
  const u = f.uniq;
  const cap2 = u ? `<p class="call-src">근거: 한국 AI 10위 안이고 북미 15위 밖인 브랜드 ${u.total}곳 중 ${u.unlisted}곳은 북미 순위 ${u.lists}개 품목에서 이름을 찾지 못함(있음 ${u.listed}, 판정 불가 ${u.unsure}) · <a href="${BRAND_CHECK_URL}" target="_blank" rel="noopener">대조표</a> · <a href="${genrankCategory('en', f.key)}" target="_blank" rel="noopener">GenRank 북미 원문</a> · <a href="${genrankCategory('ko', f.key)}" target="_blank" rel="noopener">한국 원문</a></p>` : '';
  return `<blockquote class="call-open"><p lang="en">${esc(t.buyer.en)}</p><p>${esc(t.buyer.ko)}</p></blockquote>${cap2}`;
}

export function transcriptHtml(f) {
  const e = callEnd(f);
  return `<ol class="call-log">${e.log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('')}</ol>
    <pre class="call-mail" lang="en">${esc(e.mail)}</pre>`;
}

export function callCard(f, { base = '', brands = null, midHtml = '', exampleHtml: ex = '' } = {}) {
  const sel = brands
    ? `<label class="call-pick">다른 브랜드로 받기 <select data-call-brand aria-label="전화받을 브랜드">${brands.map((b) => `<option value="${esc(b.key)}|${esc(b.brand)}"${b.key === f.key && b.brand === f.brand ? ' selected' : ''}>${esc(b.brand)} · ${esc(b.name_ko)}</option>`).join('')}</select></label>`
    : '';
  return `<section class="call" data-call data-key="${esc(f.key)}" data-brand="${esc(f.brand)}" data-base="${esc(base)}" aria-label="바이어 모의 전화">
  <div class="call-ring">
    <span class="call-avatar" aria-hidden="true">B</span>
    <p class="call-who"><b>${BUYER.name}</b><small>${BUYER.role} · <i>Incoming call</i></small></p>
    <button type="button" class="call-accept" data-call-start>받기</button>
  </div>
  <div data-call-open>${openingLine(f)}</div>
  <p class="call-micnote">마이크는 조용한 시간을 재는 데만 씁니다. 허용하지 않으면 「말 시작」 버튼으로 잽니다.</p>
  <div class="call-live" data-call-live aria-live="polite" hidden></div>
  ${midHtml}
  <p class="call-note">${BUYER.tag}. 미팅 전날 바이어 전화 한 통을 받아 서너 개 질문에 답해 연습합니다.</p>
  ${sel}
  <p class="call-sum" data-call-sum>${summaryLine(f)}</p>
  <details class="call-script"><summary>통화 대본 보기 <small>${esc(f.brand)} · 선택지를 첫 번째로 고른 한 편</small></summary><div data-call-script>${transcriptHtml(f)}</div></details>
  ${ex}
</section>`;
}
