import { esc, aiEn, callEnd, callTurn, mailtoOf, thoughtLine } from './call.js';
import { genrankCategory, genrankQuestion, srcLink, formatMonthEdition } from './labels.js';
import { sec } from './silence.js';
import { hearLink } from './share.js';

const TAPE_DOC = 'https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/tape.md';

export function samplePicks(f) {
  const want = ['A', 'A2', 'T3_3'];
  return want.every((id, i) => callTurn(f, want.slice(0, i)).options.some((o) => o.id === id)) ? want : undefined;
}

export const mainQuestion = (f) => callTurn(f, ['A']).buyer;

const missed = (f) => f.ai.filter((x) => x.m === 0);

export function mailProof(f) {
  const lines = callEnd(f, samplePicks(f)).mail.split('\n');
  const cover = lines.find((x) => x.startsWith('- US AI Coverage'));
  const tail = cover.match(/Not (?:yet )?mentioned by .*$/);
  return tail ? tail[0] : lines.find((x) => x.startsWith('- North America AI Rank')).slice(2);
}

function marked(text, f) {
  const miss = missed(f).map((x) => aiEn(x.id, x.ko));
  const keys = miss.length === f.ai.length ? ['no US AI', 'any of the 6 AI services'] : miss.length ? miss : [`number ${f.na_rank}`, `#${f.na_rank} of ${f.na_total}`];
  return keys.reduce((t, k) => t.replace(esc(k), (m) => `<mark>${m}</mark>`), esc(text));
}

function cells(f) {
  const cell = (x) => {
    const boxes = x.t ? `<i class="fl-box" aria-hidden="true">${'<i class="on"></i>'.repeat(x.m)}${'<i></i>'.repeat(x.t - x.m)}</i>` : '';
    return `<li${x.m ? '' : ' class="no"'}><span>${esc(x.ko)}</span> <b>${x.t ? `${x.m}/${x.t}편` : '이름 없음'}</b>${boxes}</li>`;
  };
  return `<ul class="fl-ai">${[...f.ai].sort((a, b) => (a.m ? 1 : 0) - (b.m ? 1 : 0) || b.share - a.share).map(cell).join('')}</ul><p class="fl-src">위 여섯 AI의 편수: ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} AI별 답변`)}</p>`;
}

export const askHtml = (f) => `<span>통화 중에 이렇게 묻습니다</span> “${marked(mainQuestion(f).en, f)}”`;

export function hushHtml(f, g, mine) {
  if (!g) return `<p class="fl-sec"><b>?</b></p><p>${esc(f.brand)} 전화를 받으면 이 질문에 내가 조용했던 초가 여기에 적힙니다.</p>`;
  return `<p class="fl-sec"><b>${sec(g.ms)}초</b>${g.again != null ? ` <span>다시 받고 ${sec(g.again)}초</span>` : ''}</p>
      <p>${mine ? '방금 내 전화의 ' + mine + '번째 질문에서 잰 초입니다. 가장 길었던 질문은 다시 받아 줄입니다.' : `바이어 말이 끝나고 입을 뗄 때까지입니다. 합성 음성으로 잰 <a href="${TAPE_DOC}" target="_blank" rel="noopener">실제 기록</a>입니다.`}</p>`;
}

export function flowHtml(f, a, gap) {
  const t = [...new Set(f.ai.map((x) => x.t))];
  const quote = a ? `<p class="fl-src">${esc(a.ai)}${a.mode === 'named' ? '가 쓴 문장 그대로' : '의 답 한 문장 그대로, 내 이름은 없습니다'}</p><p class="fl-quote" lang="en">“${esc(a.quote)}”</p><p class="fl-src">질문 「<a href="${esc(genrankQuestion('en', a.slug))}" target="_blank" rel="noopener">${esc(a.q)}</a>」, 측정 ${esc(a.at)} · ${srcLink(genrankQuestion('en', a.slug), a.q)}</p>` : '';
  const q = mainQuestion(f);
  return `<h2 id="fl-h">측정값이 질문이 되고 메일로 끝납니다</h2>
    <ol>
    <li><h3>GenRank.com이 잰 것</h3><p>${esc(f.brand)}, 한국 AI ${f.kr_rank}위 ${srcLink(genrankCategory('ko', f.key), `한국 ${f.name_ko} 순위`)}. 미국 AI의 ${esc(f.name_ko)} 답${t.length === 1 && t[0] ? ` ${t[0]}편씩` : ''}에서 이름이 나온 편수입니다 ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 순위`)}. <a href="data/categories/${esc(f.key)}.json">GenRank API로 받은 값</a></p>${cells(f)}${quote}</li>
    <li><h3>그래서 바이어가 묻는 말</h3><p class="fl-q" lang="en">${marked(q.en, f)}</p><p class="fl-ko">${esc(q.ko)}</p><p class="fl-ko">첫 질문에 순위로 답하면 이어지는 질문입니다.</p><p class="fl-src">질문 속 숫자: 한국 ${srcLink(genrankCategory('ko', f.key), `한국 ${f.name_ko} 순위`)}, 북미 ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 순위`)}</p></li>
    <li><h3>내가 조용했던 시간</h3><div data-flow-hush>${hushHtml(f, gap)}</div></li>
    <li><h3>끊으면 메일에 남는 줄</h3><p class="fl-mail" lang="en">${marked(mailProof(f), f)}</p><p class="fl-src">이 줄의 숫자: ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 순위`)}, 북미 ${formatMonthEdition(f.na_week)}</p><p class="fl-go"><a href="#ex-h">메일 전문과 침묵 띠 보기</a></p></li>
    </ol>`;
}

export function nextItems(f, answer) {
  const e = callEnd(f, samplePicks(f), { answer, confirm: answer ? { status: 'ok' } : null });
  return `<li><b>가장 오래 조용했던 질문만 다시 받습니다.</b> 줄어든 초가 띠 아래에 초록으로 겹쳐집니다.</li>
      <li><b>고르지 않은 말을 봅니다.</b> ${e.result.map((r) => `${esc(r.label)} ${r.ok ? '짚음' : '<mark>빠뜨림</mark>'}`).join(', ')}. 바이어 속마음(모의): 「${esc(thoughtLine(f, e))}」</li>
      <li><b>그 침묵을 동료에게 들려줍니다.</b> 링크를 열면 같은 바이어 질문 뒤에 내가 조용했던 만큼 조용합니다. 녹음이 아니라 초만 담습니다.${f.brand === 'Round Lab' && f.key === 'products-beauty-skincare' ? ` <a href="${esc(hearLink('', { key: f.key, brand: f.brand, ms: 4000, again: 1200, turn: 'A' }))}">4.0초 링크 열어 보기</a>` : ''}</li>
      <li><b>후속 메일을 보냅니다.</b> 고른 말 그대로 쓴 영문 초안입니다. [ ]만 채우세요.</li>`;
}

export function sampleMail(f, answer) {
  const { mail } = callEnd(f, samplePicks(f), { answer, confirm: answer ? { status: 'ok' } : null });
  return { mail, href: mailtoOf(mail).href };
}
