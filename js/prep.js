import { SOURCE_TYPE, surfaceName, genrankCategory, genrankEntity, formatWeek, formatMonthEdition } from './labels.js';
import { bridgeRows, krBrandOf } from './calc.js';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text, word) => new RegExp(`(^|[^a-z0-9])${escRe(word.toLowerCase())}($|[^a-z0-9])`, 'i').test(text);

export const brandSlug = (en) => String(en).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const prepFile = (key, brand) => `${key}--${brandSlug(brand)}.html`;
export const prepPath = (key, brand) => `prep/${prepFile(key, brand)}`;

const asRows = (names = []) => names.map((name, i) => ({ rank: i + 1, name }));

export function prepList(index) {
  const out = [];
  for (const c of index.categories) {
    for (const r of bridgeRows(asRows(c.brands_kr), asRows(c.brands_na))) {
      if (r.na_rank != null) continue;
      const prev = c.brands_kr_prev ? c.brands_kr_prev[r.kr_rank - 1] : undefined;
      out.push({ key: c.key, name_ko: c.name_ko, brand: r.brand, kr_rank: r.kr_rank, kr_name: r.kr_name, kr_prev: prev });
    }
  }
  return out;
}

export function weeklyRisers(list) {
  return list
    .filter((p) => p.kr_prev !== undefined && (p.kr_prev == null || p.kr_prev - p.kr_rank >= 2))
    .map((p) => ({ ...p, jump: p.kr_prev == null ? null : p.kr_prev - p.kr_rank }))
    .sort((a, b) => (b.jump ?? 99) - (a.jump ?? 99) || a.kr_rank - b.kr_rank);
}

export function weeklyMoves(index, facts) {
  const cats = new Map(index.categories.map((c) => [c.key, c]));
  return facts
    .map((f) => ({ f, prev: cats.get(f.key)?.brands_kr_prev?.[f.kr_rank - 1] }))
    .filter((m) => m.prev !== undefined && m.prev !== m.f.kr_rank)
    .map((m) => ({ ...m, jump: m.prev == null ? null : m.prev - m.f.kr_rank }))
    .sort((a, b) => Math.abs(b.jump ?? 99) - Math.abs(a.jump ?? 99) || a.f.kr_rank - b.f.kr_rank);
}

export function prepRows(c) {
  return bridgeRows(c.kr.top, c.na.top).filter((r) => r.na_rank == null);
}

export function nextRefresh(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600e3);
  const d = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  const passed = kst.getUTCDay() === 1 && kst.getUTCHours() >= 12;
  let add = (8 - d.getUTCDay()) % 7;
  if (add === 0 && passed) add = 7;
  d.setUTCDate(d.getUTCDate() + add);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(월)`;
}

const BAD_TITLE = /membership|expired|sign in|log in|login|access denied|subscribe to|page not found|404|just a moment|captcha/i;

function cleanTitle(title, url) {
  if (title && !BAD_TITLE.test(title)) return title;
  if (!url) return '';
  try {
    const u = new URL(url);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : ''}`;
  } catch {
    return '';
  }
}

const TASK = {
  shopping: '상품 정보·가격이 쇼핑 결과에 뜨는지 확인',
  community: '커뮤니티 글에서 자사 언급 확인',
  social: '영상·SNS 리뷰에서 자사 노출 확인',
  media: '추천·리뷰 기사에 자사 노출 확인',
  other: '추천·리뷰 글에 자사 노출 확인',
  reference: '백과·참고 항목 등재 확인',
  directory: '목록·디렉터리 등재 확인',
  portal: '포털 노출 확인',
  public: '공공기관 자료 확인',
};

export function prepSheet(c, row, max = 6) {
  const na = c.na;
  const b = krBrandOf(row.kr_name);
  const names = b ? b.en : [row.brand];
  const inText = (text) => names.some((e) => hasWord(String(text || ''), e));
  const catDomains = na.citations.domains || [];
  const focusSrc = na.focus?.sources || [];
  const map = new Map();
  for (const d of catDomains) {
    map.set(d.domain, { domain: d.domain, type: d.type, cat: { responses: d.responses, models: d.models }, title: cleanTitle(d.top_url?.title, d.top_url?.url), url: d.top_url?.url || '', focus: null });
  }
  for (const s of focusSrc.slice(0, 5)) {
    const hit = map.get(s.domain);
    if (hit) hit.focus = { answers: s.answers, surfaces: s.surfaces };
    else map.set(s.domain, { domain: s.domain, type: s.type, cat: null, title: '', url: '', focus: { answers: s.answers, surfaces: s.surfaces } });
  }
  const media = [...map.values()]
    .map((m) => ({ ...m, both: !!(m.cat && m.focus), task: TASK[m.type] || TASK.other, search: m.type !== 'shopping' }))
    .sort((a, b2) => (b2.both - a.both) || ((b2.cat?.responses || 0) - (a.cat?.responses || 0)) || ((b2.focus?.answers || 0) - (a.focus?.answers || 0)))
    .slice(0, max);
  const co = (na.focus?.co_mentions || []).find((m) => inText(m.name)) || null;
  const lr = na.leader_row && na.leader_row.slug === na.top[0]?.slug ? na.leader_row : null;
  const answersBy = new Map((na.citations.answers || []).map((a) => [a.model_id, a]));
  const krBy = new Map((na.korean_by_surface || []).map((k) => [k.model_id, k]));
  const hasKorean = na.top.some((t) => t.korean);
  const totalWeight = na.surfaces.reduce((a, s) => a + (s.weight || 0), 0) || 1;
  const ai = na.surfaces.map((s, i) => {
    const cell = lr?.cells[i];
    const ans = answersBy.get(s.model_id);
    const kr = hasKorean ? krBy.get(s.model_id) : null;
    return {
      model_id: s.model_id, name: s.name, weight: s.weight, share: Math.round(((s.weight || 0) / totalWeight) * 100),
      leader_mentions: cell?.mentions ?? null, leader_trials: cell?.trials ?? null,
      korean_mentions: kr ? kr.mentions : null, korean_trials: kr ? kr.trials : null,
      cited: ans ? ans.cited_answers : null, answers: ans ? ans.answers : null,
    };
  });
  const measured = ai.filter((a) => a.leader_trials);
  const leaderMax = Math.max(0, ...measured.map((a) => a.leader_mentions));
  const zero = hasKorean ? ai.filter((a) => a.korean_trials > 0 && a.korean_mentions === 0) : ai;
  const krRow = c.kr.top.find((t) => t.rank === row.kr_rank) || {};
  const krDomains = (c.kr.citations.domains || []).map((d) => d.domain);
  const naDomains = catDomains.map((d) => d.domain);
  return {
    key: c.key, name_ko: c.name_ko, name_en: c.name_en,
    brand: row.brand, kr_rank: row.kr_rank, kr_name: row.kr_name, kr_slug: krRow.slug || null,
    kr_previous: krRow.previous_rank ?? null, kr_previous_week: c.kr.edition.previous_week || null,
    na_previous_week: na.edition.previous_week || null,
    na_size: na.top.length, na_last: na.top.at(-1)?.name || null,
    top3: na.top.slice(0, 3).map((t) => ({ rank: t.rank, name: t.name, slug: t.slug, korean: t.korean })),
    leader: lr ? { name: lr.name, slug: lr.slug, mentions: lr.total.mentions, trials: lr.total.trials } : null,
    korean_in_na: (na.korean_rows || []).map((r) => ({ name: r.name, slug: r.slug, rank: r.rank, mentions: r.total.mentions, trials: r.total.trials })),
    focus: na.focus?.sources?.length ? { name: na.focus.name, slug: na.focus.slug, korean: !!na.focus.korean, weeks: na.focus.window?.weeks || null, rank: na.top.find((t) => t.slug === na.focus.slug)?.rank ?? null } : null,
    media, co_mention: co ? { name: co.name, answers: co.answers, with: na.focus.name } : null,
    ai, has_korean: hasKorean,
    ai_leader_top: measured.filter((a) => leaderMax > 0 && a.leader_mentions === leaderMax).map((a) => a.model_id),
    zero_ai: zero.map((a) => a.model_id), zero_share: zero.reduce((s, a) => s + a.share, 0),
    kr_domains: krDomains, na_domains: naDomains,
    shared_domains: krDomains.filter((d) => naDomains.includes(d)),
    weeks: { na: na.edition.week_start, kr: c.kr.edition.week_start, cit: na.citations.week_start },
  };
}

function krChangeText(s) {
  if (!s.kr_previous_week) return '';
  if (s.kr_previous == null) return '지난주 10위 밖 → 새로 진입';
  const d = s.kr_previous - s.kr_rank;
  if (d > 0) return `지난주 ${s.kr_previous}위 → ▲${d}`;
  if (d < 0) return `지난주 ${s.kr_previous}위 → ▼${-d}`;
  return '지난주와 같음';
}

const sn = (a) => surfaceName(a);
const top3Media = (s) => s.media.slice(0, 3).map((m) => m.domain);

export function summaryLines(s) {
  const zeroNames = s.ai.filter((a) => s.zero_ai.includes(a.model_id)).map(sn);
  const ch = krChangeText(s);
  return [
    `위치: 한국 AI 추천 ${s.kr_rank}위${ch ? `(${ch})` : ''} · 북미 AI 추천 ${s.na_size}위 밖`,
    s.leader ? `격차: 북미 1위 ${s.leader.name}는 북미 AI 답 ${s.leader.trials}개 중 ${s.leader.mentions}회 언급, ${s.brand}는 ${s.na_size}위 안 기록 없음` : `격차: 북미 1위 ${s.top3[0]?.name || '-'}, ${s.brand}는 ${s.na_size}위 안 기록 없음`,
    `먼저 볼 매체: ${top3Media(s).join(', ')} (북미 AI가 가장 많이 인용한 곳 — 자사 노출은 직접 확인)`,
    s.has_korean
      ? (zeroNames.length ? `빈 AI: 가중치 ${s.zero_share}%를 차지하는 ${zeroNames.join('·')}는 이 카테고리 한국 브랜드를 한 번도 꺼내지 않음` : '빈 AI: 측정된 6곳 모두 이 카테고리 한국 브랜드를 한 번 이상 꺼냄')
      : `빈 AI: 북미 AI 15위 안 한국 브랜드 0개 — 6곳(가중치 100%) 모두에서 빠짐`,
    s.co_mention
      ? `신호: 북미 AI 답에서 ${s.brand} 이름이 ${s.co_mention.with} 옆에 ${s.co_mention.answers}회 함께 나옴(15위 진입 전 단계)`
      : `한국 근거 사이트 vs 북미: 한국 AI 인용 상위 ${s.kr_domains.length}곳 중 북미 AI 인용 상위 ${s.na_domains.length}곳과 겹치는 곳 ${s.shared_domains.length}곳`,
  ];
}

export function memoKo(s) {
  return [
    `[${s.name_ko}] ${s.brand}(${s.kr_name}) — 북미 AI 노출 준비표`,
    ...summaryLines(s).map((l) => `· ${l}`),
    `출처: GenRank.com (북미 ${formatMonthEdition(s.weeks.na)}, 한국 ${formatWeek(s.weeks.kr)}) ${genrankCategory('en', s.key)}`,
    '※ AI 추천 순서이며 판매·품질 순위가 아닙니다.',
  ].join('\n');
}

export function memoEn(s) {
  const zeroNames = s.ai.filter((a) => s.zero_ai.includes(a.model_id)).map((a) => a.name);
  return [
    `[${s.name_en}] ${s.brand} — North American AI visibility brief`,
    `· Position: #${s.kr_rank} in Korean AI recommendations; not in the North American AI top ${s.na_size}`,
    s.leader ? `· Gap: NA #1 ${s.leader.name} mentioned in ${s.leader.mentions} of ${s.leader.trials} AI answers; ${s.brand} not in the top ${s.na_size}` : `· Gap: NA #1 ${s.top3[0]?.name || '-'}`,
    `· Sources NA AI cite most: ${top3Media(s).join(', ')} (check our own coverage there)`,
    s.has_korean
      ? (zeroNames.length ? `· Missing AIs: ${zeroNames.join(', ')} (${s.zero_share}% of index weight) never mentioned a Korean brand in this category` : '· All six AIs mentioned a Korean brand in this category at least once')
      : '· No Korean brand in the NA AI top 15 on any of the six AIs',
    `Source: GenRank.com (NA ${s.weeks.na} edition, KR week of ${s.weeks.kr}) ${genrankCategory('en', s.key)}`,
    'Note: AI recommendation order, not sales or quality ranking.',
  ].join('\n');
}

export function prepBand(index) {
  const list = prepList(index);
  if (!list.length) return '';
  const cats = [...new Set(list.map((p) => p.key))];
  const risers = weeklyRisers(list).slice(0, 6);
  const sample = list.filter((p) => p.kr_rank === 1).slice(0, 5);
  const item = (p, note) => `<li><a href="${prepPath(p.key, p.brand)}"><b>${esc(p.brand)}</b> <span>${esc(p.name_ko)} · ${note}</span></a><a class="grl" href="${genrankCategory('ko', p.key)}" target="_blank" rel="noopener">GenRank 한국 순위</a></li>`;
  return `<section class="prep-band">
    <p class="prep-tag">해외영업·수출 담당자용 · 바이어 미팅 전 한 장</p>
    <h2 class="prep-h1">브랜드를 고르면, 미국 AI 답에 실리기 위해 할 일이 한 장으로 나옵니다</h2>
    <p class="prep-lede">한국 AI는 추천하는데 북미 AI(ChatGPT·구글 AI·Claude 등 6곳)는 15위 안에 꺼내지 않는 한국 브랜드 여권 <b>${list.length}장</b>(${cats.length}개 카테고리, 이름으로 묶은 브랜드는 ${new Set(list.map((p) => String(p.brand).toLowerCase().replace(/[^a-z0-9가-힣]/g, ""))).size}곳). 브랜드마다 5줄 결론, 북미 AI가 가장 많이 인용한 매체 순서, 북미 1위와의 언급 차이, 빠진 AI를 GenRank.com 측정값으로 뽑아 인쇄·복사용 한 쪽으로 만들었습니다.</p>
    ${risers.length ? `<h2 class="prep-h">이번 주 한국 AI에서 오른 브랜드 — 북미 AI는 아직 15위 밖 · ${esc(formatWeek(index.kr_week))}</h2>
    <ol class="prep-list">${risers.map((p) => item(p, `한국 AI ${p.kr_rank}위 ${p.jump == null ? '(새로 10위 안)' : `(▲${p.jump})`}`)).join('')}</ol>` : ''}
    <h2 class="prep-h">한국 AI 1위인데 북미 AI는 모르는 브랜드</h2>
    <ol class="prep-list">${sample.map((p) => item(p, `한국 AI ${p.kr_rank}위 → 북미 15위 밖`)).join('')}</ol>
    <details class="pick-brand"><summary>여권 ${list.length}장 전부에서 고르기</summary>
      ${cats.map((key) => { const g = list.filter((p) => p.key === key); return `<div class="pb-row"><b>${esc(g[0].name_ko)}</b><span>${g.map((p) => `<a href="${prepPath(p.key, p.brand)}">${esc(p.brand)}</a>`).join('')}</span></div>`; }).join('')}
    </details>
    <p><a class="prep-all" href="prep/index.html">준비표 목록 쪽으로 →</a></p>
    <p class="verify-line">화면 숫자 = GenRank API 응답: 36개 카테고리 전부 북미 순위·한국 순위·인용 사이트·측정 주 일치(36/36) — <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/VERIFY.md" target="_blank" rel="noopener">대조 결과 docs/VERIFY.md</a> · 한국 순위는 매주 월요일 갱신</p>
    <p class="measure">아래는 이 준비표의 근거가 되는 카테고리별 판정과 순위입니다. 출처: GenRank.com</p>
  </section>`;
}

const snapshotOf = (s) => ({
  na: s.weeks.na, kr: s.weeks.kr, kr_rank: s.kr_rank, leader: s.leader ? s.leader.mentions : null,
  media: s.media.map((m) => m.domain), co: s.co_mention ? s.co_mention.answers : 0,
});

export function prepView(s, { refresh, stamps = null } = {}) {
  const lead = s.leader;
  const id = (n) => `${s.key}--${brandSlug(s.brand)}-${n}`;
  const ent = (lang, slug, name) => slug ? `<a href="${genrankEntity(lang, slug)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
  const leaderAi = s.ai.filter((a) => s.ai_leader_top.includes(a.model_id)).map(sn);
  const lines = summaryLines(s);
  const label = ['위치', '격차', '먼저 볼 매체', '빈 AI', s.co_mention ? '신호' : '근거 겹침'];
  return `
  <nav class="crumb noprint"><a href="index.html">← 준비표 목록</a> · <a href="../c/${esc(s.key)}.html">${esc(s.name_ko)} 상세</a> · <a href="../index.html">첫 화면</a></nav>
  <article class="sheet" data-snap='${esc(JSON.stringify({ ...snapshotOf(s), stamps }))}' data-id="${esc(id('snap'))}">
  <header class="sheet-head">
    <p class="prep-tag">바이어 미팅 전 북미 AI 노출 준비표 · ${esc(s.name_ko)} (${esc(s.name_en)})</p>
    <h1>${esc(s.brand)}<small>${esc(s.kr_name)}</small>${s.co_mention ? `<span class="badge-co">북미 AI 공동언급 ${s.co_mention.answers}회</span>` : ''}</h1>
    <p class="since noprint" hidden></p>
    <ol class="five">${lines.map((l, i) => `<li><b>${label[i]}</b> ${esc(l.replace(/^[^:]+: /, ''))}</li>`).join('')}</ol>
    <p class="noprint actions"><button type="button" class="btn" data-memo="ko">국문 메모 복사</button> <button type="button" class="btn ghost" data-memo="en">English memo</button> <button type="button" class="btn ghost" onclick="window.print()">A4 인쇄·PDF</button></p>
    <textarea class="memo-src" id="memo-ko" hidden readonly>${esc(memoKo(s))}</textarea>
    <textarea class="memo-src" id="memo-en" hidden readonly>${esc(memoEn(s))}</textarea>
    <p class="measure">측정: 북미 ${esc(formatMonthEdition(s.weeks.na))} · 한국 ${esc(formatWeek(s.weeks.kr))} · 인용 사이트 ${esc(formatWeek(s.weeks.cit))} · 출처: GenRank.com <a href="${genrankCategory('en', s.key)}" target="_blank" rel="noopener">북미 순위</a> · <a href="${genrankCategory('ko', s.key)}" target="_blank" rel="noopener">한국 순위</a>${s.kr_slug ? ` · <a href="${genrankEntity('ko', s.kr_slug)}" target="_blank" rel="noopener">${esc(s.kr_name)}</a>` : ''}${refresh ? ` · 다음 갱신 ${esc(refresh)}` : ''}</p>
  </header>

  <section class="step">
    <h2>1. 먼저 볼 매체 — 북미 AI가 가장 많이 인용한 곳 순서</h2>
    <p class="hint">「두 목록」 = 이 카테고리 전체 답과 ${esc(s.focus?.name || '1위 브랜드')}${s.focus?.korean ? '(먼저 북미 AI에 오른 한국 브랜드)' : ''}가 나온 답이 모두 인용한 곳. 자사 노출 여부는 GenRank 데이터에 없으니 직접 확인할 곳입니다.</p>
    <ol class="todo">${s.media.map((m, i) => `<li>
      <input type="checkbox" class="tick" id="${esc(id(`m${i}`))}" aria-label="${esc(m.domain)} 확인 완료">
      <label for="${esc(id(`m${i}`))}"><b class="dom">${esc(m.domain)}</b>${m.both ? ' <span class="both">두 목록</span>' : ''} <span class="tag">${esc(SOURCE_TYPE[m.type] || m.type || '-')}</span></label>
      <span class="num">${m.cat ? `카테고리 답 ${m.cat.responses}개·AI ${m.cat.models}곳` : ''}${m.cat && m.focus ? ' / ' : ''}${m.focus ? `${esc(s.focus?.name || '')} 나온 답 ${m.focus.answers}개` : ''}</span>
      <span class="task">할 일: ${esc(m.task)}</span>
      ${m.url ? `<a class="art" href="${esc(m.url)}" target="_blank" rel="noopener">AI가 든 글: ${esc(m.title || m.domain)}</a>` : ''}
      ${m.search ? `<a class="go noprint" href="https://www.google.com/search?q=${encodeURIComponent(`site:${m.domain} ${s.name_en}`)}" target="_blank" rel="noopener">이 매체의 ${esc(s.name_en)} 글 찾기</a>` : ''}
    </li>`).join('')}</ol>
  </section>

  <section class="step">
    <h2>2. 따라잡을 차이 — 북미 1~3위와 ${esc(s.brand)}</h2>
    <table class="sheet-t"><tbody>
    ${s.top3.map((t) => `<tr><th>북미 ${t.rank}위 ${ent('en', t.slug, t.name)}${t.korean ? ' <small>한국 브랜드</small>' : ''}</th><td>${t.rank === 1 && lead ? `답 ${lead.trials}개 중 ${lead.mentions}회` : '-'}</td></tr>`).join('')}
    ${s.korean_in_na.map((k) => `<tr class="kor"><th>북미 ${k.rank}위 ${ent('en', k.slug, k.name)} <small>같은 카테고리 한국 브랜드</small></th><td>답 ${k.trials}개 중 ${k.mentions}회</td></tr>`).join('')}
    <tr class="miss"><th>${esc(s.brand)} <small>한국 AI ${s.kr_rank}위</small></th><td>${s.na_size}위 밖</td></tr>
    </tbody></table>
    ${s.co_mention ? `<p class="say">북미 AI 답에서 ${esc(s.co_mention.name)} 이름이 ${esc(s.co_mention.with)} 옆에 <b>${s.co_mention.answers}회</b> 함께 나왔습니다(GenRank 브랜드 그래프, 최근 ${s.focus?.weeks || 4}주). 15위 진입 전 단계입니다.</p>` : ''}
  </section>

  <section class="step">
    <h2>3. AI 서비스별로 어디서 빠졌나</h2>
    <p class="say">${s.has_korean ? (s.zero_ai.length ? `가중치 <b>${s.zero_share}%</b>를 차지하는 ${esc(s.ai.filter((a) => s.zero_ai.includes(a.model_id)).map(sn).join('·'))}는 이 카테고리 한국 브랜드를 한 번도 꺼내지 않았습니다.` : '측정된 AI 6곳 모두 이 카테고리 한국 브랜드를 한 번 이상 꺼냈습니다.') : '북미 AI 15위 안에 한국 브랜드가 없어 6곳(가중치 100%) 모두에서 빠져 있습니다.'}${leaderAi.length ? ` 북미 1위가 가장 자주 나온 AI: <b>${esc(leaderAi.join('·'))}</b>.` : ''}</p>
    <div class="scroll"><table class="sheet-t ai"><thead><tr><th>AI (가중치)</th><th>1위 언급</th>${s.has_korean ? '<th>한국 브랜드</th>' : ''}<th>출처 단 답</th></tr></thead><tbody>
    ${s.ai.map((a) => `<tr${s.zero_ai.includes(a.model_id) && s.has_korean ? ' class="zero"' : ''}><th>${esc(sn(a))} <small>${a.share}%</small></th><td>${a.leader_trials ? `${a.leader_mentions}/${a.leader_trials}` : '측정 없음'}</td>${s.has_korean ? `<td>${a.korean_trials ? `${a.korean_mentions}/${a.korean_trials}` : '측정 없음'}</td>` : ''}<td>${a.answers ? `${a.cited}/${a.answers}` : '-'}</td></tr>`).join('')}
    </tbody></table></div>
  </section>

  <section class="step">
    <h2>4. 한국에서 쓰던 근거 사이트가 북미에서도 통하나</h2>
    <p class="say">한국 AI 인용 상위 ${s.kr_domains.length}곳(${esc(s.kr_domains.slice(0, 4).join(', '))}${s.kr_domains.length > 4 ? ' 등' : ''}) 중 북미 AI 인용 상위 ${s.na_domains.length}곳과 겹치는 곳: <b>${s.shared_domains.length}곳</b>${s.shared_domains.length ? `(${esc(s.shared_domains.join(', '))})` : ''}.</p>
  </section>
  <p class="hint">AI 추천 순서는 판매·품질 순위가 아닙니다. 북미 표본은 AI 한 곳당 답 2~12개라 「경향」으로 읽으세요. 한국 브랜드는 영문 대응표에 등록된 브랜드만 잇습니다. 매주 월요일 새 측정으로 다시 그립니다.</p>
  </article>
  <script>(function(){var a=document.querySelector('article.sheet');if(!a)return;try{document.querySelectorAll('input.tick').forEach(function(b){b.checked=localStorage.getItem('radar.tick.'+b.id)==='1';b.addEventListener('change',function(){localStorage.setItem('radar.tick.'+b.id,b.checked?'1':'0')})});var k='radar.snap.'+a.dataset.id,now=JSON.parse(a.dataset.snap),old=JSON.parse(localStorage.getItem(k)||'null'),out=[];if(old&&(old.na!==now.na||old.kr!==now.kr)){if(old.kr_rank!==now.kr_rank)out.push('한국 AI '+old.kr_rank+'위 → '+now.kr_rank+'위');if(old.leader!==now.leader)out.push('북미 1위 언급 '+old.leader+'회 → '+now.leader+'회');var nw=now.media.filter(function(d){return old.media.indexOf(d)<0}),gone=old.media.filter(function(d){return now.media.indexOf(d)<0});if(nw.length)out.push('새로 오른 매체 '+nw.join(', '));if(gone.length)out.push('빠진 매체 '+gone.join(', '));if(old.co!==now.co)out.push('공동언급 '+old.co+'회 → '+now.co+'회');if(old.stamps!=null&&old.stamps!==now.stamps)out.push('미국 AI 입국 도장 '+old.stamps+'/6 → '+now.stamps+'/6');var p=document.querySelector('.since');p.textContent='지난 방문('+old.kr+' 주 측정) 이후 바뀐 것: '+(out.length?out.join(' · '):'숫자 변화 없음');p.hidden=false}localStorage.setItem(k,JSON.stringify(now))}catch(e){}document.querySelectorAll('[data-memo]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById('memo-'+b.dataset.memo).value,lab=b.textContent;function done(){b.textContent='복사했습니다';setTimeout(function(){b.textContent=lab},1800)}if(navigator.clipboard)navigator.clipboard.writeText(t).then(done,function(){prompt('복사하세요',t)});else prompt('복사하세요',t)})})})()</script>`;
}

export function prepHubView(list, { refresh } = {}) {
  const byCat = new Map();
  for (const p of list) {
    if (!byCat.has(p.key)) byCat.set(p.key, { name_ko: p.name_ko, items: [] });
    byCat.get(p.key).items.push(p);
  }
  return `
  <nav class="crumb"><a href="../index.html">← 첫 화면</a></nav>
  <section class="sheet sheet-hub">
    <p class="prep-tag">바이어 미팅 전 북미 AI 노출 준비표</p>
    <h1>한국 AI는 아는데 북미 AI는 모르는 한국 브랜드 여권 ${list.length}장</h1>
    <p>한국 AI 추천 10위 안, 북미 AI 추천 15위 밖인 한국 브랜드마다 한 쪽짜리 준비표가 있습니다. 항목은 모두 GenRank 측정값(인용 사이트·대표 기사·AI별 언급 횟수·가중치)에서 계산했고, 매주 월요일 새 측정으로 다시 그립니다${refresh ? `(다음 ${esc(refresh)})` : ''}. 한국 브랜드는 영문 대응표(js/kr_brands.js)에 등록된 브랜드만 잇습니다.</p>
  </section>
  ${[...byCat.entries()].map(([key, g]) => `<section class="sheet sheet-hub">
    <h2>${esc(g.name_ko)} <a class="ext" href="../c/${esc(key)}.html">카테고리 상세</a> <a class="ext" href="${genrankCategory('en', key)}" target="_blank" rel="noopener">GenRank 북미</a></h2>
    <ol class="prep-list">${g.items.map((p) => `<li><a href="${prepFile(p.key, p.brand)}"><b>${esc(p.brand)}</b> <span>한국 AI ${p.kr_rank}위 ${esc(p.kr_name)} → 북미 15위 밖</span></a></li>`).join('')}</ol>
  </section>`).join('')}`;
}
