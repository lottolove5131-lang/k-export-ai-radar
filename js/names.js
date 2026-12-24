import { genrankCategory, srcLink } from './labels.js';

const NAMES = [
  'Atopalm', 'Illiyoon', 'Spectra', 'Jung Saem Mool', 'Hera', 'Clio', 'Kundal', 'Derma:B', 'Beplain', 'Banila Co', 'Round Lab', 'Dashu', 'Mise en Scene|Mise-en-scene',
  'Tonymoly|Tony Moly', 'Peripera', 'Etude', 'Romand|rom&nd', 'Laneige', 'Innisfree', 'Mediheal', 'Torriden', 'Aestura', 'S.Nature', 'Labo-H', 'Ryo', 'Dr.ForHair|Dr. ForHair',
  'Aromatica', 'IOPE', 'Goodal', 'Cosrx', 'Dr.G|Dr. G', 'Sulwhasoo', 'Abib', 'Medicube', 'Biodance', 'Beauty of Joseon', 'Anua', 'Numbuzin', 'Unove', 'Elizavecca',
  'VT Cosmetics|VT Cica|VT Reedle', 'Tirtir', 'Skin1004|Skin 1004', 'Some By Mi', 'Haruharu', 'Isntree', 'Purito', 'Dr.Jart|Dr. Jart', 'Klairs', 'Missha', 'Mixsoon', 'Heimish',
  'I\'m From', 'Neogen', 'AHC', 'Belif', 'The Face Shop', 'Skinfood', 'Nature Republic', 'Holika Holika', 'Axis-Y', 'Benton', 'Kahi', 'Hanyul', 'Moremo', 'Kerasys', 'Daeng Gi Meo Ri', 'Dr.Groot|Dr. Groot',
  'Masil', 'Lador|La\'dor', 'Mamonde', 'Amorepacific', 'Dasique', 'Fwee', 'Tocobo', 'Rovectin', 'Make P:rem', 'Celimax', 'By Wishtrend', 'Pyunkang Yul', 'Mary&May|Mary & May', 'Dr.Althea|Dr. Althea',
  'Manyo|Ma:nyo', 'Jumiso', 'Medi-Peel', 'iUNIK', 'Petitfee', 'Espoir', '3CE', 'Real Barrier', 'Aprilskin',
  'Samsung', 'LG', 'Spigen', 'Coway', 'Winix', 'Cuckoo', 'Cuchen', 'Hurom', 'Kuvings', 'Hanil', 'SK Magic', 'Minix', 'Navien', 'Happycall', 'Neoflam',
  'Nongshim|Shin Ramyun|Shin Ramen|Shin Black|Neoguri|Chapagetti', 'Samyang|Buldak', 'Ottogi|Jin Ramen|Jin Ramyun', 'Bibigo', 'Hetbahn', 'Paldo', 'Pulmuone', 'Chung Jung One', 'O\'Food', 'Daesang', 'Sempio', 'Jongga',
  'Lotte', 'Orion', 'Haitai', 'Binggrae|Melona', 'Lalasweet', 'Hot6|Hot 6', 'Bacchus', 'Osulloc', 'Teazen', 'Damtuh', 'Maxim', 'Dongsuh', 'Kanu',
];
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const KOREAN_NAMES = NAMES.map((x) => { const p = x.split('|'); return { name: p[0], rx: new RegExp(`(?<![A-Za-z0-9-])(?:${p.map(escRe).join('|')})(?![A-Za-z0-9])`, 'i') }; });
const LINK = /https?:\/\/\S+/g;
export const koreanIn = (text) => { const t = String(text || '').replace(LINK, ' '); return KOREAN_NAMES.filter((n) => n.rx.test(t)).map((n) => n.name); };

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const CSV_URL = 'data/answers_index.csv';

export function groupZero(rows) {
  const z = rows.filter((r) => r.named === 0);
  return { cats: z.length, answers: z.reduce((a, r) => a + r.answers, 0) };
}

const row = (r) => `<tr${r.named ? '' : ' class="zero"'}><th scope="row"><a href="c/${esc(r.key)}.html">${esc(r.name_ko)}</a></th><td><span class="n-bar" style="--w:${((r.named / r.answers) * 100).toFixed(1)}%"></span>${srcLink(genrankCategory('en', r.key), `북미 ${r.name_ko}`)}</td><td><b>${r.named}</b>/${r.answers}편</td></tr>`;
const table = (rows, cap) => `<table class="n-table"><caption>${cap}</caption><tbody>${rows.map(row).join('')}</tbody></table>`;

export function namesSection(w, weeks = '') {
  if (!w?.cats?.length) return '';
  const rows = [...w.cats].sort((a, b) => b.named / b.answers - a.named / a.answers || b.answers - a.answers);
  const beauty = rows.filter((r) => r.key.includes('-beauty-'));
  const rest = rows.filter((r) => !r.key.includes('-beauty-'));
  const top = beauty[0];
  const z = beauty.filter((r) => r.named === 0);
  const all = groupZero(rows);
  if (!top || !z.length) return '';
  const za = z.reduce((a, r) => a + r.answers, 0);
  return `<section class="h-names" aria-labelledby="nm-h">
    <h2 id="nm-h">미국 AI의 ${esc(top.name_ko)} 답은 ${top.answers}편 중 ${top.named}편에 한국 브랜드가 나오는데, ${z.map((r) => esc(r.name_ko.split(' 및 ').pop())).join('·')} 답은 ${za}편 중 <span class="nb">0편입니다</span></h2>
    <p>같은 한국 화장품이라도 바이어가 AI에서 본 것이 품목마다 다릅니다. 0편인 품목이면 순위 자랑보다 브랜드 소개가 먼저입니다.</p>
    ${table(beauty, '미국 AI의 화장품 답 가운데 한국 브랜드가 하나라도 나온 답')}
    <details class="more"><summary>식품·가전·유아 ${rest.length}개 품목</summary>${table(rest, '미국 AI의 답 가운데 한국 브랜드가 하나라도 나온 답')}
    <p class="finding-src">24개 품목을 모두 보면 ${all.cats}개 품목의 답 ${all.answers}편에 한국 브랜드가 한 번도 나오지 않았습니다.</p></details>
    <details class="more"><summary>측정 시점, 센 방법, 원자료</summary><p class="finding-src">GenRank.com이 기록한 미국 AI 6곳의 영어 답 ${w.answers.toLocaleString('en-US')}편(질문 ${w.questions}개, ${esc(weeks)})에서 한국 브랜드 ${w.names}곳의 이름을 찾았습니다. 답에 붙은 링크 주소는 빼고 셌습니다. 목록에 없는 브랜드는 놓칠 수 있고, 이름이 나왔다고 추천했다는 뜻은 아닙니다. 새 북미 측정이 들어오는 달마다 다시 셉니다.</p>
    <p class="finding-src"><a href="${CSV_URL}" download>답 ${w.answers.toLocaleString('en-US')}편의 집계표 내려받기(CSV)</a> 질문, AI, 측정일, 나온 브랜드가 한 줄씩 있습니다. <a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/NUMBERS.md" target="_blank" rel="noopener">화면 숫자를 다시 센 표</a></p></details>
  </section>`;
}
