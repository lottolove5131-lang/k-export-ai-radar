import { sec } from './silence.js';

const X0 = 132;
const X1 = 304;
const FULL = 5000;
export const redWidth = (ms) => Math.round((Math.min(ms, FULL) / FULL) * (X1 - X0) * 10) / 10;

export function greenPath(from) {
  let d = `M${from} 204`;
  for (let x = from, i = 0; x + 9 <= 316; x += 9, i += 1) d += ` q4.5 ${i % 2 ? 15 : -15} 9 0`;
  return d;
}

const lit = [[268, 98], [277, 98], [268, 109], [286, 120], [277, 131], [301, 84], [310, 95], [301, 106], [319, 117], [310, 128], [340, 106], [349, 117], [340, 128], [358, 106]];

const ny = `<g><rect x="16" y="22" width="120" height="146" fill="#f4c95d"/><circle cx="108" cy="58" r="14" fill="#fff3cf"/>
  <path d="M16 168V112h13V92h16v28h9V74h5V56h4v18h5v46h11V98h18v22h9v-13h15v15h15v46z" fill="#d9993a"/></g>`;
const seoul = `<g><rect x="254" y="22" width="120" height="146" fill="#26384f"/><path d="M356 40a11 11 0 1 0 6 18a9 9 0 0 1-6-18z" fill="#f5f1e8"/>
  <path d="M254 168V90h34v24h6V76h34v28h6V98h34v14h6v56z" fill="#18232f"/><path d="M341 98l4-24 1-16 1 16 4 24z" fill="#18232f"/>
  ${lit.map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="6" fill="#f4c95d"/>`).join('')}</g>`;
const frame = (x) => `<path d="M${x} 22h120v146h-120zM${x + 60} 22v146" fill="none" stroke="#5b4a3a" stroke-width="5"/><path d="M${x - 8} 171h136" stroke="#5b4a3a" stroke-width="7"/>`;
const buyer = `<g><path d="M24 236c0-30 16-46 42-46s42 16 42 46z" fill="#8a3b2a"/><path d="M56 190h20l-10 22z" fill="#f5f1e8"/><path d="M66 198l5 7-5 24-5-24z" fill="#17191c"/>
  <rect x="58" y="172" width="16" height="22" fill="#c98e68"/><ellipse cx="66" cy="152" rx="20" ry="25" fill="#dba57e"/><path d="M45 150c-3-26 10-35 24-33 14 1 20 13 18 31-5-9-13-14-22-14s-15 5-20 16z" fill="#5a3a22"/>
  <circle cx="60" cy="152" r="2.3" fill="#17191c"/><circle cx="75" cy="152" r="2.3" fill="#17191c"/><path d="M56 145q4-3 8 0M71 145q4-3 8 0" stroke="#5a3a22" stroke-width="2" fill="none" stroke-linecap="round"/><path data-sc-bm d="M63 166q5 2 9 0" stroke="#7a3322" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M88 138l7 3-3 32-8-2z" fill="#17191c"/><path d="M108 232c0-26-6-44-14-58l-9 4c3 18 2 34 3 54z" fill="#8a3b2a"/><circle cx="90" cy="172" r="7" fill="#dba57e"/></g>`;
const me = `<g><path d="M282 236c0-30 16-46 42-46s42 16 42 46z" fill="#2e6b52"/><path d="M314 190h20l-10 14z" fill="#f5f1e8"/>
  <rect x="316" y="172" width="16" height="22" fill="#d9a883"/><ellipse cx="324" cy="152" rx="20" ry="25" fill="#ecc09d"/><path d="M302 166c-6-34 4-50 22-50s28 16 22 50c-3-10-4-18-6-26-10 2-24 0-30-6-3 10-5 20-8 32z" fill="#17191c"/>
  <circle cx="315" cy="153" r="2.3" fill="#17191c"/><circle cx="330" cy="153" r="2.3" fill="#17191c"/><path d="M311 147l7-2M327 145l7 2" stroke="#17191c" stroke-width="2" stroke-linecap="round"/><path d="M344 134q5 7 0 9q-5-2 0-9z" fill="#8fc7e8"/><path data-sc-mm d="M317 167h9" stroke="#9b4a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M302 138l-7 3 3 32 8-2z" fill="#17191c"/><path d="M282 232c0-26 6-44 14-58l9 4c-3 18-2 34-3 54z" fill="#2e6b52"/><circle cx="300" cy="172" r="7" fill="#ecc09d"/></g>`;

export function sceneSvg(ms, note) {
  const w = redWidth(ms);
  return `<svg class="scene" viewBox="0 0 390 250" role="img" aria-label="뉴욕 아침 9시의 바이어와 서울 밤 11시의 담당자가 통화합니다. 바이어 말이 끝나고 ${sec(ms)}초 동안 전화선이 조용합니다.">
    ${ny}${frame(16)}${seoul}${frame(254)}${buyer}${me}
    <rect x="0" y="232" width="390" height="18" fill="#3a2d22"/>
    <text class="sc-n" x="195" y="96" data-sc-num>${sec(ms)}</text><text class="sc-u" x="195" y="120" data-sc-note>${note}</text>
    <path d="M100 204 q4 -15 8 0 q4 15 8 0 q4 -15 8 0 q4 15 8 0" class="sc-b"/>
    <path d="M${X0} 204H${X1}" class="sc-w"/><rect data-sc-red x="${X0}" y="200" width="${w}" height="8" class="sc-r"/>
    <path data-sc-green d="${greenPath(X0 + w)}" class="sc-g"/>
  </svg>`;
}

export function drawScene(svg, ms, { talking = false, note } = {}) {
  const w = redWidth(ms);
  svg.querySelector('[data-sc-num]').textContent = sec(ms);
  svg.querySelector('[data-sc-red]').setAttribute('width', w);
  svg.querySelector('[data-sc-green]').setAttribute('d', talking ? greenPath(X0 + w) : '');
  if (note) svg.querySelector('[data-sc-note]').textContent = note;
}

export function earHtml({ q, a, ms, again = null, src = '' }) {
  const opts = again == null ? '' : `<div class="ear-pick" data-ear-opts role="group" aria-label="들어 볼 침묵"><button type="button" data-ear-ms="${ms}" aria-pressed="true">첫 통화 ${sec(ms)}초</button><button type="button" data-ear-ms="${again}" aria-pressed="false">다시 받고 ${sec(again)}초</button></div>`;
  return `<div class="ear" data-ear data-ms="${ms}">
    ${sceneSvg(ms, '초 조용했습니다')}
    <div class="ear-row">${opts}
    <button type="button" class="ear-play" data-ear-play>바이어 귀로 듣기</button></div>
    <p class="ear-from" data-ear-from role="status" hidden></p>
    <p class="ear-cap" data-ear-cap aria-live="polite"><span lang="en" data-ear-q>${q}</span> <i>${sec(ms)}초 침묵</i> <span lang="en" data-ear-a>${a}</span></p>${src}
  </div>`;
}
