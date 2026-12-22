import { genrankCategory, formatMonthEdition, formatWeek } from './labels.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const AI_EN = {
  'serpapi/google-ai-overview': 'Google AI Overviews',
  'serpapi/google-ai-mode': 'Google AI Mode',
  'serpapi/bing-copilot': 'Microsoft Copilot',
  'openai/gpt-6-luna': 'ChatGPT',
};
const aiEn = (id, fallback) => AI_EN[id] || (/claude/i.test(id) ? 'Claude' : /gemini/i.test(id) ? 'Gemini' : fallback || id);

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

const andList = (a) => (a.length <= 1 ? a.join('') : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);
const koList = (a) => a.join('·');
const words = (t) => String(t).trim().split(/\s+/).length;
const fit = (...c) => c.filter(Boolean).find((t) => words(t) <= 20) || c.filter(Boolean).at(-1);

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
    name: r.name, rank: r.rank, ais: r.cells.filter((x) => x.mentions > 0).length, m: r.total.mentions, t: r.total.trials,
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
  return { missing, none, mode, rival, rname, cat, naDom, krDom, edKo, wkKo, naPhraseEn };
};

const O = (id, o) => ({ id, tags: [], ...o });

function cardRank(f, v) {
  const out = [];
  if (v.mode === 'gap') out.push(`${v.missing[0].ko} ${v.missing[0].m}/${v.missing[0].t} (비중 ${v.missing[0].share}%)`);
  out.push(`미국 AI ${f.stamps}/6 (가중치 ${f.weight}%)`);
  out.push(f.na_rank != null ? `미국 ${f.na_rank}위 / ${f.na_total}개 (${v.edKo})` : `미국 측정 목록 ${f.na_total}개 안에 이름 없음 (${v.edKo})`);
  out.push(f.kr_total ? `한국 ${f.kr_rank}위 / ${f.kr_total}개 (${v.wkKo})` : `한국 ${f.kr_rank}위 (${v.wkKo})`);
  return out.join(' · ');
}
const cardDom = (list, n, label) => `${label}${n ? `(${n}답)` : ''}: ${list.slice(0, 3).map((x) => `${x.d} ${x.n}회`).join(' · ')}`;
const cardRivals = (f) => [
  ...f.rivals.map((r) => `${r.name} ${r.rank}위 (AI ${r.ais}/6 · ${r.m}/${r.t})`),
  ...(f.co ? [`${f.co.name} 동반 언급 ${f.co.answers}회${f.co.weeks ? ` (최근 ${f.co.weeks}주)` : ''}`] : []),
].join(' · ');

function t1(f, v) {
  const gap = v.missing[0];
  const buyer =
    v.mode === 'gap'
      ? { en: fit(`Quick question before tomorrow. I checked ${aiEn(gap.id)} for ${v.cat} — ${f.brand} didn't show up. Why?`, `I checked ${aiEn(gap.id)} for ${v.cat} — ${f.brand} didn't show up. Why?`),
          ko: `내일 미팅 전에 하나만요. ${gap.ko}에서 ${f.name_ko} 찾아봤는데 ${f.kr_name}, 안 나오던데요. 왜죠?` }
      : v.mode === 'none'
        ? { en: fit(`I checked US AI answers for ${v.cat} and ${f.brand} isn't listed yet. Why bring you in?`, `${f.brand} isn't in US AI answers for ${v.cat} yet. Why bring you in?`),
            ko: `미국 AI 답에서 ${f.name_ko} 찾아봤는데 ${f.kr_name}, 아직 안 나오네요. 왜 들여와야 하죠?` }
        : { en: `You're on all six US AIs, but only at number ${f.na_rank}. What's the plan?`,
            ko: `미국 AI 6곳 모두에 나오는데 ${f.na_rank}위뿐이네요. 계획이 뭐죠?` };
  const opts = [];
  opts.push(O('A', {
    next: 'A', label: '순위·커버리지', tags: ['rank_cited'],
    en: v.mode === 'gap' ? fit(`Fair catch — that's our gap. Still, ${w(f.stamps)} of six US AI services already mention us.`)
      : v.mode === 'none' ? fit(`Fair — we're not listed yet. In Korea AI answers we're already number ${f.kr_rank}.`)
        : fit(`Fair. We're on all six, and we want to climb from number ${f.na_rank}.`),
    ko: v.mode === 'gap' ? `정확히 보셨어요. 그게 딱 저희 빈칸입니다. 대신 미국 AI 6곳 중 ${f.stamps}곳엔 이미 언급됩니다.`
      : v.mode === 'none' ? `맞습니다, 아직 목록에 없어요. 대신 한국 AI 답에서는 이미 ${f.kr_rank}위입니다.`
        : `맞습니다. 6곳 모두 나오고, ${f.na_rank}위에서 올라가고 싶습니다.`,
    card: cardRank(f, v),
  }));
  if (v.rname && (f.co || v.rival)) {
    opts.push(O('B', {
      next: 'B', label: '한국 경쟁사·동반 언급', tags: ['rank_cited'],
      en: f.co ? fit(`${f.co.name} sits ahead, yet US AI co-mentioned ${f.brand} ${f.co.answers} times with ${f.co.name}.`, `Yet US AI co-mentioned ${f.brand} ${f.co.answers} times with ${f.co.name}.`)
        : fit(`${v.rival.name} ranks number ${v.rival.rank} on ${w(v.rival.ais)} of six US AIs. We plan to study how.`),
      ko: f.co ? `${f.co.name}가 앞에 있지만, 미국 AI가 ${f.co.name}를 답할 때 ${f.kr_name}도 ${f.co.answers}번 함께 언급됐어요.`
        : `${v.rival.name}는 미국 AI 6곳 중 ${v.rival.ais}곳에서 ${v.rival.rank}위입니다. 어떻게 올랐는지 살필 계획입니다.`,
      card: cardRivals(f),
    }));
  }
  if (v.naDom.length >= 2) {
    const l3 = andList(v.naDom.slice(0, 3).map((x) => dn(x.d)));
    opts.push(O('C', {
      next: 'C', label: '인용 도메인', tags: ['source_named'],
      en: fit(`Across US AI answers, ${l3} show up often. We plan to audit those first.`),
      ko: `미국 AI 답 전체에서 ${koList(v.naDom.slice(0, 3).map((x) => x.d))}가 자주 인용됩니다. 그 도메인들부터 점검할 계획입니다.`,
      card: cardDom(v.naDom, f.na_ans, '북미 AI 6곳 합계'),
    }));
  }
  return { id: 'T1', buyer, options: opts };
}

const FALLBACK = (f, v) => O('F', {
  label: '측정된 사실만', tags: [],
  en: `We only measured AI visibility so far. We plan to bring sales data tomorrow.`,
  ko: `지금까지 측정한 건 AI 노출뿐입니다. 판매 자료는 내일 가져갈 계획입니다.`,
  card: `한국 ${f.kr_rank}위 · 미국 AI ${f.stamps}/6 (가중치 ${f.weight}%) · 판매 자료: [빈칸]`,
});

function t2(f, v, branch) {
  const rn = v.rname;
  let buyer;
  let opts = [];
  if (branch === 'A') {
    const miss2 = andList(v.missing.slice(0, 2).map((x) => aiEn(x.id)));
    buyer = v.mode === 'gap'
      ? { en: fit(`If you're number ${f.kr_rank} in Korea and on ${w(f.stamps)} US AIs, why do ${miss2} miss you?`, `If you're number ${f.kr_rank} in Korea, why do ${miss2} miss you?`),
          ko: `한국 ${f.kr_rank}위에 미국 AI ${f.stamps}곳에 나오는데 왜 ${koList(v.missing.slice(0, 2).map((x) => x.ko))}만 빼놓죠?` }
      : v.mode === 'none'
        ? { en: `If you're number ${f.kr_rank} in Korea, why does no US AI name you?`, ko: `한국 ${f.kr_rank}위인데 미국 AI는 왜 한 곳도 이름을 안 꺼내죠?` }
        : { en: `On all six US AIs at number ${f.na_rank} — what's holding you back?`, ko: `미국 AI 6곳 모두 나오는데 ${f.na_rank}위에 머무는 이유가 뭐죠?` };
    if (v.krDom.length >= 2 && v.naDom.length >= 2) {
      opts.push(O('A1', {
        label: '한·미 출처 차이', tags: ['source_named'],
        en: fit(`AI cites different sources by market — ${andList(v.krDom.slice(0, 2).map((x) => dn(x.d)))} in Korea, ${andList(v.naDom.slice(0, 2).map((x) => dn(x.d)))} here.`),
        ko: `시장마다 AI가 보는 출처가 다릅니다. 한국은 ${koList(v.krDom.slice(0, 2).map((x) => x.d))}, 미국은 ${koList(v.naDom.slice(0, 2).map((x) => x.d))}가 많습니다.`,
        card: `${cardDom(v.krDom, f.kr_ans, '한국')} · ${cardDom(v.naDom, f.na_ans, '북미 6곳 합계')}`,
      }));
    }
    if (v.rival) {
      opts.push(O('A2', {
        label: '경쟁사 대비 현황', tags: ['rank_cited'],
        en: fit(`${v.rival.name} appears on ${w(v.rival.ais)} of six AIs. We're at ${w(f.stamps)} — we plan to audit the gaps.`, `${v.rival.name} appears on ${w(v.rival.ais)} of six AIs. We're at ${w(f.stamps)}.`),
        ko: `${v.rival.name}는 AI 6곳 중 ${v.rival.ais}곳에 나옵니다. 저희는 ${f.stamps}곳이고, 빈 곳을 점검할 계획입니다.`,
        card: `${cardRivals(f)} · ${f.brand} ${f.stamps}/6 (${f.weight}%)${v.missing.length ? ` · 미언급: ${v.missing.map((x) => `${x.ko}(${x.share}%)`).join(', ')}` : ''}`,
      }));
    }
  } else if (branch === 'B') {
    const rk = v.rival && v.rival.name === rn ? v.rival.rank : f.co?.rank ?? null;
    buyer = { en: fit(`Nice co-mentions, but ${rn} is already ahead${rk ? ` at number ${rk}` : ''}. Why give ${f.brand} shelf space?`, `Nice co-mentions, but ${rn} is ahead. Why give ${f.brand} shelf space?`),
      ko: `동반 언급은 좋은데 ${rn}가 이미 앞서 있잖아요${rk ? `(${rk}위)` : ''}. 왜 ${f.kr_name}에 매대를 주죠?` };
    opts.push(O('B1', {
      label: '한국 순위·미국 사실', tags: ['rank_cited'],
      en: f.stamps ? fit(`In Korea AI answers we're number ${f.kr_rank}, and ${w(f.stamps)} of six US AIs already mention us.`)
        : fit(`In Korea AI answers we're number ${f.kr_rank}. The US side is our gap, and we're measuring it.`),
      ko: f.stamps ? `한국 AI 답에선 이미 ${f.kr_rank}위이고, 미국에서도 6곳 중 ${f.stamps}곳이 이미 저희를 언급하고 있습니다.` : `한국 AI 답에선 ${f.kr_rank}위입니다. 미국은 저희 빈칸이고, 그걸 측정하고 있습니다.`,
      card: cardRank(f, v),
    }));
    if (v.naDom.length >= 2) {
      opts.push(O('B2', {
        label: '상위 도메인 점검 계획', tags: ['source_named'],
        en: fit(`Fair point. We plan to audit our coverage on top-cited US domains like ${dn(v.naDom[0].d)} and ${dn(v.naDom[1].d)}.`),
        ko: `맞는 지적입니다. 미국 AI가 많이 인용하는 ${v.naDom[0].d}·${v.naDom[1].d} 노출부터 점검할 계획입니다.`,
        card: `${cardDom(v.naDom.slice(0, 2), f.na_ans, '북미 6곳 합계')} · 자사 게재 확인 예정`,
      }));
    }
  } else {
    const d1 = v.naDom[0];
    const d2 = v.naDom[1];
    buyer = { en: fit(`Hold on — is ${f.brand} actually on those ${dn(d1.d)} or ${dn(d2.d)} pages right now?`), ko: `잠깐 — 그 ${d1.d}나 ${d2.d} 페이지에 지금 ${f.kr_name}, 들어가 있긴 해요?` };
    opts.push(O('C1', {
      label: '정직 인정 + 확인 예정', tags: ['source_named'],
      en: fit(`To be straight, our data shows which domains AI cites, not our listing. We plan to verify today.`),
      ko: `솔직히 AI가 인용한 도메인만 측정되고 자사 게재 여부는 모릅니다. 오늘 직접 확인할 계획입니다.`,
      card: `GenRank 범위: 카테고리 인용 도메인만 측정 (${d1.d} ${d1.n}/${f.na_ans ?? '-'}, ${d2.d} ${d2.n}/${f.na_ans ?? '-'}) · 자사 게재 확인 필요`,
    }));
    opts.push(O('C2', {
      label: '정직 인정 + 사실 병행', tags: ['rank_cited', 'source_named'],
      en: f.stamps ? fit(`We'll verify those pages before claiming it. Separately, ${w(f.stamps)} of six US AIs mention ${f.brand} today.`, `We'll verify those pages before claiming it. Separately, ${w(f.stamps)} of six US AIs mention us today.`)
        : fit(`We'll verify those pages before claiming it. Separately, we're number ${f.kr_rank} in Korea AI answers.`),
      ko: f.stamps ? `게재 여부는 확인 후 말씀드리겠습니다. 그와 별개로 미국 AI ${f.stamps}곳은 이미 ${f.kr_name}를 언급하고 있습니다.` : `게재 여부는 확인 후 말씀드리겠습니다. 그와 별개로 한국 AI 답에서는 ${f.kr_rank}위입니다.`,
      card: `자사 게재 확인 예정 · 실측: ${cardRank(f, v)}`,
    }));
  }
  if (opts.length < 2) opts.push(FALLBACK(f, v));
  return { id: `T2_${branch}`, buyer, options: opts };
}

function t3(f, v) {
  const buyer = { en: `Alright, you know your numbers. Send a one-page note for my team. What goes on top?`, ko: `좋아요, 숫자는 알고 있네요. 팀에 돌릴 한 장 요약 보내줘요. 맨 위에 뭘 올릴 건가요?` };
  const opts = [];
  if (v.naDom.length >= 2) {
    opts.push(O('T3_1', {
      label: '격차 요약 + 점검 도메인 + 샘플', tags: ['rank_cited', 'source_named', 'next_step_locked'],
      en: fit(`Our Korea number ${f.kr_rank} versus US ${v.naPhraseEn} snapshot, the domains we're checking, and a sample sheet.`, `Our Korea number ${f.kr_rank} versus US snapshot, the domains we're checking, and a sample sheet.`),
      ko: `한국 ${f.kr_rank}위 대 미국 ${f.na_rank != null ? `${f.na_rank}위` : '미등재'} 요약, 확인할 미국 도메인 목록, 그리고 샘플 안내를 올리겠습니다.`,
      card: `한국 ${f.kr_rank}위/${f.kr_total ?? '-'} · 미국 ${f.na_rank != null ? `${f.na_rank}위/${f.na_total}` : `미등재/${f.na_total}`} (${f.stamps}/6) · 확인 대상: ${v.naDom.slice(0, 3).map((x) => x.d).join(', ')}`,
    }));
  } else {
    opts.push(O('T3_1', {
      label: '격차 요약 + 샘플', tags: ['rank_cited', 'next_step_locked'],
      en: fit(`Our Korea number ${f.kr_rank} versus US snapshot and a sample sheet.`),
      ko: `한국 ${f.kr_rank}위 대 미국 요약과 샘플 안내를 올리겠습니다.`,
      card: cardRank(f, v),
    }));
  }
  if (v.rname) {
    opts.push(O('T3_2', {
      label: '경쟁사 비교 + 미팅 안건', tags: ['rank_cited', 'next_step_locked'],
      en: fit(`Our side-by-side GenRank snapshot with ${v.rname}${f.co ? ` — ${w(f.co.answers)} co-mentions —` : ''} plus tomorrow's meeting agenda.`, `Our side-by-side GenRank snapshot with ${v.rname} plus tomorrow's meeting agenda.`),
      ko: `${v.rname}와의 GenRank 비교표${f.co ? `(동반 언급 ${f.co.answers}회)` : ''}와 내일 미팅 안건을 올리겠습니다.`,
      card: `${f.brand} (${f.na_rank != null ? `미국 ${f.na_rank}위` : '미국 미등재'}, ${f.stamps}/6) vs ${cardRivals(f)} · 미팅 안건`,
    }));
  }
  opts.push(O('T3_3', {
    label: '원문 링크 + 단가·MOQ', tags: ['next_step_locked'],
    en: fit(`Direct GenRank links so your team can verify every number, along with pricing and MOQ.`),
    ko: `팀에서 숫자를 직접 검증하실 수 있게 GenRank 원문 링크와 단가·MOQ를 보내겠습니다.`,
    card: `${genrankCategory('ko', f.key).replace('https://www.', '')} · ${genrankCategory('en', f.key).replace('https://www.', '')} · [단가/MOQ]`,
  }));
  return { id: 'T3', buyer, options: opts };
}

export function callTurn(f, picks = []) {
  const v = V(f);
  if (picks.length === 0) return t1(f, v);
  if (picks.length === 1) {
    const first = t1(f, v).options.find((o) => o.id === picks[0]);
    return t2(f, v, first.next);
  }
  if (picks.length === 2) return t3(f, v);
  return null;
}

export function callPath(f, picks) {
  const turns = [];
  const chosen = [];
  for (let i = 0; i < 3; i++) {
    const t = callTurn(f, chosen);
    const id = picks?.[i] ?? t.options[0].id;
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
  const nl = (l) => l.slice(0, 3).map((x) => `${x.d} (${x.n})`).join(', ');
  const [, t2id, t3id] = ids;
  const cat = f.name_en;
  const lines = [];
  lines.push(`- Korea AI Rank: #${f.kr_rank}${f.kr_total ? ` of ${f.kr_total}` : ''} in ${cat} (GenRank.com, week of ${f.kr_week}).`);
  lines.push(f.na_rank != null
    ? `- North America AI Rank: #${f.na_rank} of ${f.na_total} in ${cat} (GenRank.com, ${monthEn(f.na_week)} edition).`
    : `- North America AI Rank: not among the ${f.na_total} brands and products measured in ${cat} (GenRank.com, ${monthEn(f.na_week)} edition).`);
  const hit = f.ai.filter((x) => x.m > 0).map((x) => `${aiEn(x.id, x.ko)} ${x.m}/${x.t}`);
  const miss = v.missing.map((x) => `${aiEn(x.id, x.ko)} (${x.t ? `${x.m}/${x.t}, ` : ''}${x.share}% weight)`);
  lines.push(`- US AI Coverage: mentioned by ${f.stamps} of 6 scored AI services (${f.weight}% weighted coverage${hit.length ? ` — ${hit.join(', ')}` : ''}).${v.none ? ' Not mentioned by any of the 6 AI services in the measured answers.' : miss.length ? ` Not yet mentioned by ${andList(miss)}.` : ''}`);
  const d = v.naDom;
  const dyn = {
    A1: () => `- Source comparison: In Korea${f.kr_ans ? ` (${f.kr_ans} answers)` : ''}, AI cited ${andList(v.krDom.slice(0, 3).map((x) => `${x.d} (${x.n})`))}. Across all 6 US AI services${f.na_ans ? ` (${f.na_ans} answers)` : ''}, ${d[0].d} appeared in ${d[0].n} answers and ${d[1].d} in ${d[1].n}. We plan to review our US source presence next.`,
    A2: () => `- Peer snapshot: ${andList(f.rivals.map((r) => `${r.name} (#${r.rank}, ${r.ais} of 6 AI services)`))} rank${f.rivals.length === 1 ? 's' : ''} ahead in North America. ${f.brand} is mentioned by ${f.stamps} of 6 (${f.weight}% weighted coverage).`,
    B1: () => (f.co ? `- Peer snapshot: ${f.brand} was co-mentioned ${f.co.answers} times${f.co.weeks ? ` in ${f.co.weeks} weeks` : ''} in US AI answers about ${f.co.name}${f.co.rank ? ` (#${f.co.rank})` : ''}, alongside a #${f.kr_rank} rank in Korea.` : `- Position: #${f.kr_rank} in Korea AI answers; ${f.stamps} of 6 US AI services mention ${f.brand}.`),
    B2: () => `- Next focus: Across all 6 US AI services${f.na_ans ? ` (${f.na_ans} answers)` : ''}, ${d[0].d} (${d[0].n}) and ${d[1].d} (${d[1].n}) are among the top cited domains. We plan to check our coverage there and prepare editorial outreach.`,
    C1: () => `- Source transparency: GenRank tracks which domains all 6 US AI services cite for the category (including ${d[0].d} in ${d[0].n}${f.na_ans ? ` of ${f.na_ans}` : ''} answers and ${d[1].d} in ${d[1].n}), not whether ${f.brand} is listed inside each page. We plan to verify placement and share product details for future updates.`,
    C2: () => `- Source transparency: We plan to verify our exact listing on top-cited domains (${d[0].d}, ${d[1].d}) while building on our current ${f.stamps} of 6 US AI mentions.`,
    F: () => '',
  };
  const b = dyn[t2id]?.();
  if (b) lines.push(b);
  lines.push({
    T3_1: () => `- Next step: Sharing our sample sheet${v.naDom.length >= 2 ? ' and the top US cited domains we plan to review' : ''} ahead of the call.`,
    T3_2: () => `- Next step: Reviewing the ${f.brand} vs. ${v.rname} visibility snapshot${f.co ? ` (including ${f.co.answers} co-mentions${f.co.weeks ? ` in ${f.co.weeks} weeks` : ''})` : ''} during our meeting.`,
    T3_3: () => '- Next step: Please review the direct GenRank links below; we will walk through pricing and MOQ live.',
  }[t3id]());
  return lines;
}

export function callEnd(f, picks) {
  const v = V(f);
  const path = callPath(f, picks);
  const tags = new Set(path.turns.flatMap((x) => x.pick.tags));
  const checks = CHECKS(f, v);
  const result = ['rank_cited', 'source_named', 'next_step_locked'].map((t) => ({ tag: t, ok: tags.has(t), label: checks[t].label, miss: checks[t].miss }));
  const log = path.turns.flatMap((x) => [
    { who: 'buyer', en: x.turn.buyer.en, ko: x.turn.buyer.ko },
    { who: 'me', en: x.pick.en, ko: x.pick.ko },
  ]);
  const mail = [
    `Subject: ${f.brand} — Pre-meeting AI visibility summary (GenRank.com)`,
    '',
    'Hi [Buyer Name],',
    '',
    'Thank you for the quick call ahead of our meeting on [Meeting Date/Time]. Here is the one-page summary using measured GenRank.com data:',
    '',
    ...mailBullets(f, v, path.picks),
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
  return { path, log, result, mail, tags: [...tags] };
}

export function summaryLine(f) {
  const na = f.na_rank != null ? `북미 ${f.na_rank}위/${f.na_total}` : `북미 목록 ${f.na_total}개에 이름 없음`;
  return `<b>${esc(f.brand)}</b> ${esc(f.name_ko)} · 한국 AI ${f.kr_rank}위 · ${na} · 입국 도장 ${f.stamps}/6 · 가중치 ${f.weight}% · 측정 ${esc(formatMonthEdition(f.na_week))}·${esc(formatWeek(f.kr_week))} · <a href="${genrankCategory('en', f.key)}" target="_blank" rel="noopener">GenRank 원문</a>`;
}

export const BUYER = { name: 'Mock Buyer', role: 'U.S. Retail Buyer', tag: 'Practice · Simulated US Retail Buyer · Powered by GenRank measured data' };

export function transcriptHtml(f) {
  const e = callEnd(f);
  return `<ol class="call-log">${e.log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('')}</ol>
    <pre class="call-mail" lang="en">${esc(e.mail)}</pre>`;
}

export function callCard(f, { base = '', brands = null } = {}) {
  const sel = brands
    ? `<label class="call-pick">다른 브랜드로 받기 <select data-call-brand aria-label="전화받을 브랜드">${brands.map((b) => `<option value="${esc(b.key)}|${esc(b.brand)}"${b.key === f.key && b.brand === f.brand ? ' selected' : ''}>${esc(b.brand)} · ${esc(b.name_ko)}</option>`).join('')}</select></label>`
    : '';
  return `<section class="call" data-call data-key="${esc(f.key)}" data-brand="${esc(f.brand)}" data-base="${esc(base)}" aria-label="바이어 모의 전화">
  <div class="call-ring">
    <span class="call-avatar" aria-hidden="true">B</span>
    <p class="call-who"><b>${BUYER.name}</b><small>${BUYER.role} · <i>Incoming call</i></small></p>
    <button type="button" class="call-accept" data-call-start>받기</button>
  </div>
  <p class="call-note">${BUYER.tag}. 미팅 전날 바이어 전화를 3번 받아 연습합니다.</p>
  ${sel}
  <p class="call-sum" data-call-sum>${summaryLine(f)}</p>
  <div class="call-live" data-call-live aria-live="polite" hidden></div>
  <details class="call-script"><summary>통화 대본 보기 <small>${esc(f.brand)} · 선택지를 첫 번째로 고른 한 편</small></summary><div data-call-script>${transcriptHtml(f)}</div></details>
</section>`;
}
