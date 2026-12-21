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
      if (r.na_rank == null) out.push({ key: c.key, name_ko: c.name_ko, brand: r.brand, kr_rank: r.kr_rank, kr_name: r.kr_name });
    }
  }
  return out;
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

export function prepSheet(c, row, siteCount = 5) {
  const na = c.na;
  const b = krBrandOf(row.kr_name);
  const names = b ? b.en : [row.brand];
  const inText = (text) => names.some((e) => hasWord(String(text || ''), e));
  const sites = (na.citations.domains || []).slice(0, siteCount).map((d) => ({
    domain: d.domain, type: d.type, responses: d.responses, models: d.models,
    title: d.top_url?.title || '', url: d.top_url?.url || '', title_has_brand: inText(d.top_url?.title),
  }));
  const focus = na.focus && na.focus.sources?.length ? {
    name: na.focus.name, slug: na.focus.slug, korean: !!na.focus.korean, weeks: na.focus.window?.weeks || null,
    rank: na.top.find((t) => t.slug === na.focus.slug)?.rank ?? null,
    sources: na.focus.sources.slice(0, siteCount).map((s) => ({ domain: s.domain, answers: s.answers, surfaces: s.surfaces })),
    overlap: na.focus.sources.slice(0, siteCount).filter((s) => sites.some((x) => x.domain === s.domain)).map((s) => s.domain),
  } : null;
  const co = (na.focus?.co_mentions || []).find((m) => inText(m.name)) || null;
  const lr = na.leader_row && na.leader_row.slug === na.top[0]?.slug ? na.leader_row : null;
  const answersBy = new Map((na.citations.answers || []).map((a) => [a.model_id, a]));
  const krBy = new Map((na.korean_by_surface || []).map((k) => [k.model_id, k]));
  const hasKorean = na.top.some((t) => t.korean);
  const ai = na.surfaces.map((s, i) => {
    const cell = lr?.cells[i];
    const ans = answersBy.get(s.model_id);
    const kr = hasKorean ? krBy.get(s.model_id) : null;
    return {
      model_id: s.model_id, name: s.name, weight: s.weight,
      leader_mentions: cell?.mentions ?? null, leader_trials: cell?.trials ?? null,
      korean_mentions: kr ? kr.mentions : null, korean_trials: kr ? kr.trials : null,
      cited: ans ? ans.cited_answers : null, answers: ans ? ans.answers : null,
    };
  });
  const measured = ai.filter((a) => a.leader_trials);
  const leaderMax = Math.max(0, ...measured.map((a) => a.leader_mentions));
  const krRow = c.kr.top.find((t) => t.rank === row.kr_rank) || {};
  const krDomains = (c.kr.citations.domains || []).map((d) => d.domain);
  const naDomains = (na.citations.domains || []).map((d) => d.domain);
  return {
    key: c.key, name_ko: c.name_ko, name_en: c.name_en,
    brand: row.brand, kr_rank: row.kr_rank, kr_name: row.kr_name, kr_slug: krRow.slug || null,
    kr_previous: krRow.previous_rank ?? null, kr_previous_week: c.kr.edition.previous_week || null,
    na_previous_week: na.edition.previous_week || null,
    na_size: na.top.length, na_last: na.top.at(-1)?.name || null,
    top3: na.top.slice(0, 3).map((t) => ({ rank: t.rank, name: t.name, slug: t.slug, korean: t.korean })),
    leader: lr ? { name: lr.name, mentions: lr.total.mentions, trials: lr.total.trials } : null,
    korean_in_na: (na.korean_rows || []).map((r) => ({ name: r.name, slug: r.slug, rank: r.rank, mentions: r.total.mentions, trials: r.total.trials })),
    sites, focus, co_mention: co ? { name: co.name, answers: co.answers, with: na.focus.name } : null,
    ai,
    ai_leader_top: measured.filter((a) => leaderMax > 0 && a.leader_mentions === leaderMax).map((a) => a.model_id),
    ai_korean_zero: hasKorean ? ai.filter((a) => a.korean_trials > 0 && a.korean_mentions === 0).map((a) => a.model_id) : [],
    kr_domains: krDomains, na_domains: naDomains,
    shared_domains: krDomains.filter((d) => naDomains.includes(d)),
    weeks: { na: na.edition.week_start, kr: c.kr.edition.week_start, cit: na.citations.week_start },
  };
}

function krChange(s) {
  if (!s.kr_previous_week) return '한국은 이번 주가 첫 측정이라 비교할 지난주 값이 없습니다.';
  const when = `지난 측정(${formatWeek(s.kr_previous_week)})`;
  if (s.kr_previous == null) return `한국 AI: ${when}에는 10위 안에 없다가 이번 주 <b>${s.kr_rank}위</b>로 새로 들어왔습니다.`;
  const d = s.kr_previous - s.kr_rank;
  if (d > 0) return `한국 AI: ${when} ${s.kr_previous}위 → 이번 주 <b>${s.kr_rank}위(▲${d})</b>.`;
  if (d < 0) return `한국 AI: ${when} ${s.kr_previous}위 → 이번 주 <b>${s.kr_rank}위(▼${-d})</b>.`;
  return `한국 AI: ${when}과 같은 <b>${s.kr_rank}위</b>.`;
}

const box = (id, label) => `<input type="checkbox" class="tick" id="${esc(id)}" aria-label="${esc(label)} 완료 표시">`;
const findLink = (domain, s) => `https://www.google.com/search?q=${encodeURIComponent(`site:${domain} ${s.name_en}`)}`;

export function prepBand(index) {
  const list = prepList(index);
  if (!list.length) return '';
  const cats = [...new Set(list.map((p) => p.key))];
  const sample = list.filter((p) => p.kr_rank === 1).slice(0, 5);
  const gr = (key) => `<a class="grl" href="${genrankCategory('en', key)}" target="_blank" rel="noopener">GenRank 북미 순위 ↗</a>`;
  return `<section class="prep-band">
    <p class="prep-tag">해외영업·수출 담당자용 · 바이어 미팅 전 한 장</p>
    <h1>브랜드를 고르면, 미국 AI 답에 실리기 위해 할 일이 한 장으로 나옵니다</h1>
    <p class="prep-lede">한국 AI는 추천하는데 북미 AI(ChatGPT·구글 AI·Claude 등 6곳)는 15위 안에 꺼내지 않는 한국 브랜드 <b>${list.length}개</b>(${cats.length}개 카테고리). 브랜드마다 북미 AI가 실제로 인용한 사이트와 기사, 북미 1위와의 언급 차이, 빠진 AI를 GenRank.com 측정값으로 뽑아 인쇄용 한 쪽으로 만들었습니다. 체크 표시는 이 기기에 남고, 매주 월요일 새 측정으로 다시 그립니다.</p>
    <ol class="prep-list">${sample.map((p) => `<li><a href="${prepPath(p.key, p.brand)}"><b>${esc(p.brand)}</b> <span>${esc(p.name_ko)} · 한국 AI ${p.kr_rank}위 → 북미 15위 밖</span></a>${gr(p.key)}</li>`).join('')}</ol>
    <details class="pick-brand"><summary>브랜드 ${list.length}개 전부에서 고르기</summary>
      ${cats.map((key) => { const g = list.filter((p) => p.key === key); return `<p class="pb-row"><b>${esc(g[0].name_ko)}</b> ${g.map((p) => `<a href="${prepPath(p.key, p.brand)}">${esc(p.brand)}</a>`).join(' · ')} ${gr(key)}</p>`; }).join('')}
    </details>
    <p><a class="prep-all" href="prep/index.html">체크리스트 목록 쪽으로 →</a></p>
    <p class="verify-line">화면 숫자 = GenRank API 응답: 36개 카테고리 전부 북미 순위·한국 순위·인용 사이트·측정 주 일치(36/36) — <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/VERIFY.md" target="_blank" rel="noopener">대조 결과 docs/VERIFY.md</a></p>
    <p class="measure">아래는 이 체크리스트의 근거가 되는 카테고리별 판정과 순위입니다. 출처: GenRank.com</p>
  </section>`;
}

export function prepView(s, { refresh } = {}) {
  const lead = s.leader;
  const topSite = s.sites[0];
  const sn = (a) => surfaceName(a);
  const leaderAi = s.ai.filter((a) => s.ai_leader_top.includes(a.model_id)).map(sn);
  const zeroAi = s.ai.filter((a) => s.ai_korean_zero.includes(a.model_id)).map(sn);
  const id = (n) => `${s.key}--${brandSlug(s.brand)}-${n}`;
  const ent = (lang, slug, name) => slug ? `<a href="${genrankEntity(lang, slug)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name);
  return `
  <nav class="crumb noprint"><a href="index.html">← 체크리스트 ${''}전체</a> · <a href="../c/${esc(s.key)}.html">${esc(s.name_ko)} 상세</a> · <a href="../index.html">첫 화면</a></nav>
  <article class="sheet">
  <header class="sheet-head">
    <p class="prep-tag">바이어 미팅 전 수출 준비 체크리스트 · ${esc(s.name_ko)} (${esc(s.name_en)})</p>
    <h1>${esc(s.brand)}<small>${esc(s.kr_name)}</small></h1>
    <p class="say">한국 AI 추천 <b>${s.kr_rank}위</b> → 북미 AI 추천 <b>${s.na_size}위 밖</b>. 북미 1위는 ${ent('en', s.top3[0]?.slug, s.top3[0]?.name || '-')}${lead ? `(AI 답 ${lead.trials}개 중 ${lead.mentions}회 언급)` : ''}입니다.</p>
    <dl class="sheet-meta">
      <div><dt>지난 측정 대비</dt><dd>${krChange(s)} ${s.na_previous_week ? '' : '북미는 매달 측정하는 첫 보관 판이라 변화는 다음 판부터 적습니다.'}</dd></div>
      <div><dt>측정</dt><dd>북미 ${esc(formatMonthEdition(s.weeks.na))} · 한국 ${esc(formatWeek(s.weeks.kr))} · 인용 사이트 ${esc(formatWeek(s.weeks.cit))}</dd></div>
      <div><dt>갱신</dt><dd>매주 월요일 12:00(KST) GitHub Actions가 GenRank 새 측정을 받아 이 쪽을 다시 그립니다(북미 월간 판은 매달 3일)${refresh ? `. 다음 갱신 ${esc(refresh)}` : ''}.</dd></div>
      <div><dt>출처</dt><dd>GenRank.com — <a href="${genrankCategory('en', s.key)}" target="_blank" rel="noopener">북미 카테고리 순위</a> · <a href="${genrankCategory('ko', s.key)}" target="_blank" rel="noopener">한국 카테고리 순위</a>${s.kr_slug ? ` · <a href="${genrankEntity('ko', s.kr_slug)}" target="_blank" rel="noopener">${esc(s.kr_name)} 한국 페이지</a>` : ''}. 숫자는 모두 저장된 API 응답(data/categories/${esc(s.key)}.json)에서 계산했습니다.</dd></div>
    </dl>
    <p class="noprint"><button type="button" class="btn" onclick="window.print()">인쇄·PDF로 저장</button></p>
  </header>

  <section class="step">
    <h2>1. 먼저 올릴 곳 — 북미 AI가 이 카테고리에서 가장 많이 인용한 사이트 ${s.sites.length}곳</h2>
    <p class="say">${topSite ? `1순위 <b>${esc(topSite.domain)}</b>: 북미 AI 답 ${topSite.responses}개, AI ${topSite.models}곳이 인용. ` : ''}대표 기사는 북미 AI가 실제로 근거로 든 글이고, 그 제목에 브랜드 이름(${esc(s.brand)})이 있는지 함께 적었습니다.</p>
    <ol class="todo">${s.sites.map((d, i) => `<li>
      ${box(id(`s${i}`), d.domain)}<label for="${esc(id(`s${i}`))}"><b class="dom">${esc(d.domain)}</b> <span class="tag">${esc(SOURCE_TYPE[d.type] || d.type)}</span> <span class="num">답 ${d.responses}개 · AI ${d.models}곳</span></label>
      ${d.url ? `<a class="art" href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title || d.url)}</a>` : ''}
      <span class="note ${d.title_has_brand ? 'yes' : 'no'}">대표 기사 제목에 ${esc(s.brand)} ${d.title_has_brand ? '있음' : '없음'}</span>
      <a class="go noprint" href="${findLink(d.domain, s)}" target="_blank" rel="noopener">이 사이트의 ${esc(s.name_en)} 글 찾기 ↗</a>
    </li>`).join('')}</ol>
  </section>

  ${s.focus ? `<section class="step">
    <h2>2. ${s.focus.korean ? '먼저 간 한국 브랜드' : '북미 1위 브랜드'} ${ent('en', s.focus.slug, s.focus.name)}${s.focus.rank ? `(북미 ${s.focus.rank}위)` : ''}가 실린 곳</h2>
    <p class="say">${esc(s.focus.name)} 이름이 나온 북미 AI 답이 인용한 사이트입니다${s.focus.weeks ? `(최근 ${s.focus.weeks}주)` : ''}. ${s.focus.overlap.length ? `1번과 겹치는 곳 <b>${esc(s.focus.overlap.join(', '))}</b>는 두 번 확인된 곳이라 우선순위가 가장 높습니다.` : '1번 목록과 겹치는 곳은 없습니다.'}</p>
    <ol class="todo">${s.focus.sources.map((d, i) => `<li>${box(id(`f${i}`), d.domain)}<label for="${esc(id(`f${i}`))}"><b class="dom">${esc(d.domain)}</b> <span class="num">${esc(s.focus.name)} 나온 답 ${d.answers}개 · AI ${d.surfaces}곳</span></label></li>`).join('')}</ol>
  </section>` : ''}

  <section class="step">
    <h2>3. 따라잡을 차이 — 북미 1~3위와 ${esc(s.brand)}</h2>
    <table class="sheet-t"><tbody>
    ${s.top3.map((t) => `<tr><th>북미 ${t.rank}위 ${ent('en', t.slug, t.name)}${t.korean ? ' <small>한국 브랜드</small>' : ''}</th><td>${t.rank === 1 && lead ? `AI 답 ${lead.trials}개 중 ${lead.mentions}회` : '-'}</td></tr>`).join('')}
    ${s.korean_in_na.map((k) => `<tr class="kor"><th>북미 ${k.rank}위 ${ent('en', k.slug, k.name)} <small>같은 카테고리 한국 브랜드</small></th><td>AI 답 ${k.trials}개 중 ${k.mentions}회</td></tr>`).join('')}
    <tr class="miss"><th>${esc(s.brand)} <small>한국 AI ${s.kr_rank}위</small></th><td>${s.na_size}위 밖${s.na_last ? ` (15위 ${esc(s.na_last)})` : ''}</td></tr>
    </tbody></table>
    ${s.co_mention ? `<p class="say">북미 AI 답에서 ${esc(s.co_mention.name)} 이름이 ${esc(s.co_mention.with)} 옆에 <b>같은 답으로 ${s.co_mention.answers}회</b> 함께 나왔습니다(GenRank 브랜드 그래프). 이름은 이미 오르내리지만 15위 안에는 들지 못한 상태입니다.</p>` : `<p class="hint">${esc(s.focus?.name || '1위 브랜드')}와 같은 답에 함께 나온 브랜드 목록(GenRank 브랜드 그래프)에도 ${esc(s.brand)} 이름은 없습니다.</p>`}
  </section>

  <section class="step">
    <h2>4. AI 서비스별로 어디서 빠졌나</h2>
    <p class="say">${leaderAi.length ? `북미 1위가 가장 자주 나온 AI: <b>${esc(leaderAi.join('·'))}</b>. ` : ''}${s.korean_in_na.length ? (zeroAi.length ? `이 카테고리 한국 브랜드를 한 번도 꺼내지 않은 AI: <b>${esc(zeroAi.join('·'))}</b>.` : '이 카테고리 한국 브랜드는 측정된 AI 모두에서 한 번 이상 나왔습니다.') : '북미 AI 15위 안에 한국 브랜드가 없어 6곳 모두에서 빠져 있습니다.'}</p>
    <div class="scroll"><table class="sheet-t ai"><thead><tr><th>AI (가중치)</th><th>1위 언급</th>${s.korean_in_na.length ? '<th>한국 브랜드</th>' : ''}<th>출처 단 답</th></tr></thead><tbody>
    ${s.ai.map((a) => `<tr><th>${esc(sn(a))} <small>${Math.round(a.weight)}</small></th><td>${a.leader_trials ? `${a.leader_mentions}/${a.leader_trials}` : '측정 없음'}</td>${s.korean_in_na.length ? `<td>${a.korean_trials ? `${a.korean_mentions}/${a.korean_trials}` : '측정 없음'}</td>` : ''}<td>${a.answers ? `${a.cited}/${a.answers}` : '-'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint">m/n = 그 AI가 받은 답 n개 중 언급(또는 출처 인용)이 있었던 횟수. 가중치가 큰 AI일수록 GenRank 순위에 크게 반영됩니다.</p>
  </section>

  <section class="step">
    <h2>5. 한국에서 쓰던 근거 사이트가 북미에서도 통하나</h2>
    <p class="say">한국 AI가 이 카테고리에서 인용한 상위 ${s.kr_domains.length}곳(${esc(s.kr_domains.slice(0, 4).join(', '))}${s.kr_domains.length > 4 ? ' 등' : ''}) 중 북미 AI 인용 상위 ${s.na_domains.length}곳과 겹치는 곳은 <b>${s.shared_domains.length}곳</b>${s.shared_domains.length ? `(${esc(s.shared_domains.join(', '))})` : ''}입니다. ${s.shared_domains.length ? '' : '국내 홍보 자료를 그대로 옮기면 북미 AI 근거에는 닿지 않습니다.'}</p>
  </section>
  <p class="hint">AI 추천 순서는 판매·품질 순위가 아닙니다. 북미 표본은 AI 한 곳당 답 2~12개라 「경향」으로 읽으세요.</p>
  </article>
  <script>document.querySelectorAll('input.tick').forEach(function(b){try{b.checked=localStorage.getItem('radar.tick.'+b.id)==='1';b.addEventListener('change',function(){localStorage.setItem('radar.tick.'+b.id,b.checked?'1':'0')})}catch(e){}})</script>`;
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
    <p class="prep-tag">바이어 미팅 전 수출 준비 체크리스트</p>
    <h1>한국 AI는 아는데 북미 AI는 모르는 한국 브랜드 ${list.length}개</h1>
    <p>한국 AI 추천 10위 안, 북미 AI 추천 15위 밖인 한국 브랜드마다 한 쪽짜리 체크리스트가 있습니다. 항목은 모두 GenRank 측정값(인용 사이트·대표 기사·AI별 언급 횟수)에서 계산했고, 매주 월요일 새 측정으로 다시 그립니다${refresh ? `(다음 ${esc(refresh)})` : ''}.</p>
  </section>
  ${[...byCat.entries()].map(([key, g]) => `<section class="sheet sheet-hub">
    <h2>${esc(g.name_ko)} <a class="ext" href="../c/${esc(key)}.html">카테고리 상세</a> <a class="ext" href="${genrankCategory('en', key)}" target="_blank" rel="noopener">GenRank 북미 ↗</a></h2>
    <ol class="prep-list">${g.items.map((p) => `<li><a href="${prepFile(p.key, p.brand)}"><b>${esc(p.brand)}</b> <span>한국 AI ${p.kr_rank}위 ${esc(p.kr_name)} → 북미 15위 밖</span></a></li>`).join('')}</ol>
  </section>`).join('')}`;
}
