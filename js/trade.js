const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const BRAND_CHECK_URL = 'https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/BRAND_CHECK.md';
export const COMTRADE_PAGE = 'https://comtradeplus.un.org/';

export function usd(v) {
  if (v == null) return '-';
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}억 달러`;
  if (v >= 1e4) return `${Math.round(v / 1e4).toLocaleString('ko-KR')}만 달러`;
  return `${Math.round(v).toLocaleString('ko-KR')}달러`;
}

export const hsLabel = (hs) => hs.map((h) => (h.length > 4 ? `${h.slice(0, 4)}.${h.slice(4)}` : h)).join('+');

export function tradeOf(key, map, trade) {
  const m = map?.categories?.[key];
  if (!m || !m.hs.length || !trade) return null;
  const vals = m.hs.map((h) => trade.value_usd[h]);
  if (vals.some((v) => v == null)) return null;
  return { hs: m.hs, label: hsLabel(m.hs), value: vals.reduce((a, b) => a + b, 0), year: trade.year, shared: m.shared || null, why: m.why, url: trade.url, fetched: new Date(new Date(trade.fetched_at).getTime() + 9 * 3600e3).toISOString().slice(0, 10) };
}

export function tradeLine(t) {
  if (!t) return '';
  return `이 품목(HS ${t.label}) ${t.year}년 한국 대미 수출 ${usd(t.value)}${t.shared ? `(${t.shared})` : ''}`;
}

export const brandKey = (name) => String(name).toLowerCase().replace(/[^a-z0-9가-힣]/g, '');

export function uniqueBrands(items) {
  const m = new Map();
  for (const p of items) {
    const k = brandKey(p.s.brand);
    m.set(k, p.listed || m.get(k) === 'yes' ? 'yes' : p.found || 'unsure');
  }
  const all = [...m.values()];
  const n = (s) => all.filter((x) => x === s).length;
  return { total: m.size, listed: n('yes'), unlisted: n('no'), unsure: n('unsure') };
}

export function tradeRows(items, cats, map, trade) {
  const rows = [];
  const byHs = new Map();
  for (const [key, c] of Object.entries(cats)) {
    const t = tradeOf(key, map, trade);
    if (!t) continue;
    const ps = items.filter((p) => p.s.key === key);
    const g = byHs.get(t.label) || { keys: [], names: [], t, n: 0, listed: 0, stamps: 0, krTop: 0, ps: [] };
    g.ps.push(...ps);
    g.keys.push(key); g.names.push(c.name_ko);
    g.n += ps.length; g.listed += ps.filter((p) => p.listed).length; g.stamps += ps.reduce((a, p) => a + p.stamps, 0);
    g.krTop += (c.na.korean_rows || []).length;
    byHs.set(t.label, g);
  }
  for (const g of byHs.values()) rows.push({ ...g, ...(() => { const u = uniqueBrands(g.ps); return { nb: u.total, nl: u.listed, nn: u.unlisted, nu: u.unsure }; })(), key: g.keys[0], name_ko: g.keys.length > 1 ? `${g.t.shared.replace(/ 공유$/, '')}(${g.names.join('·')})` : g.names[0] });
  return rows.sort((a, b) => b.t.value - a.t.value || a.name_ko.localeCompare(b.name_ko));
}

export function tradeSection(rows, { mapped, total, base = '' }) {
  if (!rows.length) return '';
  const withP = rows.filter((r) => r.n > 0);
  const big = withP[0];
  const zeroCats = withP.filter((r) => r.listed === 0);
  const zeroSum = zeroCats.reduce((a, r) => a + r.t.value, 0);
  const open = rows.filter((r) => r.krTop > 0);
  const openNames = open.flatMap((r) => r.keys.length > 1 ? [r.name_ko.split('(')[0]] : [r.name_ko]);
  const trade = rows[0].t;
  return `<section class="pp-trade" aria-labelledby="trade-h">
    <h2 id="trade-h">대미 수출액 × 미국 AI 입국 도장 <small>서로 다른 두 데이터를 엮음: UN Comtrade ${trade.year}년 한국→미국 수출(HS 품목 전체) × GenRank 미국 AI 측정. ${mapped}/${total}개 품목만 HS가 분명히 대응합니다.</small></h2>
    <ul class="facts">
      ${big ? `<li><b>${esc(big.name_ko.split('(')[0])} ${usd(big.t.value)}</b><span>여권이 있는 품목 중 대미 수출이 가장 큰 곳(HS ${esc(big.t.label)}) — 한국 AI 상위 브랜드 ${big.nb}곳(품목마다 다시 센 여권은 ${big.n}장) 중 미국 AI 목록에서 이름을 찾은 곳 ${big.nl}곳, 찾지 못한 곳 ${big.nn}곳(모든 품목의 목록에서 찾음)</span></li>` : ''}
      <li><b>${zeroCats.length}개 HS 품목 · ${usd(zeroSum)}</b><span>대미 수출은 있는데 한국 AI 상위 브랜드가 그 품목의 미국 AI 목록에 한 곳도 없는 품목(${esc(zeroCats.map((r) => r.name_ko).join('·'))})</span></li>
      <li><b>${open.length}개 HS 품목</b><span>대응 품목 중 북미 AI 15위 안에 한국 브랜드가 이미 있는 곳(${esc(openNames.join('·'))}) — 아래 표의 「15위 안 한국」 칸</span></li>
    </ul>
    <div class="scroll"><table class="trade-t"><thead><tr><th>품목 (HS)</th><th>${trade.year} 대미 수출</th><th>여권</th><th>미국 AI 목록</th><th>15위 안<br>한국</th></tr></thead><tbody>
      ${rows.map((r) => `<tr${r.n && !r.listed ? ' class="zero"' : ''}><th>${r.keys.length > 1 ? `${esc(r.name_ko.split('(')[0])}<small class="mem">${esc(r.names.join('·'))}</small>` : `<a href="${base}c/${esc(r.key)}.html">${esc(r.name_ko)}</a>`} <small>HS ${esc(r.t.label)}</small></th><td><span class="hb" style="--w:${Math.max(1, Math.round((r.t.value / rows[0].t.value) * 100))}"></span>${usd(r.t.value)}</td><td>${r.n}</td><td>${r.n ? `${r.listed}/${r.n}` : '-'}</td><td>${r.krTop}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint">HS는 품목 전체 수출액이며 브랜드 수출액이 아닙니다. 같은 HS를 쓰는 품목은 한 줄로 묶음(기초 화장품 6개 = HS 3304.99, 헤어 2개 = HS 3305). 대응표·근거: <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/data/hs_map.json" target="_blank" rel="noopener">data/hs_map.json</a> · 원자료: <a href="${esc(trade.url)}" target="_blank" rel="noopener">UN Comtrade 응답</a>(${esc(trade.fetched)} 받음, <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/data/trade_us.json" target="_blank" rel="noopener">저장본</a>) · AI 측정: GenRank.com</p>
  </section>`;
}

const shortName = (r) => r.name_ko.split('(')[0].split(' 및 ')[0].replace(/\s*\d+개 품목$/, '').trim();
const groupSize = (r) => (r.keys.length > 1 ? `(${r.keys.length}개 품목)` : '');

export function tradeFacts(rows) {
  const withP = rows.filter((r) => r.n > 0);
  const big = withP[0];
  if (!big) return null;
  const zeroCats = withP.filter((r) => r.listed === 0);
  return { big, zeroCats, zeroSum: zeroCats.reduce((a, r) => a + r.t.value, 0) };
}

export function findingHtml(rows, { weeks = '', enUrl = '', uniq = null } = {}) {
  const st = tradeFacts(rows);
  if (!st) return '';
  const { big, zeroCats, zeroSum } = st;
  const t = big.t;
  const names = zeroCats.map(shortName);
  const head = uniq
    ? `한국 AI가 꼽은 브랜드 <b>${uniq.total}곳 중 ${uniq.unlisted}곳</b>은 미국 AI 순위에서 이름을 찾지 못했습니다`
    : '';
  return `<section class="finding" aria-labelledby="finding-h">
    <h2 class="finding-h" id="finding-h">${head}</h2>
    <details class="finding-more"><summary>근거 보기 <small>수출 통계와 미국 AI 측정을 엮어 찾은 사실</small></summary>
    ${uniq?.lists ? `<p class="finding-sub">북미 순위 ${uniq.lists}개 품목의 이름 ${uniq.names.toLocaleString('en-US')}개와 대조해 <b>있음 ${uniq.listed}곳, 없음 ${uniq.unlisted}곳, 판정 불가 ${uniq.unsure}곳</b>입니다. 같은 품목의 북미 15위 안에 이미 든 브랜드는 세지 않아, 한국 브랜드 전체의 비율은 아닙니다. <a href="${BRAND_CHECK_URL}" target="_blank" rel="noopener">브랜드 ${uniq.total}곳 대조표와 고친 내역</a></p>` : ''}
    <p class="finding-sub">${t.year}년 대미 수출 <b>${usd(t.value)}</b>인 ${esc(shortName(big))}${groupSize(big)}에서도 한국 AI 상위 브랜드 ${big.nb}곳 중 <b>${big.nn}곳</b>은 어느 품목의 미국 AI 목록에서도 이름을 찾지 못했습니다.${zeroCats.length ? ` ${esc(names.join('·'))} ${zeroCats.length}개 품목(${t.year}년 대미 수출 ${usd(zeroSum)})은 각 품목의 미국 AI 목록에 오른 한국 상위 브랜드가 0곳입니다.` : ''}</p>
    <p class="finding-src">근거: 브랜드 이름으로 묶어 센 값(여권 ${uniq ? uniq.passports : ''}장 = 브랜드 ${uniq ? uniq.total : ''}곳). 수출액은 품목 전체 값이며 브랜드 수출액이 아닙니다 · <a href="${esc(t.url)}" target="_blank" rel="noopener">UN Comtrade ${t.year}년 한국→미국 수출 (HS ${esc(t.label)})</a> · <a href="${esc(enUrl)}" target="_blank" rel="noopener">GenRank 미국 AI 측정</a> · ${esc(weeks)} · <a href="#trade-h">품목별 근거 표</a></p>
  </details></section>`;
}

export function tradeForCall(rows) {
  const out = new Map();
  for (const r of rows) {
    for (const k of r.keys) out.set(k, { hs: r.t.hs, year: r.t.year, value: r.t.value, group: `${shortName(r)}${groupSize(r)}`, nb: r.nb, nl: r.nl, nn: r.nn, n: r.n });
  }
  return out;
}
