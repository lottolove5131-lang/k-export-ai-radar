import { esc, callEnd, callTurn, transcriptHtml, summaryLine, factLine, openingLine, BUYER } from './call.js';
import { REFS, FIRST_WORDS, tapeSvg, longest, sec } from './silence.js';
import { earHtml } from './scene.js';
import { wordSection } from './word.js';
import { wrongSection } from './wrong.js';
import { namesSection } from './names.js';
import { originLead, originSection } from './origin.js';
import { askHtml, flowHtml, mainQuestion, nextItems, sampleMail } from './flow.js';
import { genrankCategory, genrankQuestion, srcLink } from './labels.js';
import { stateHtml } from './states.js';

export const DEMO_URL = 'https://youtu.be/Y_ufUQFG8Go';

export const EXAMPLE_GAPS = [
  { n: 1, ms: 1700, via: 'voice' },
  { n: 2, ms: 1400, via: 'voice' },
  { n: 3, ms: 4000, via: 'voice', again: 1200 },
  { n: 4, ms: 1700, via: 'voice' },
];

const brandSelect = (f, brands) => `<label class="h-pick"><span>내 브랜드</span><select data-call-brand aria-label="전화받을 브랜드">${brands.map((b) => `<option value="${esc(b.key)}|${esc(b.brand)}"${b.key === f.key && b.brand === f.brand ? ' selected' : ''}>${esc(b.brand)} · ${esc(b.name_ko)}</option>`).join('')}</select></label>`;

function phone(f, answer, brands, origin) {
  const top = longest(EXAMPLE_GAPS);
  return `${earHtml({ q: esc(mainQuestion(f).en), a: esc(FIRST_WORDS[2]), ms: top.ms, again: top.again })}
  <div class="h-phone">
    ${brandSelect(f, brands)}
    <p class="h-fact" data-call-fact aria-live="polite">${factLine(f)}</p>
    <p class="h-ask" data-call-ask lang="en">${askHtml(f)}</p>
    <div class="h-who"><p class="h-ring">전화 옴</p><p class="h-name">${esc(BUYER.name)}</p><p class="h-role">${esc(BUYER.role)} · 모의 통화</p><p class="h-mic">초만 재고 녹음하지 않습니다.</p></div>
    <button type="button" class="call-accept" data-call-start>받기</button>
    ${originLead(origin)}
    <p class="h-slow">자료가 2.5초 넘게 안 오면 「자료를 받는 중」을 알리고, 15초면 멈추고 「다시 시도」 단추를 보여 드립니다.</p>
    <noscript><p class="h-mic"><b>자바스크립트가 꺼져 있어 전화는 걸 수 없습니다.</b> 아래 질문, AI 답변 원문, 후속 메일은 그대로 읽을 수 있습니다.</p></noscript>
    <div data-call-live aria-live="polite" hidden></div>
  </div>
  <section class="h-flow" data-flow aria-labelledby="fl-h">${flowHtml(f, answer, top)}</section>
  <div class="h-more">
    <details class="more"><summary>전화를 받자마자 듣는 첫 질문</summary><div class="h-first" data-call-open>${openingLine(f)}</div></details>
    <details class="more h-meas"><summary>마이크를 안 켜면, 브랜드를 바꾸면</summary><p class="h-change">마이크는 조용한 시간을 재는 데만 씁니다. 허용하지 않으면 「말 시작」 버튼으로 잽니다. 브랜드를 바꾸면 첫 질문, 읽어 주는 AI 답변, 끊고 받는 메일이 모두 바뀝니다. 지금 고른 브랜드의 측정값은 이렇습니다.</p>
    <p class="h-sum" data-call-sum>${summaryLine(f)}</p></details>
    ${stateHtml()}
  </div>`;
}

function result(f, answer) {
  const top = longest(EXAMPLE_GAPS);
  const mt = sampleMail(f, answer);
  return `<section class="h-sheet" aria-labelledby="ex-h">
    <h2 id="ex-h">끊으면 이런 종이가 남습니다</h2>
    <div class="cs-tape"><p class="cs-tape-h">가장 긴 침묵 <b>${sec(top.ms)}초</b> <span>다시 ${sec(top.again)}초</span></p>${tapeSvg(EXAMPLE_GAPS, { label: '실제로 잰 침묵 띠' })}<p class="cs-tape-n">${esc(f.brand)} 전화 한 통에서 잰 띠입니다.</p></div>
    <details class="more"><summary>실제로 잰 초입니다. 어떻게 쟀나</summary><p class="h-tag">띠는 2026-12-24에 이 서비스로 ${esc(f.brand)} 전화를 받아 실제로 잰 초입니다. 답은 마이크 입력에 합성 음성을 넣었습니다(<a href="https://github.com/lottolove5131-lang/k-export-ai-radar/blob/main/docs/tape.md" target="_blank" rel="noopener">이 초의 측정 기록</a>, <a href="${DEMO_URL}" target="_blank" rel="noopener">지금 화면의 시연 영상</a>은 따로 녹화해 초가 조금 다릅니다). 두 도시의 전화 목소리도 합성 음성입니다. 그 아래 짚은 말과 메일은 다른 답을 골랐을 때의 보기이고, 숫자는 GenRank.com 측정값입니다.</p></details>
    <ol class="h-next" data-ex-next>
      ${nextItems(f, answer)}
    </ol>
    <p class="h-mailto"><button type="button" class="h-btn" data-ex-copy="ex-mail">메일 복사</button><a class="h-btn line" data-ex-mailto href="${esc(mt.href)}">메일 앱으로 열기</a></p>
    <details class="more"><summary>메일 전문 보기</summary><p class="h-msrc">메일 속 숫자: 한국 순위 ${srcLink(genrankCategory('ko', f.key), `한국 ${f.name_ko} 순위`)} · 북미 순위와 앞선 브랜드 ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko} 순위`)}</p><pre class="call-mail" lang="en" id="ex-mail" aria-label="영문 후속 메일">${esc(mt.mail)}</pre></details>
  </section>`;
}

const folded = (n) => `<details class="more"><summary>${n}</summary>`;

function heard(f, answer, orion) {
  const card = (g, a) => `<figure class="h-quote"><figcaption>${esc(a.ai)}에 물은 질문 「<a href="${esc(genrankQuestion('en', a.slug))}" target="_blank" rel="noopener">${esc(a.q)}</a>」 · 측정 ${esc(a.at)} · ${srcLink(genrankQuestion('en', a.slug), a.q)}</figcaption><blockquote lang="en">${esc(a.quote)}</blockquote><p lang="en"><b>${a.mode === 'named' ? 'Is that right?' : 'Your name is not in it.'}</b></p><p class="h-to">${esc(g.brand)} 담당자가 듣는 말</p></figure>`;
  return `<section class="h-heard" aria-labelledby="hd-h"><h2 id="hd-h">바이어는 AI가 실제로 한 답을 읽어 줍니다</h2>
    <p>지어낸 대사가 아니라 GenRank.com이 기록한 미국 AI의 답변 원문입니다. 이름이 있으면 맞느냐고, 없으면 없다고 말합니다.</p>
    ${folded('읽어 주는 답변 원문 보기')}<div class="h-quotes">${card(f, answer)}${orion ? card(orion.f, orion.a) : ''}</div></details></section>`;
}

const mailLine = (g) => callEnd(g).mail.split('\n').find((x) => x.startsWith('- North America AI Rank')).slice(2);

const others = (list, answers) => (list.length < 2 ? '' : `<section class="h-three" aria-labelledby="th-h"><h2 id="th-h">같은 전화, 다른 첫 질문</h2>
    <p>세 브랜드를 나란히 놓으면 질문, 읽어 주는 답, 메일이 어떻게 갈리는지 보입니다.</p>
    <ul>${list.map((g) => `<li><p class="h-to">한국 AI ${g.kr_rank}위, 북미 ${g.na_rank != null ? `${g.na_rank}위` : '목록에 없음'} ${srcLink(genrankCategory('en', g.key), `북미 ${g.name_ko}`)}</p><p class="h-q" lang="en">${esc(callTurn(g, []).buyer.en)}</p><button type="button" class="h-swap" data-swap="${esc(g.key)}|${esc(g.brand)}">${esc(g.brand)} 전화 받기</button><details class="more"><summary>읽어 주는 답, 메일 줄, 측정값</summary><dl>${answers[`${g.key}|${g.brand}`] ? ((a) => `<dt>읽어 주는 ${esc(a.ai)} 답</dt><dd lang="en">${esc(a.quote)} <b>${a.mode === 'named' ? 'Is that right?' : 'Your name is not in it.'}</b></dd>`)(answers[`${g.key}|${g.brand}`]) : ''}<dt>메일에 적히는 줄</dt><dd lang="en">${esc(mailLine(g))}</dd></dl><p class="h-to">${summaryLine(g)}</p></details></li>`).join('')}</ul></section>`);

const refLi = (r) => `<li><p>${esc(r.ko)}</p><p class="h-ref"><b>${esc(r.use)}</b> ${esc(r.who)} (${r.year}), <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.title)}</a>, ${esc(r.where)}</p></li>`;

const why = () => `<section class="h-why" id="why" aria-labelledby="why-h"><h2 id="why-h">왜 발음이 아니라 침묵을 재나</h2>
    <p>전화에서는 얼굴이 안 보입니다. 듣는 사람은 말보다 먼저 조용한 시간을 듣습니다.</p>
    <ol class="h-refs">${REFS.slice(0, 1).map(refLi).join('')}</ol>
    <details class="more"><summary>나머지 자료 ${REFS.length - 1}건</summary><ol class="h-refs" start="2">${REFS.slice(1).map(refLi).join('')}</ol></details>
    <details class="more"><summary>이 자료의 한계</summary><p class="h-limit">한계도 적습니다. 위 실험은 요청·제안에 대한 짧은 답을 다뤘고 독일어·네덜란드어 자료가 섞여 있습니다. 숫자를 묻는 바이어 질문은 더 오래 걸리는 것이 보통이라, 0.7초는 합격선이 아니라 눈금입니다. 지난번 내 초와 견주세요.</p></details></section>`;

const moveText = (m) => (m.prev == null ? `10위 밖에서 <b>${m.f.kr_rank}위</b>` : `${m.prev}위에서 <b>${m.f.kr_rank}위</b>`);
const movesHtml = (moves, total) => (moves.length ? `<div class="h-moves"><h3>이번 주 한국 순위가 바뀐 브랜드 ${moves.length}곳</h3>
    <p>지난주와 순위가 달라져 통화 뒤 메일에 적히는 숫자도 바뀌었습니다. 연습할 수 있는 ${total}곳 가운데 <a href="data/index.json">지난주와 이번 주 순위</a>를 견주어 셌습니다.</p>
    <ul>${moves.slice(0, 4).map((m) => `<li><span><b>${esc(m.f.brand)}</b> <small>${esc(m.f.name_ko)}</small><br>${moveText(m)} ${srcLink(genrankCategory('ko', m.f.key), `한국 ${m.f.name_ko} 순위`)}</span><button type="button" class="h-btn line" data-swap="${esc(`${m.f.key}|${m.f.brand}`)}">이 브랜드로 받기</button></li>`).join('')}</ul></div>` : '');

const again = (next, moves, total) => `<section class="h-again" data-again aria-labelledby="ag-h"><h2 id="ag-h">지난번 내 초를 줄이러 다시 옵니다</h2>
    <div class="h-plan" data-plan><label>바이어 미팅 날짜 <input type="date"></label><button type="button" class="h-btn" data-plan-ics disabled>전날 밤 9시, 달력에 넣기</button><p data-plan-line>날짜를 넣으면 전날 밤 9시 알림이 달력에 들어가고, 다시 열 때 며칠 남았는지 보입니다.</p></div>
    <ol data-again-list><li class="none">첫 통화를 끊으면 날짜와 가장 긴 침묵이 이 기기에 남고, 다음 통화 때 견줄 수 있습니다.</li></ol>
    <p data-again-diff></p>
    ${movesHtml(moves, total)}
    <details class="more"><summary>바이어 질문은 언제 바뀌나</summary><p>월요일마다 한국 순위가, 달마다 북미 답변이 새로 들어와 바이어 질문이 바뀝니다. 바뀐 질문에 지난번보다 빨리 입을 떼면 됩니다.</p>
    <p>다음 측정: 한국 순위 매주 월요일, 북미 답변 매달.${next ? ` ${esc(next)}` : ''}</p></details></section>`;

export function homePage({ f, answer, orion, brands, uniq, findHtml, weeks, word = null, names = null, next = '', nextDay = '', moves = [], total = 0, three = [], wrong = null, origin = null, answers = {}, pages = [] }) {
  return `<section class="call h-top" data-call data-key="${esc(f.key)}" data-brand="${esc(f.brand)}" data-base="" aria-label="바이어 모의 전화">
    <div class="h-head">
      <p class="h-when"><span>출처: <a href="${genrankCategory('ko', f.key)}" target="_blank" rel="noopener">GenRank.com 한국 순위</a> ${esc((weeks.match(/한국 \d+년 (\d+월 \d+일)/) || [])[1] || weeks)}</span>${next ? ` <span data-next="${esc(nextDay)}">다음 갱신 ${esc(next)}</span>` : ''}</p>
      <h1>내일 만날 바이어가 오늘 밤 전화합니다</h1>
      <p class="svc">영어 질문 뒤 <b>몇 초 조용한지</b> 재는 수출 담당자용 전화 연습입니다. 끊으면 영문 메일이 남습니다.</p>
    </div>
    ${phone(f, answer, brands, origin)}
  </section>
  <p class="h-src"><b>출처: GenRank.com</b> <a href="${genrankCategory('en', f.key)}" target="_blank" rel="noopener">북미 순위</a> <a href="${genrankCategory('ko', f.key)}" target="_blank" rel="noopener">한국 순위</a> <span>${esc(weeks)}</span></p>
  ${result(f, answer)}
  ${originSection(origin)}
  ${wrongSection(wrong)}
  ${again(next, moves, total)}
  ${namesSection(names, weeks)}
  ${word ? wordSection(word, f, Object.fromEntries(brands.map((b) => [b.key, b.name_ko]))) : ''}
  <section class="h-find"><p class="h-54" role="img" aria-label="브랜드 ${uniq.total}곳 가운데 미국 AI 목록에서 이름을 찾은 곳 ${uniq.listed}, 판정 불가 ${uniq.unsure}, 찾지 못한 곳 ${uniq.unlisted}">${'<i class="on"></i>'.repeat(uniq.listed)}${'<i class="un"></i>'.repeat(uniq.unsure)}${'<i></i>'.repeat(uniq.unlisted)}</p>
    <p class="h-key"><span><i class="on"></i>있음 ${uniq.listed}</span>${uniq.unsure ? `<span><i class="un"></i>판정 불가 ${uniq.unsure}</span>` : ''}<span><i></i>찾지 못함 ${uniq.unlisted}</span></p>${findHtml}<p class="h-find-n">그래서 이 ${uniq.unlisted}곳의 담당자는 전화에서 「왜 미국 AI에는 안 나오느냐」는 질문을 받을 수 있습니다. 순위표에서는 이 질문을 연습할 수 없습니다. 예: ${three.map((g) => `${esc(g.brand)} ${srcLink(genrankCategory('en', g.key), `북미 ${g.name_ko}`)}`).join(', ')}</p></section>
  ${others(three, answers)}
  ${heard(f, answer, orion)}
  ${why()}
  <section class="h-room"><h2>더 볼 자료</h2><ul>
    <li><a href="prep/index.html">브랜드 ${uniq.total}곳 근거 ${uniq.passports}쪽</a> 품목마다 한 쪽, 바이어가 말한 숫자의 출처와 미팅 전 준비표</li>
    ${pages.length ? `<li><details class="more"><summary>품목별 쪽 ${pages.length}개</summary><p>품목마다 주소, 제목, 설명, 공유 그림이 따로 있습니다.</p><ul class="h-pages">${pages.map((c) => `<li><a href="c/${esc(c.key)}.html">${esc(c.name_ko)} — 북미 AI 추천 속 한국 브랜드</a></li>`).join('')}</ul></details></li>` : ''}
    <li><a href="room.html">근거 자료실</a> 36개 품목의 한국·미국 AI 차이, 대미 수출액 표</li>
    <li><a href="screens.html">휴대폰 화면 모음</a> 첫 화면부터 후속 메일까지 390px 화면 아홉 장</li>
    <li><details class="call-script"><summary>통화 대본 글로 보기 <small>${esc(f.brand)} · 선택지를 첫 번째로 고른 한 편</small></summary><div data-call-script>${transcriptHtml(f)}</div></details></li></ul></section>`;
}

