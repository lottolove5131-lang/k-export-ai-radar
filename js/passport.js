import { surfaceName, genrankCategory, genrankEntity, formatWeek, formatMonthEdition, SOURCE_TYPE } from './labels.js';
import { prepPath, prepFile, brandSlug } from './prep.js';
import { tradeLine, uniqueBrands } from './trade.js';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const passFile = (key, brand) => `${key}--${brandSlug(brand)}.png`;
export const passPath = (key, brand) => `passport/${passFile(key, brand)}`;

const TILT = [-9, 6, -4, 8, -7, 3];
const EN = { 'serpapi/google-ai-overview': 'AI OVERVIEWS', 'serpapi/google-ai-mode': 'AI MODE', 'serpapi/bing-copilot': 'COPILOT', 'openai/gpt-6-luna': 'CHATGPT' };
const enName = (id, label) => EN[id] || (/claude/i.test(id) ? 'CLAUDE' : /gemini/i.test(id) ? 'GEMINI' : label.toUpperCase());

export function passportOf(s, entry, cat) {
  const cells = new Map((entry?.cells || []).map((c) => [c.model_id, c]));
  const slots = s.ai.map((a, i) => {
    const c = cells.get(a.model_id);
    const m = c ? c.mentions : 0;
    return { model_id: a.model_id, label: surfaceName(a), share: a.share, mentions: m, trials: c ? c.trials : null, stamped: m > 0, tilt: TILT[i % TILT.length] };
  });
  const stamped = slots.filter((x) => x.stamped);
  return {
    s, slots,
    stamps: stamped.length,
    weight: stamped.reduce((a, x) => a + x.share, 0),
    listed: !!entry,
    na_rank: entry ? entry.rank : null,
    na_entity: entry ? { name: entry.name, slug: entry.slug } : null,
    na_total: cat ? cat.total : null,
    mentions: entry?.total ? entry.total.mentions : 0,
    trials: entry?.total ? entry.total.trials : null,
  };
}

const mrzName = (t) => String(t).toUpperCase().normalize('NFKD').replace(/[^A-Z0-9]+/g, '<').replace(/^<|<$/g, '');
const pad = (t, n) => (t + '<'.repeat(n)).slice(0, n);

function mrz(p) {
  const s = p.s;
  const l1 = pad(`P<KOR${mrzName(s.brand)}<<${mrzName(s.name_en)}`, 44);
  const l2 = pad(`KR${String(s.kr_rank).padStart(2, '0')}<US${p.na_rank ? String(p.na_rank).padStart(3, '0') : 'XXX'}<<STAMP${p.stamps}<6<<WT${String(p.weight).padStart(3, '0')}<<${s.weeks.na.replace(/-/g, '')}`, 44);
  return [l1, l2];
}

function stampSvg(x) {
  const id = `arc-${x.model_id.replace(/[^a-z0-9]/gi, '')}`;
  const ink = x.share >= 17 ? 'ink-red' : 'ink-teal';
  return `<svg class="ppst ${ink}" viewBox="0 0 120 120" style="--tilt:${x.tilt}deg" role="img" aria-label="${esc(x.label)} 입국 도장: 답 ${x.trials}개 중 ${x.mentions}회 언급">
    <defs><path id="${id}" d="M 16 60 A 44 44 0 1 1 104 60"/><path id="${id}b" d="M 10 60 A 50 50 0 0 0 110 60"/></defs>
    <circle cx="60" cy="60" r="56" class="ring"/><circle cx="60" cy="60" r="38" class="ring thin"/>
    <text class="arc"><textPath href="#${id}" startOffset="50%" text-anchor="middle">ADMITTED · U.S.</textPath></text>
    <text x="60" y="62" text-anchor="middle" class="big">${x.mentions}/${x.trials}</text><text x="60" y="80" text-anchor="middle" class="tiny">MENTIONS</text>
    <text class="arc sm"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${esc(enName(x.model_id, x.label))}</textPath></text>
  </svg>`;
}

function slotHtml(x) {
  return `<li class="slot${x.stamped ? ' on' : ''}">
    <span class="slot-h"><b>${esc(x.label)}</b><i>비중 ${x.share}%</i></span>
    ${x.stamped ? stampSvg(x) : `<span class="void">입국 기록 없음${x.trials ? `<small>답 ${x.trials}개 중 0회</small>` : ''}</span>`}
    <span class="wbar" style="--w:${x.share}"></span>
  </li>`;
}

const EDITORIAL = ['media', 'other', 'reference'];

export function todayOf(p) {
  const s = p.s;
  const target = s.media.find((m) => EDITORIAL.includes(m.type) && m.url) || s.media.find((m) => m.url) || s.media[0] || null;
  const missing = p.slots.filter((x) => !x.stamped).sort((a, b) => b.share - a.share);
  const gap = p.listed && missing.length ? missing[0] : null;
  let why;
  if (!p.listed) why = `미국 AI 측정 목록 ${p.na_total}개에 이름이 없음 — 먼저 북미 AI가 이 품목에서 인용하는 글에 실려야 함`;
  else if (gap) why = `도장 ${p.stamps}/6 — 빠진 AI 중 가중치가 가장 큰 ${gap.label}(${gap.share}%)에 도장 없음`;
  else why = `도장 ${p.stamps}/6 — 언급 횟수를 늘릴 차례`;
  if (p.trade) why += `. ${tradeLine(p.trade)}`;
  return { target, why, gap };
}

const monthEn = (week) => {
  const d = new Date(`${week}T00:00:00+09:00`);
  d.setDate(d.getDate() + 3);
  return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'Asia/Seoul' });
};

export function mailEn(p) {
  const s = p.s;
  const { target } = todayOf(p);
  if (!target) return '';
  const art = target.url ? `your article "${target.title || target.domain}" (${target.url})` : `your ${s.name_en} coverage on ${target.domain}`;
  return [
    `Subject: ${s.brand} — a Korean ${s.name_en} brand for your next update`,
    '',
    `Hello ${target.domain} editorial team,`,
    '',
    `I am writing about ${art}.`,
    '',
    `${s.brand} is ranked #${s.kr_rank} in ${s.name_en} by AI assistants in Korea (GenRank.com, week of ${s.weeks.kr}). In North America it is ${p.listed ? `#${p.na_rank} of ${p.na_total} brands and products measured for the same category, and is mentioned by ${p.stamps} of 6 AI services` : `not yet among the ${p.na_total} brands and products measured for the same category`} (GenRank.com, ${monthEn(s.weeks.na)} edition).`,
    '',
    `If you are planning an update to this piece, we would be glad to share product details and send samples for your review.`,
    '',
    'Best regards,',
    '[Your name] / [Company] / [Email]',
  ].join('\n');
}

export function todayBox(p, { base = '../', compact = false } = {}) {
  const s = p.s;
  const { target, why } = todayOf(p);
  if (!target) return '';
  const id = `today-${s.key}--${brandSlug(s.brand)}`;
  const mail = mailEn(p);
  return `<section class="today" aria-labelledby="${id}-h">
    <p class="today-k">오늘 할 일 한 가지</p>
    <h2 id="${id}-h"><b>${esc(target.domain)}</b> 에디터에게 ${esc(s.brand)} 소개 메일 보내기</h2>
    <p class="today-why">${esc(why)}. 북미 AI가 이 품목 답에서 인용한 곳: <b>${esc(target.domain)}</b>${target.cat ? ` (답 ${target.cat.responses}개 · AI ${target.cat.models}곳)` : ''}.</p>
    ${target.url ? `<p class="today-art">AI가 인용한 글: <a href="${esc(target.url)}" target="_blank" rel="noopener">${esc(target.title || target.domain)}</a></p>` : ''}
    ${compact ? `<p class="today-go"><a class="btn" href="${base}${prepPath(s.key, s.brand)}#${id}">영문 메일 초안 보기·복사</a></p>` : `<details class="today-mail"><summary>영문 소개 메일 초안 <small>값은 GenRank 측정값, [ ] 칸만 채우면 됩니다</small></summary>
      <pre id="${id}-mail">${esc(mail)}</pre>
    </details>
    <p class="today-go noprint"><button type="button" class="btn" data-copy-mail="${id}-mail">메일 초안 복사</button> <label class="done"><input type="checkbox" class="tick" id="${id}-done"> 보냈음</label></p>`}
  </section>`;
}

export function verdictLine(p) {
  return `입국 도장 ${p.stamps}/6 · 가중치 기준 ${p.weight}%`;
}

export function passportCard(p, { base = '', link = true, compact = false } = {}) {
  const s = p.s;
  const [l1, l2] = mrz(p);
  const ent = (lang, slug, name) => (slug ? `<a href="${genrankEntity(lang, slug)}" target="_blank" rel="noopener">${esc(name)}</a>` : esc(name));
  const listed = p.listed
    ? `북미 측정 목록 ${p.na_total}개 중 <b>${p.na_rank}위</b> <small>(${ent('en', p.na_entity.slug, p.na_entity.name)})</small>`
    : `북미 측정 목록 ${p.na_total ?? ''}개 안에 <b>이름 없음</b> <small>(영문 브랜드명 기준)</small>`;
  return `<article class="passport${compact ? ' compact' : ''}" aria-label="${esc(s.brand)} 미국 AI 여권">
  <div class="pp-page pp-id">
    <p class="pp-issuer"><span lang="en">PASSPORT · KOREA</span><span>AI 여권</span></p>
    <div class="pp-idrow">
      <div class="pp-photo" aria-hidden="true"><span>${esc(s.brand.slice(0, 1))}</span></div>
      <dl class="pp-fields">
        <div><dt>성명 / Name</dt><dd class="pp-name">${esc(s.brand)}</dd></div>
        <div><dt>한국 이름</dt><dd>${esc(s.kr_name)}</dd></div>
        <div><dt>품목 / Category</dt><dd>${link ? `<a href="${genrankCategory('en', s.key)}" target="_blank" rel="noopener">${esc(s.name_ko)}</a>` : esc(s.name_ko)} <small>${esc(s.name_en)}</small></dd></div>
        <div><dt>북미 기록</dt><dd>${listed}</dd></div>
      </dl>
    </div>
    <div class="pp-issue">
      <svg class="ppst ink-navy home" viewBox="0 0 120 120" style="--tilt:-6deg" role="img" aria-label="발급국 도장: 한국 AI ${s.kr_rank}위">
        <defs><path id="home-${esc(brandSlug(s.brand))}" d="M 16 60 A 44 44 0 1 1 104 60"/></defs>
        <circle cx="60" cy="60" r="56" class="ring"/><circle cx="60" cy="60" r="38" class="ring thin"/>
        <text class="arc"><textPath href="#home-${esc(brandSlug(s.brand))}" startOffset="50%" text-anchor="middle">ISSUED · KOREA</textPath></text>
        <text x="60" y="73" text-anchor="middle" class="big xl">${s.kr_rank}위</text>
      </svg>
      <p>발급국 도장 · 한국 AI 추천 <b>${s.kr_rank}위</b><br><small>${link ? `<a href="${genrankCategory('ko', s.key)}" target="_blank" rel="noopener">GenRank 한국 ${esc(formatWeek(s.weeks.kr))}</a>` : esc(formatWeek(s.weeks.kr))}</small></p>
    </div>
    <p class="pp-mrz" aria-label="기계판독 줄"><span>${esc(l1)}</span><span>${esc(l2)}</span></p>
  </div>
  <div class="pp-page pp-visa">
    <p class="pp-issuer"><span lang="en">U.S. AI ENTRY · VISAS</span><span>미국 AI 입국 도장</span></p>
    <ol class="slots">${p.slots.map(slotHtml).join('')}</ol>
    <p class="pp-verdict"><b>입국 도장 <em>${p.stamps}/6</em> · 가중치 기준 <em>${p.weight}%</em></b><span>${p.listed ? `북미 AI 6곳 답 ${p.trials}개 중 이 브랜드 언급 ${p.mentions}회` : '북미 AI 6곳 답에서 이 브랜드 기록 없음'} · 측정 ${esc(formatMonthEdition(s.weeks.na))}${link ? ` · <a href="${genrankCategory('en', s.key)}" target="_blank" rel="noopener">GenRank 북미 순위</a>` : ''}</span></p>
  </div>
</article>`;
}

export function passportPage(p, sheetHtml, { callHtml = '' } = {}) {
  const s = p.s;
  const img = `../${passPath(s.key, s.brand)}`;
  const docs = s.media.slice(0, 3);
  return `
  <nav class="crumb noprint"><a href="../index.html">← 첫 화면</a> · <a href="index.html">여권 목록</a> · <a href="../c/${esc(s.key)}.html">${esc(s.name_ko)} 상세</a></nav>
  <section class="pp-wrap">
    <p class="pp-kicker">AI 입국심사 · ${esc(s.name_ko)}</p>
    <h1 class="pp-title">${esc(s.brand)}의 미국 AI 여권 <span>${esc(verdictLine(p))}</span></h1>
    <p class="since noprint" hidden></p>
    ${todayBox(p)}
    ${callHtml}
    ${passportCard(p)}
    <p class="pp-actions noprint"><a class="btn" href="${img}" download="${esc(passFile(s.key, s.brand))}">여권 그림 저장(PNG)</a> <a class="btn ghost" href="#sheet">뒷장: 미팅 전 준비표 ↓</a></p>
    <div class="pp-extra">
      <section class="pp-docs">
        <h2>비자 구비서류 <small>북미 AI가 이 품목 답에서 가장 많이 인용한 곳</small></h2>
        <ol>${docs.map((m) => `<li><b>${esc(m.domain)}</b> <span class="tag">${esc(SOURCE_TYPE[m.type] || m.type || '-')}</span>${m.cat ? `<span class="n">답 ${m.cat.responses}개 · AI ${m.cat.models}곳</span>` : ''}<span class="task">${esc(m.task)}</span></li>`).join('')}</ol>
        <p class="hint">자사 노출은 직접 확인할 곳입니다(GenRank 데이터에 자사 게재 여부는 없음). 측정 ${esc(formatWeek(s.weeks.cit))} · <a href="${genrankCategory('en', s.key)}" target="_blank" rel="noopener">GenRank 인용 출처</a></p>
      </section>
      <section class="pp-mates">
        <h2>동행인 <small>이 품목에서 이미 입국한 브랜드(북미 15위 안)</small></h2>
        <ol>${s.top3.map((t) => `<li><span class="r">${t.rank}위</span> <a href="${genrankEntity('en', t.slug)}" target="_blank" rel="noopener">${esc(t.name)}</a>${t.rank === 1 && s.leader ? ` <span class="n">답 ${s.leader.trials}개 중 ${s.leader.mentions}회</span>` : ''}</li>`).join('')}
        ${s.korean_in_na.slice(0, 3).map((k) => `<li class="kor"><span class="r">${k.rank}위</span> <a href="${genrankEntity('en', k.slug)}" target="_blank" rel="noopener">${esc(k.name)}</a> <span class="n">한국 브랜드 · 답 ${k.trials}개 중 ${k.mentions}회</span></li>`).join('')}</ol>
      </section>
    </div>
  </section>
  <script>document.querySelectorAll('[data-copy-mail]').forEach(function(b){b.addEventListener('click',function(){var t=document.getElementById(b.dataset.copyMail).textContent,l=b.textContent;function ok(){b.textContent='복사했습니다';setTimeout(function(){b.textContent=l},1800)}if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,function(){prompt('복사하세요',t)});else prompt('복사하세요',t)})})</script>
  <div id="sheet" class="pp-back"><p class="pp-kicker">여권 뒷장 · 미팅 전 준비표</p>${sheetHtml}</div>`;
}

export function passportStats(items) {
  const n = items.length;
  const all6 = items.filter((p) => p.stamps === 6).length;
  const zero = items.filter((p) => p.stamps === 0).length;
  const unlisted = items.filter((p) => !p.listed).length;
  const some = n - zero;
  const bySurface = new Map();
  for (const p of items) {
    for (const x of p.slots) {
      const e = bySurface.get(x.model_id) || { label: x.label, share: x.share, stamped: 0, total: 0 };
      e.total++;
      if (x.stamped) e.stamped++;
      bySurface.set(x.model_id, e);
    }
  }
  const surfaces = [...bySurface.values()].sort((a, b) => a.stamped - b.stamped || b.share - a.share);
  const dist = [0, 1, 2, 3, 4, 5, 6].map((k) => items.filter((p) => p.stamps === k).length);
  const totals = items.map((p) => p.na_total).filter(Boolean);
  const top1Unlisted = items.filter((p) => !p.listed && p.s.kr_rank === 1).length;
  const top1 = items.filter((p) => p.s.kr_rank === 1).length;
  const listedMax = Math.max(0, ...items.filter((p) => p.listed).map((p) => p.stamps));
  const uniq = uniqueBrands(items);
  return { uniq, n, all6, zero, unlisted, some, surfaces, dist, minTotal: Math.min(...totals), maxTotal: Math.max(...totals), top1Unlisted, top1, listedMax, listedZero: items.filter((p) => p.listed && p.stamps === 0).length };
}

function featured(items) {
  const top = [...items].filter((p) => p.listed).sort((a, b) => b.stamps - a.stamps || a.s.kr_rank - b.s.kr_rank).slice(0, 3);
  const zero = items.filter((p) => !p.listed && p.s.kr_rank === 1).slice(0, 3);
  return [...top, ...zero];
}

const FINDER = `<script>(function(){var q=document.getElementById('finder-q'),o=document.getElementById('finder-out');if(!q)return;var L=[].slice.call(document.querySelectorAll('#pick a')).map(function(a){return{h:a.getAttribute('href'),t:a.firstChild.textContent+' · '+a.dataset.c,k:(a.dataset.k||'')+' '+a.textContent}});q.addEventListener('input',function(){var v=q.value.trim().toLowerCase();o.innerHTML='';if(!v)return;L.filter(function(x){return x.k.toLowerCase().indexOf(v)>=0}).slice(0,8).forEach(function(x){var li=document.createElement('li'),a=document.createElement('a');a.href=x.h;a.textContent=x.t;li.appendChild(a);o.appendChild(li)});if(!o.children.length)o.innerHTML='<li>여권 86장 안에 없습니다</li>'})})()</script>`;

const AGAIN = `<section class="again-box" data-again aria-label="지난 연습과 다음 측정">
    <h2 class="again-h">지난 연습</h2>
    <ol class="again-list" data-again-list><li class="none">아직 통화 기록이 없습니다. 받기를 누르고 서너 번 답하면 이 기기에 남습니다.</li></ol>
    <p class="again-next">다음 측정: 한국 순위 매주 월요일 · 북미 도장 매달.</p>
    <p class="again-diff" data-again-diff>바뀐 도장·순위: 처음 방문이라 이번 값을 기준으로 저장합니다.</p>
    <p class="again-diff" data-again-fresh hidden></p>
  </section>`;

export function passportBand(items, sample, { base = '', tradeHtml = '', callHtml = '', findHtml = '' } = {}) {
  const st = passportStats(items);
  const stingy = st.surfaces[0];
  const generous = st.surfaces.at(-1);
  const max = Math.max(...st.dist, 1);
  const cats = [...new Set(items.map((p) => p.s.key))];
  return `<section class="pp-home">
  <h1 class="svc"><span class="svc-title">내일 만날 바이어가 오늘 밤 전화합니다</span>수출 담당자용 바이어 전화 연습, 영문 메일까지</h1>
  <p class="src-line"><b>출처: GenRank.com</b> 측정값과 AI 답변 원문 · <a href="https://www.genrank.com" target="_blank" rel="noopener">genrank.com</a></p>
  ${typeof callHtml === 'function' ? callHtml(`${findHtml}${AGAIN}`) : `${findHtml}${callHtml}${AGAIN}`}
  <p class="pp-kicker">통화 뒤에 나오는 근거 · 브랜드 여권</p>
  <p class="pp-lede pp-who">전화에서 받은 질문의 숫자가 여기 있습니다. 미국 AI 6곳이 우리 브랜드를 답에 꺼냈는지 도장으로 찍고, 오늘 할 일 한 가지와 인용 매체에 보낼 영문 메일 초안까지 이어 줍니다.</p>
  <form class="finder" role="search" onsubmit="return false">
    <label for="finder-q">브랜드 고르기 <small>브랜드 ${st.uniq.total}곳 · 여권 ${st.n}장 · 영문·한글</small></label>
    <input id="finder-q" type="search" placeholder="예: Torriden, 라운드랩, Orion" autocomplete="off">
    <ul class="finder-out" id="finder-out" aria-live="polite"></ul>
    <p class="finder-pick">${featured(items).map((p) => `<a href="${base}${prepPath(p.s.key, p.s.brand)}">${esc(p.s.brand)} <small>${esc(p.s.name_ko)}</small></a>`).join('')}<a class="all" href="#pick">여권 ${st.n}장 전부 ↓</a></p>
  </form>
  <ol class="three"><li><b>전화 한 통</b><span>바이어 질문에 답을 골라 리허설</span></li><li><b>여권 한 장</b><span>AI 6곳 입국 도장·가중치·한국 순위</span></li><li><b>후속 영문 메일</b><span>고른 답 그대로 초안, A4 한 장 메모까지</span></li></ol>
  <p class="again">한국 순위는 매주 월요일, 북미 도장은 매달 GitHub Actions가 GenRank에서 새로 받아 다시 그립니다. 다시 열면 지난 방문 뒤 바뀐 도장·순위를 맨 위에 보여 줍니다.</p>
  <p class="pp-kicker sample-k">예시 여권 · ${esc(sample.s.name_ko)} ${esc(sample.s.brand)}</p>
  ${passportCard(sample, { base })}
  <p class="pp-actions"><a class="btn" href="${base}${prepPath(sample.s.key, sample.s.brand)}">이 여권의 오늘 할 일·메일 초안</a> <a class="btn ghost" href="${base}${passPath(sample.s.key, sample.s.brand)}" download>여권 그림 저장(PNG)</a></p>
  <section class="pp-find" aria-labelledby="find-h">
    <h2 id="find-h">여권 ${st.n}장을 모아 보니 <small>브랜드 ${st.uniq.total}곳(품목마다 따로 센 장 수) · 북미 ${esc(formatMonthEdition(sample.s.weeks.na))} 측정 · 브랜드마다 AI 6곳 × 답 8개</small></h2>
    <ul class="facts">
      <li><b>브랜드 ${st.uniq.total}곳 중 ${st.uniq.unlisted}곳</b><span>이름으로 묶어 센 고유 브랜드 기준, 미국 AI 측정 목록(품목당 ${st.minTotal}~${st.maxTotal}개 브랜드·제품) 어디에도 이름이 없음. 한 품목이라도 나오면 「있음」으로 셈</span></li>
      <li><b>여권 ${st.n}장 중 ${st.unlisted}장</b><span>자기 품목의 미국 AI 측정 목록에 이름조차 없음 — 한국 AI 1위 여권 ${st.top1}장 중 ${st.top1Unlisted}장 포함</span></li>
      <li><b>여권 ${st.n - st.unlisted}장</b><span>목록에는 있지만 15위 밖 — 모두 도장 1개 이상, 6곳 전부에서 받은 여권은 ${st.all6}장(최다 ${st.listedMax}개)</span></li>
      <li><b>${esc(stingy.label)} ${stingy.stamped}장</b><span>${stingy.share === Math.max(...st.surfaces.map((x) => x.share)) ? `비중 ${stingy.share}%로 가장 큰 AI가 도장은 가장 적게 찍음` : `도장을 가장 적게 찍은 AI(비중 ${stingy.share}%)`}${st.surfaces[1] && st.surfaces[1].stamped === stingy.stamped ? `(${esc(st.surfaces[1].label)}도 ${stingy.stamped}장)` : ''} — 가장 많이 찍은 ${esc(generous.label)}는 ${generous.stamped}장</span></li>
    </ul>
    <figure class="dist"><figcaption>도장 개수별 여권 수</figcaption>
      <ol>${st.dist.map((v, k) => `<li style="--h:${Math.round((v / max) * 100)}"><span class="v">${v}</span><span class="bar"></span><span class="k">${k}개</span></li>`).join('')}</ol>
    </figure>
    <table class="by-ai"><caption>AI 서비스별 도장 찍어 준 여권 수 (${st.n}장 중)</caption><tbody>
      ${st.surfaces.map((x) => `<tr><th>${esc(x.label)} <small>비중 ${x.share}%</small></th><td><span class="hb" style="--w:${Math.round((x.stamped / st.n) * 100)}"></span>${x.stamped}장</td></tr>`).join('')}
    </tbody></table>
  </section>
  ${tradeHtml}
  <section id="pick" class="pp-pick">
    <h2>브랜드 고르기 <small>여권 ${st.n}장 · 도장 많은 순</small></h2>
    ${[...cats].sort((x, y) => Math.max(...items.filter((p) => p.s.key === y).map((p) => p.stamps)) - Math.max(...items.filter((p) => p.s.key === x).map((p) => p.stamps))).map((key) => { const g = items.filter((p) => p.s.key === key).sort((a, b) => b.stamps - a.stamps || a.s.kr_rank - b.s.kr_rank); return `<div class="pick-row"><b>${esc(g[0].s.name_ko)}</b><span>${g.map((p) => `<a href="${base}${prepPath(p.s.key, p.s.brand)}" data-k="${esc(p.s.kr_name)} ${esc(p.s.name_ko)}" data-c="${esc(p.s.name_ko)} · 도장 ${p.stamps}/6">${esc(p.s.brand)}<i class="dots" aria-label="도장 ${p.stamps}개">${'●'.repeat(p.stamps)}${'○'.repeat(6 - p.stamps)}</i></a>`).join('')}</span></div>`; }).join('')}
  </section>
  ${FINDER}
  <p class="verify-line">숫자 출처: GenRank.com API(북미 순위·AI별 언급·인용 출처, 한국 순위). 화면 숫자와 API 응답 대조 36/36 — <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/VERIFY.md" target="_blank" rel="noopener">docs/VERIFY.md</a> · AI 추천 순서이며 판매·품질 순위가 아닙니다.</p>
</section>`;
}

export function passportHub(items) {
  const cats = [...new Set(items.map((p) => p.s.key))];
  return `<nav class="crumb"><a href="../index.html">← 첫 화면</a></nav>
  <section class="pp-wrap"><p class="pp-kicker">AI 입국심사</p><h1 class="pp-title">미국 AI 여권 ${items.length}장 <span>도장 많은 순</span></h1>
  ${cats.map((key) => { const g = items.filter((p) => p.s.key === key).sort((a, b) => b.stamps - a.stamps || a.s.kr_rank - b.s.kr_rank); return `<div class="pick-row"><b>${esc(g[0].s.name_ko)}</b><span>${g.map((p) => `<a href="${prepFile(p.s.key, p.s.brand)}">${esc(p.s.brand)}<i class="dots" aria-label="도장 ${p.stamps}개">${'●'.repeat(p.stamps)}${'○'.repeat(6 - p.stamps)}</i></a>`).join('')}</span></div>`; }).join('')}
  </section>`;
}
