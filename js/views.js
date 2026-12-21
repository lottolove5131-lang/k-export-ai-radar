import {
  SIGNAL, SIGNAL_ORDER, SOURCE_TYPE, surfaceName, genrankCategory, genrankEntity, formatWeek, formatMonthEdition,
} from './labels.js';
import { typeRows, topSurfaces, leaderPhrase, matchesQuery, matchedBrand, bridgeRows, homeGap } from './calc.js';
import { prepBand, prepPath } from './prep.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const stamp = (signal) => `<span class="stamp stamp-${esc(signal)}">${esc(SIGNAL[signal]?.label || '')}</span>`;

function move(rank, previous) {
  if (previous == null) return '<span class="mv mv-new" title="이전 측정과 비교할 값 없음">–</span>';
  const d = previous - rank;
  if (d > 0) return `<span class="mv mv-up" title="이전 ${previous}위">▲${d}</span>`;
  if (d < 0) return `<span class="mv mv-down" title="이전 ${previous}위">▼${-d}</span>`;
  return '<span class="mv mv-same" title="이전과 같음">=</span>';
}

export function resultsView(index, { query, group }) {
  const list = index.categories.filter((c) => (group === 'all' || c.group === group) && matchesQuery(c, query));
  if (!list.length) {
    return `<p class="empty">「${esc(query)}」에 맞는 카테고리가 없습니다. 다른 말로 찾아보거나 <button type="button" class="link" data-clear>검색을 지우세요</button>.</p>`;
  }
  return SIGNAL_ORDER.map((s) => {
    const items = list.filter((c) => c.signal === s);
    if (!items.length) return '';
    return `<section class="band" aria-label="${esc(SIGNAL[s].label)}">
      <h3>${stamp(s)} <span>${esc(SIGNAL[s].short)} · ${items.length}개</span></h3>
      <ul class="cards">${items.map((c) => cardView(c, query)).join('')}</ul>
    </section>`;
  }).join('');
}

export function homeView(index, { query, group, watch, fresh }) {
  const count = (s) => index.categories.filter((c) => c.signal === s).length;
  const watched = index.categories.filter((c) => watch.includes(c.key));
  const freshNote = fresh.length
    ? `<p class="fresh" role="status">지난번 보신 뒤 <strong>${esc(fresh.join('·'))}</strong> 새 측정이 들어왔습니다.</p>`
    : '';

  return `
  ${prepBand(index)}

  <section class="hero">
    <p class="kicker">해외영업·수출 마케팅 담당자를 위한 화면</p>
    <h2 class="hero-q">근거: 미국 AI는 우리 카테고리에서<br>한국 브랜드를 추천할까?</h2>
    <p class="lede">북미 소비자가 ChatGPT·구글 AI·Claude 등 6곳에 「추천해 줘」라고 물을 때 한국 브랜드가 답에 나오는지,
      나온다면 어느 AI가 어떤 사이트를 근거로 말하는지 카테고리별로 보여 드립니다. 진출 카테고리를 고르거나 바이어 미팅을 준비할 때 쓰세요.</p>
    ${freshNote}
    <div class="tally" aria-label="카테고리 ${index.categories.length}개 판정">
      <div>${stamp('open')}<b>${count('open')}</b></div>
      <div>${stamp('niche')}<b>${count('niche')}</b></div>
      <div>${stamp('blank')}<b>${count('blank')}</b></div>
    </div>
    <p class="measure">북미 ${esc(formatMonthEdition(index.na_week))}(매달 측정) · 한국 ${esc(formatWeek(index.kr_week))}(매주 측정) · 출처: GenRank.com</p>
  </section>

  ${gapBand(index)}

  ${watched.length ? `<section class="band watch"><h3>내가 지켜보는 카테고리</h3><ul class="cards">${watched.map(cardView).join('')}</ul></section>` : ''}

  <section class="pick">
    <h2>1. 우리 회사 카테고리를 고르세요</h2>
    <label class="search"><span class="sr">카테고리 또는 브랜드 검색</span>
      <input id="q" type="search" placeholder="예: 라면, 선케어, Laneige, 스펙트라" value="${esc(query)}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="분야">
      ${[{ id: 'all', name: '전체' }, ...index.groups].map((g) =>
        `<button type="button" class="chip${g.id === group ? ' on' : ''}" data-group="${esc(g.id)}" aria-pressed="${g.id === group}">${esc(g.name)}</button>`).join('')}
    </div>
    <div id="results">${resultsView(index, { query, group })}</div>
  </section>`;
}


const grLinks = (key) => `<span class="grl">GenRank 원본: <a href="${genrankCategory('en', key)}" target="_blank" rel="noopener">북미 순위 ↗</a> · <a href="${genrankCategory('ko', key)}" target="_blank" rel="noopener">한국 순위 ↗</a></span>`;

const gapItem = ({ c, row }) => `<li><a href="#c/${esc(c.key)}"><b>${esc(c.name_ko)}</b>
      <span>한국 AI 1위 ${esc(row.kr_name)}</span><span class="miss">북미 AI 15위 밖</span></a>${grLinks(c.key)}</li>`;

function gapBand(index) {
  const gap = homeGap(index);
  if (!gap.length) return '';
  return `<section class="band gap">
    <h2>한국 1위, 미국 AI는 아직 모른다 · ${gap.length}개</h2>
    <p class="hint">한국 AI가 1위로 꼽은 한국 브랜드가 북미 AI 추천 15위 안에 없는 카테고리입니다. 국내에서 이긴 브랜드도 북미 AI 답에는 아직 안 나온다는 뜻이라, 진출 전에 북미 AI가 근거로 쓰는 사이트(상세 4번)부터 채워야 합니다.</p>
    <ul class="gaplist">${gap.slice(0, 4).map(gapItem).join('')}</ul>
    ${gap.length > 4 ? `<details class="more"><summary>나머지 ${gap.length - 4}개 더 보기</summary><ul class="gaplist">${gap.slice(4).map(gapItem).join('')}</ul></details>` : ''}
  </section>`;
}

function cardView(c, query = '') {
  const hit = matchedBrand(c, query);
  const best = c.best_korean
    ? `<span class="best">한국 브랜드 ${c.korean_count}개 · 최고 ${c.best_korean.rank}위 <b>${esc(c.best_korean.name)}</b></span>`
    : `<span class="best none">북미 1위 ${esc(c.na_leader || '-')}</span>`;
  return `<li><a class="card card-${esc(c.signal)}" href="#c/${esc(c.key)}">
    <span class="cname">${esc(c.name_ko)}</span>${best}
    <span class="kr">한국 AI 1위 ${esc(c.kr_leader || '-')}</span>${hit ? `<span class="hit">찾은 브랜드: ${esc(hit)}</span>` : ''}</a>${grLinks(c.key)}</li>`;
}

export function detailView(c, { watching }) {
  const na = c.na;
  const korean = na.top.filter((t) => t.korean);
  const sig = SIGNAL[na.signal];
  const verdict = korean.length
    ? `북미 AI 추천 ${na.top.length}위 안에 한국 브랜드 <b>${korean.length}개</b>, 가장 높은 것은 <b>${korean[0].rank}위 ${esc(korean[0].name)}</b>입니다.`
    : `북미 AI 추천 ${na.top.length}위 안에 한국 브랜드가 <b>없습니다</b>. 1위는 ${esc(na.top[0]?.name || '-')}입니다.`;

  return `
  <nav class="crumb"><a href="#">← 전체 카테고리</a></nav>
  <section class="verdict verdict-${esc(na.signal)}">
    <p class="kicker">${esc(c.name_en || '')}</p>
    <h1>${esc(c.name_ko)} ${stamp(na.signal)}</h1>
    <p class="say">${verdict}</p>
    <p class="advice">${esc(sig.advice)}</p>
    <div class="actions">
      <button type="button" class="btn" data-copy>바이어 미팅용 요약 복사</button>
      <button type="button" class="btn ghost" data-watch aria-pressed="${watching}">${watching ? '지켜보는 중 ✓' : '이 카테고리 지켜보기'}</button>
    </div>
    <p class="measure">북미 ${esc(formatMonthEdition(na.edition.week_start))} · 한국 ${esc(formatWeek(c.kr.edition.week_start))} · 출처: GenRank.com</p>
  </section>

  <section class="block">
    <h2>2. 같은 질문, 다른 답 — 북미 AI vs 한국 AI</h2>
    <p class="hint">같은 카테고리에서 각 나라 AI가 추천한 순서입니다. <mark>노란 줄</mark>이 한국 브랜드입니다. 화살표는 이전 측정 대비 변화입니다${na.edition.previous_week ? '' : '(북미는 첫 보관 판이라 다음 달 판부터 표시)'}. 순위와 카테고리 범위는 GenRank 원자료의 분류 그대로라 인접 제품이 섞일 수 있습니다. 판정은 한국 브랜드가 있는지만 봅니다.</p>
    <div class="twin">
      ${rankTable('북미 AI 추천', na.top, 'en', c.key, true)}
      ${rankTable('한국 AI 추천', c.kr.top, 'ko', c.key, false)}
    </div>
  </section>

  ${bridgeBlock(c)}

  ${surfaceBlock(na, korean)}
  ${sourceBlock(c, korean)}`;
}

function bridgeBlock(c) {
  const rows = bridgeRows(c.kr.top, c.na.top);
  if (!rows.length) return '';
  const missing = rows.filter((r) => r.na_rank == null);
  const say = missing.length === rows.length
    ? `한국 AI가 꼽은 한국 브랜드 ${rows.length}곳이 <b>모두</b> 북미 AI 추천 ${c.na.top.length}위 안에 없습니다. 국내 인지도가 북미 AI 답으로 이어지지 않는 카테고리입니다.`
    : missing.length
      ? `한국 AI가 꼽은 한국 브랜드 ${rows.length}곳 중 <b>${rows.length - missing.length}곳</b>만 북미 AI 추천에도 나옵니다.`
      : `한국 AI가 꼽은 한국 브랜드 ${rows.length}곳이 북미 AI 추천에도 <b>모두</b> 나옵니다.`;
  return `<section class="block">
    <h2>2-1. 한국에서 통하는 한국 브랜드, 북미 AI도 알까</h2>
    <p class="say">${say}</p>
    <table class="bridge"><thead><tr><th>한국 AI 추천</th><th>북미 AI 추천</th></tr></thead>
    <tbody>${rows.map((r) => `<tr class="${r.na_rank == null ? 'miss' : 'hit'}"><th>${r.kr_rank}위 ${esc(r.kr_name)}<small>${esc(r.brand)}</small></th>
      <td>${r.na_rank == null ? `${c.na.top.length}위 밖<small><a href="${prepPath(c.key, r.brand)}">수출 준비 체크리스트 →</a></small>` : `${r.na_rank}위 <small>${esc(r.na_name)}</small>`}</td></tr>`).join('')}</tbody></table>
    <p class="hint">한국 AI 추천 10위 안의 한국 브랜드를 영문 브랜드 이름(js/kr_brands.js 대응표)으로 북미 AI 추천 목록과 맞춰 본 결과입니다. 대응표에 없는 브랜드는 빠집니다. 출처: GenRank.com</p>
  </section>`;
}

function rankTable(title, rows, lang, key, showOrigin) {
  if (!rows.length) return `<div class="col"><h3>${esc(title)}</h3><p class="empty">이번 측정에서 순위가 나오지 않았습니다.</p></div>`;
  return `<div class="col">
    <h3>${esc(title)} <a class="ext" href="${genrankCategory(lang, key)}" target="_blank" rel="noopener">GenRank에서 보기 ↗</a></h3>
    <ol class="ranks">${rows.map((r) => `
      <li class="${r.korean ? 'kor' : ''}">
        <span class="rk">${r.rank}</span>${move(r.rank, r.previous_rank)}
        <a href="${genrankEntity(lang, r.slug)}" target="_blank" rel="noopener">${esc(r.name)}</a>${showOrigin && r.korean ? '<span class="kbadge">한국</span>' : ''}
        ${showOrigin && r.korean ? `<span class="why">한국 브랜드로 본 근거: <q>${esc(r.evidence)}</q></span>` : ''}
      </li>`).join('')}
    </ol></div>`;
}

function surfaceBlock(na, korean) {
  const rows = korean.length ? na.korean_by_surface : null;
  const base = rows || (na.leader_row ? na.surfaces.map((s, i) => ({
    model_id: s.model_id, name: s.name, weight: s.weight,
    mentions: na.leader_row.cells[i]?.mentions ?? 0, trials: na.leader_row.cells[i]?.trials ?? 0,
  })) : []);
  if (!base.length) return '';
  const max = Math.max(1, ...base.map((b) => b.mentions));
  const answers = Math.max(0, ...base.map((b) => b.trials));
  const top = topSurfaces(base);
  const leaders = leaderPhrase(top.leaders.map((l) => surfaceName(l)), top.max);
  const zero = base.filter((b) => b.trials > 0 && b.mentions === 0).map((b) => surfaceName(b));
  const who = rows ? '한국 브랜드' : `1위 ${esc(na.leader_row.name)}`;
  const summary = rows
    ? (top.max ? `한국 브랜드를 가장 자주 꺼낸 AI: <b>${esc(leaders)}</b>.${zero.length ? ` ${esc(zero.join('·'))}는 한 번도 꺼내지 않았습니다.` : ''}` : '이번 측정 표에서는 어느 AI도 이 한국 브랜드들을 답에 꺼내지 않았습니다.')
    : `한국 브랜드가 없어 대신 1위 브랜드가 AI별로 얼마나 나왔는지 보여 드립니다.`;
  return `<section class="block">
    <h2>3. 어느 AI가 한국 브랜드를 말하나</h2>
    <p class="say">${summary}</p>
    <ul class="bars" aria-label="AI 서비스별 ${who} 언급">
      ${base.map((b) => `<li>
        <span class="sname">${esc(surfaceName(b))}<small> 가중치 ${Math.round(b.weight)}</small></span>
        <span class="bar"><i style="width:${Math.min(100, (b.mentions / max) * 100)}%"></i></span>
        <span class="num">${b.trials ? `답 ${b.trials}개에서 ${b.mentions}회` : '이번 측정 없음'}</span></li>`).join('')}
    </ul>
    ${rows && na.korean_rows.length > 1 ? `<details class="more"><summary>한국 브랜드 ${na.korean_rows.length}개 브랜드별로 나눠 보기</summary>
      <div class="scroll"><table class="grid"><thead><tr><th>브랜드</th>${na.surfaces.map((s) => `<th>${esc(surfaceName(s))}</th>`).join('')}</tr></thead>
      <tbody>${na.korean_rows.map((r) => `<tr><th>${esc(r.name)}</th>${r.cells.map((c) => `<td>${c.mentions}/${c.trials}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>` : ''}
    <p class="hint">GenRank가 북미 ${esc(formatMonthEdition(na.window?.to_week))} 측정에서 AI마다 이 카테고리에서 받은 답 ${answers}개를 센 결과입니다. 답 하나에 한국 브랜드가 여럿 나오면 브랜드마다 1회씩 셉니다. 표본이 작으니 「경향」으로 읽으세요.</p>
  </section>`;
}

function typeBars(types, label) {
  const rows = typeRows(types);
  return `<div class="col"><h3>${esc(label)}</h3><ul class="bars thin">${rows.map((t) => `<li>
    <span class="sname">${t.type === 'rest' ? `그 밖 ${t.count}종` : esc(SOURCE_TYPE[t.type] || t.type)}</span>
    <span class="bar"><i style="width:${t.pct}%"></i></span>
    <span class="num">${t.pct}%</span></li>`).join('')}</ul></div>`;
}

function sourceBlock(c, korean) {
  const na = c.na;
  const domains = na.citations.domains || [];
  const focus = na.focus;
  const krTop = c.kr.citations.domains?.[0];
  const naTop = domains[0];
  const contrast = krTop && naTop && krTop.domain !== naTop.domain
    ? `한국 AI는 이 카테고리에서 <b>${esc(krTop.domain)}</b>를 가장 많이 근거로 썼고, 북미 AI는 <b>${esc(naTop.domain)}</b>를 가장 많이 썼습니다. 북미 홍보는 한국과 다른 사이트를 겨냥해야 합니다.`
    : '';
  return `<section class="block">
    <h2>4. 어디에 실려야 북미 AI가 말해 주나</h2>
    ${contrast ? `<p class="say">${contrast}</p>` : ''}
    ${domains.length ? `<h3>북미 AI가 이 카테고리에서 근거로 쓴 사이트</h3>
    <ol class="domains">${domains.map((d) => `<li>
      <span class="dom">${esc(d.domain)}</span><span class="tag">${esc(SOURCE_TYPE[d.type] || d.type)}</span>
      <span class="num">답 ${d.responses}개 · AI ${d.models}곳</span>
      ${d.top_url?.url ? `<a class="art" href="${esc(d.top_url.url)}" target="_blank" rel="noopener">${esc(d.top_url.title || d.top_url.url)}</a>` : ''}
    </li>`).join('')}</ol>` : '<p class="empty">이번 측정에서 인용된 사이트 기록이 없습니다.</p>'}
    ${focus && focus.sources.length ? `<h3>${focus.korean ? '한국 브랜드' : '1위 브랜드'} <b>${esc(focus.name)}</b>를 말한 답이 인용한 곳</h3>
      <p class="chipline">${focus.sources.map((s) => `<span>${esc(s.domain)} <small>${s.answers}</small></span>`).join('')}</p>
      ${focus.co_mentions.length ? `<p class="hint">같은 답에 함께 나온 브랜드(= 북미 AI가 보는 경쟁 상대): ${esc(focus.co_mentions.map((m) => m.name).join(', '))}</p>` : ''}` : ''}
    <div class="twin">
      ${na.citations.types.length ? typeBars(na.citations.types, '북미 AI가 인용한 사이트 종류') : ''}
      ${c.kr.citations.types.length ? typeBars(c.kr.citations.types, '한국 AI가 인용한 사이트 종류') : ''}
    </div>
    <p class="hint">사이트 종류 비율은 종류별 인용을 모두 더한 것을 100%로 놓고 반올림을 맞춘 값입니다. 출처 측정 주: 북미 ${esc(formatWeek(na.citations.week_start))} · 한국 ${esc(formatWeek(c.kr.citations.week_start))}. 출처: GenRank.com</p>
  </section>`;
}

export function memoText(c) {
  const na = c.na;
  const korean = na.top.filter((t) => t.korean);
  const lines = [
    `[${c.name_ko}] 북미 AI 추천 점검 — 출처: GenRank.com (북미 ${formatMonthEdition(na.edition.week_start)}, 한국 ${formatWeek(c.kr.edition.week_start)})`,
    `판정: ${SIGNAL[na.signal].label} — ${SIGNAL[na.signal].short}`,
    korean.length
      ? `북미 AI 추천 속 한국 브랜드: ${korean.map((k) => `${k.rank}위 ${k.name}`).join(', ')}`
      : `북미 AI 추천 ${na.top.length}위 안 한국 브랜드 없음`,
    `북미 1~3위: ${na.top.slice(0, 3).map((t) => t.name).join(', ')} / 한국 1~3위: ${c.kr.top.slice(0, 3).map((t) => t.name).join(', ')}`,
  ];
  if (korean.length) {
    const top = topSurfaces(na.korean_by_surface);
    if (top.max) lines.push(`한국 브랜드를 가장 자주 말한 AI: ${leaderPhrase(top.leaders.map((l) => surfaceName(l)), top.max)}`);
  }
  if (na.citations.domains.length) {
    lines.push(`북미 AI가 근거로 쓴 사이트: ${na.citations.domains.slice(0, 5).map((d) => d.domain).join(', ')}`);
  }
  lines.push(`자세히: ${genrankCategory('en', c.key)}`);
  lines.push('※ AI 추천 순서이며 판매·품질 순위가 아닙니다.');
  return lines.join('\n');
}
