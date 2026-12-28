import { callTurn, callEnd, summaryLine, factLine, transcriptHtml, openingLine, thoughtLine, readLog, mailtoOf, esc, BUYER } from './call.js';
import { buyerSpeech } from './answer.js';
import { openMic, speechAt, longest, gapLine, tapeSvg, shareLine, sec, measured, LINE_MS, CAP_MS, FIRST_WORDS } from './silence.js';

import { earHtml } from './scene.js';
import { setEar, stopEar } from './ear.js';
import { askHtml, flowHtml, hushHtml, mainQuestion, nextItems, sampleMail } from './flow.js';
import { SAY, STOP_MS, AGAIN, withSlowNotice, isStale } from './states.js';
import { hearLink, readHear, askedText } from './share.js';
import { genrankCategory, srcLink } from './labels.js';
import './plan.js';

const state = new WeakMap();
const SAMPLE = { ms: 4000, again: 1200 };
const cache = {};

function loadJson(base, name) {
  const k = base + name;
  if (!cache[k]) {
    cache[k] = fetch(`${base}data/${name}`, { cache: 'no-cache', signal: AbortSignal.timeout ? AbortSignal.timeout(STOP_MS) : undefined })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .catch((e) => {
        delete cache[k];
        throw e;
      });
  }
  return cache[k];
}
const loadFacts = (base) => loadJson(base, 'call.json');
const loadAnswers = (base) => loadJson(base, 'answers.json').catch(() => null);

function speak(text, st, onEnd, onMute) {
  try {
    if (!st.voice || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.97;
    let begun = false;
    u.onstart = () => { begun = true; };
    u.onend = onEnd;
    u.onerror = () => (begun ? onEnd() : onMute());
    window.speechSynthesis.speak(u);
    setTimeout(() => { if (!begun) onMute(); }, 1500);
    return true;
  } catch {
    return false;
  }
}

function stopSpeech() {
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    return;
  }
}

const CALLS_KEY = 'radar.calls';
const SNAP_KEY = 'radar.pp.snap';

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

function record(f, e, gaps) {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const list = readStore(CALLS_KEY, []);
  list.unshift({ d: day, brand: f.brand, cat: f.name_ko, ok: e.result.filter((r) => r.ok).length, total: e.result.length, gap: longest(gaps)?.ms ?? null });
  writeStore(CALLS_KEY, list.slice(0, 20));
}

function listHistory() {
  const box = document.querySelector('[data-again-list]');
  if (!box) return;
  const list = readStore(CALLS_KEY, []);
  if (!list.length) return;
  const less = (c, i) => {
    const o = list.slice(i + 1).find((x) => x.brand === c.brand && x.cat === c.cat && x.gap != null);
    if (!o || c.gap == null) return '';
    const d = Number(sec(o.gap)) - Number(sec(c.gap));
    return d ? ` (지난번보다 ${Math.abs(d).toFixed(1)}초 ${d > 0 ? '짧음' : '김'})` : ' (지난번과 같음)';
  };
  box.innerHTML = list.slice(0, 5).map((c, i) => `<li><b>${esc(c.d)}</b> ${esc(c.brand)} <small>${esc(c.cat)}</small> · ${c.gap != null ? `가장 긴 침묵 ${sec(c.gap)}초${less(c, i)} · ` : ''}짚은 것 ${c.ok}/${c.total}</li>`).join('');
}

async function showDiff() {
  const out = document.querySelector('[data-again-diff]');
  if (!out) return;
  try {
    const r = await fetch('data/passport_summary.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(String(r.status));
    const rows = await r.json();
    const now = Object.fromEntries(rows.map((p) => [`${p.key}|${p.brand}`, [p.stamps, p.kr_rank]]));
    const before = readStore(SNAP_KEY, null);
    writeStore(SNAP_KEY, now);
    if (!before) return;
    const changes = [];
    for (const [k, v] of Object.entries(now)) {
      const o = before[k];
      if (!o || (o[0] === v[0] && o[1] === v[1])) continue;
      const name = k.split('|')[1];
      changes.push(`${name} ${o[0] !== v[0] ? `도장 ${o[0]}→${v[0]}` : ''}${o[0] !== v[0] && o[1] !== v[1] ? ' · ' : ''}${o[1] !== v[1] ? `한국 ${o[1]}위→${v[1]}위` : ''}`);
    }
    out.textContent = changes.length
      ? `지난 방문 뒤 바뀐 도장·순위 ${changes.length}건: ${changes.slice(0, 4).join(' / ')}${changes.length > 4 ? ' 외' : ''}`
      : '지난 방문 뒤 바뀐 도장·순위: 아직 없습니다. 새 측정이 들어오면 여기에 나옵니다.';
  } catch {
    out.hidden = true;
  }
}

listHistory();
showDiff();

const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const BARS = Array.from({ length: 11 }, (_, i) => `<i style="--d:${(i * 0.09).toFixed(2)}s;--h:${[34, 58, 82, 46, 100, 66, 90, 52, 76, 40, 62][i]}%"></i>`).join('');

const pastHtml = (log) => (log.length
  ? `<details class="cs-past"><summary>지난 대화 ${log.length / 2}턴 보기</summary><ol class="cs-log">${log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('')}</ol></details>`
  : '');

const seqOf = (st) => (st.ans ? ['t', 'r', 't', 't'] : ['t', 't', 't']);

const tIndex = (st, pos) => seqOf(st).slice(0, pos).filter((k) => k === 't').length;

function overlayOf(root) {
  return root.querySelector('[data-cs]');
}

const liveBottom = (st) => `<button type="button" class="cs-go cs-speak" data-call-speak disabled>말 시작</button>
      <button type="button" class="cs-btn" data-call-memo aria-expanded="false">실측 메모</button>
      <button type="button" class="cs-btn" data-call-voice aria-pressed="${st.voice}">${st.voice ? '음성 끄기' : '음성 켜기'}</button>
      <button type="button" class="cs-hang" data-call-hang aria-label="전화 끊기"><span>끊기</span></button>`;

function phase(st, el, name, say) {
  st.phase = name;
  const box = el.querySelector('[data-cs-hush]');
  if (!box) return;
  box.dataset.phase = name;
  box.querySelector('[data-cs-say]').textContent = say;
  const b = el.querySelector('[data-call-speak]');
  if (b) b.disabled = name !== 'hush';
}

function paint(el, ms) {
  el.querySelector('[data-cs-num]').textContent = sec(ms);
  el.querySelector('[data-cs-fill]').style.setProperty('--w', Math.min(1, ms / 5000));
}

function stopWatch(st) {
  clearInterval(st.watch);
  st.watch = null;
}

function hushStart(st, el) {
  stopWatch(st);
  const t0 = performance.now();
  st.hush = { t0, frames: [], room: st.mic ? st.mic.room() : [] };
  phase(st, el, 'hush', st.mic ? '조용한 시간 · 소리 내어 답하세요' : '조용한 시간 · 입을 떼면 「말 시작」');
  paint(el, 0);
  const first = el.querySelector('[data-cs-first]');
  st.watch = setInterval(() => {
    const ms = performance.now() - t0;
    if (st.mic && ms > 150) {
      st.hush.frames.push({ t: ms, rms: st.mic.level() });
      const at = speechAt(st.hush.frames, st.hush.room);
      if (at != null) {
        hushEnd(st, el, at, 'voice');
        return;
      }
    }
    paint(el, ms);
    if (first && ms > LINE_MS) first.hidden = false;
    if (ms >= CAP_MS) hushEnd(st, el, CAP_MS, 'cap');
  }, 40);
}

function hushEnd(st, el, ms, via) {
  if (st.phase !== 'hush') return;
  stopWatch(st);
  st.gap = { n: st.pos + 1, ms: Math.round(ms), via };
  paint(el, ms);
  phase(st, el, 'me', via === 'cap' ? '20초를 넘겼습니다. 아래에서 답을 고르세요' : '조용했습니다. 말한 답을 고르세요');
}

function takeGap(st, el) {
  if (st.phase === 'hush') hushEnd(st, el, performance.now() - st.hush.t0, 'pick');
  const g = st.gap || { n: st.pos + 1, ms: 0, via: 'early' };
  stopWatch(st);
  st.gap = null;
  if (st.retry) {
    if (g.via !== 'early') st.gaps[st.pos].again = g.ms;
  } else st.gaps.push(g);
}

function buildOverlay(root, st) {
  const el = document.createElement('div');
  el.className = 'cs';
  el.dataset.cs = '1';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', '바이어 통화 중');
  el.innerHTML = `<header class="cs-top">
      <span class="cs-av" aria-hidden="true">B</span>
      <p class="cs-name"><b>${esc(BUYER.name)}</b><small>${esc(BUYER.role)} · 모의 통화</small></p>
      <time class="cs-time" data-cs-time aria-label="통화 시간">00:00</time>
    </header>
    <div class="cs-hush" data-cs-hush data-phase="buyer">
      <p class="cs-hush-now"><b data-cs-num>0.0</b><span>초</span><small data-cs-say>바이어가 말하는 중</small></p>
      <div class="cs-wave" data-cs-wave aria-hidden="true">${BARS}</div>
      <div class="cs-rule" aria-hidden="true"><i data-cs-fill></i><em>0.7초</em></div>
    </div>
    <div class="cs-main" data-cs-main aria-live="polite"></div>
    <div class="cs-memo" data-cs-memo hidden><p class="cs-memo-h">실측 메모 · GenRank.com</p><p class="cs-memo-sum">${summaryLine(st.f)}</p><ul class="cs-memo-list" data-cs-memo-list></ul></div>
    <footer class="cs-bottom" data-cs-bottom>${liveBottom(st)}</footer>`;
  root.append(el);
  document.documentElement.classList.add('cs-lock');
  return el;
}

function tick(st, el) {
  const t = el.querySelector('[data-cs-time]');
  st.sec = 0;
  st.timer = setInterval(() => {
    st.sec += 1;
    t.textContent = mmss(st.sec);
  }, 1000);
}

function talk(st, el, text) {
  clearTimeout(st.talkTimer);
  el.classList.add('talking');
  stopWatch(st);
  st.gap = null;
  phase(st, el, 'buyer', '바이어가 말하는 중');
  paint(el, 0);
  if (st.mic) st.watch = setInterval(() => st.mic?.level(), 40);
  const est = Math.min(24000, 600 + text.split(/\s+/).length * 330);
  const t0 = Date.now();
  let over = false;
  const id = (st.talkId = (st.talkId || 0) + 1);
  const done = () => {
    clearTimeout(st.talkTimer);
    if (over || st.talkId !== id) return;
    over = true;
    el.classList.remove('talking');
    hushStart(st, el);
  };
  const mute = () => {
    if (over || st.talkId !== id) return;
    clearTimeout(st.talkTimer);
    st.talkTimer = setTimeout(done, Math.max(0, est - (Date.now() - t0)));
  };
  const spoke = speak(text, st, done, mute);
  st.talkTimer = setTimeout(done, spoke ? est * 2 + 4000 : est);
}

function focusFirst(el) {
  el.querySelector('[data-cs-main] button, [data-cs-main] textarea')?.focus({ preventScroll: true });
}

function renderTurn(root, st) {
  const el = overlayOf(root);
  const main = el.querySelector('[data-cs-main]');
  const memoList = el.querySelector('[data-cs-memo-list]');
  const seq = seqOf(st);
  const kind = seq[st.pos];
  const total = seq.length;
  main.scrollTop = 0;
  if (kind === 'r') {
    const a = st.ans;
    const speech = buyerSpeech(a);
    st.lastSpeech = speech;
    const lead = `I asked ${a.ai}: ${a.q} It said:`;
    const tail = a.mode === 'named' ? 'Is that right?' : 'Your name is not in it.';
    main.innerHTML = `${pastHtml(st.log)}<p class="cs-step">질문 ${st.pos + 1}/${total} · AI 답변 원문 읽어 주기</p>
      <p class="cs-q" lang="en">${esc(lead)}</p>
      <blockquote class="cs-quote" lang="en">${esc(a.quote)}</blockquote>
      <p class="cs-q" lang="en">${esc(tail)}</p>
      <p class="cs-src">원문 발췌 · ${esc(a.ai)} · 질문 「${esc(a.q)}」 · 측정 ${esc(a.at)}<br><a href="${esc(a.link)}" target="_blank" rel="noopener">GenRank.com 원문</a><br>맞는지 틀린지는 우리가 정하지 않습니다. 회사가 직접 고릅니다.</p>
      <p class="cs-first" data-cs-first hidden>먼저 입부터 떼세요 <b lang="en">${esc(FIRST_WORDS[st.pos % FIRST_WORDS.length])}</b></p>
      <button type="button" class="cs-replay" data-call-replay>다시 듣기</button>
      <ul class="cs-opts"><li><button type="button" class="cs-opt" data-call-yes><span class="cs-lab">${a.mode === 'named' ? 'A · 맞다' : 'A · 알겠다'}</span><span>${a.mode === 'named' ? '이 소개는 맞습니다' : '들었습니다. 이 답은 메일에 넣지 않습니다'}</span></button></li>
      <li><button type="button" class="cs-opt" data-call-fixopen><span class="cs-lab">B · 이렇게 고쳐 달라</span><span>짧게 직접 적어 후속 메일에 넣습니다</span></button></li></ul>
      <form class="cs-fix" data-call-fix hidden><label for="cs-fix-in">회사가 확인한 내용 (영어로 한두 문장)</label><textarea id="cs-fix-in" rows="3" maxlength="240" lang="en" placeholder="e.g. We launched a new line in the US in 2026."></textarea><button type="submit" class="cs-opt cs-go">이 내용으로 계속</button></form>`;
    memoList.innerHTML = `<li><b>읽어 준 원문</b> ${esc(a.ai)} · 질문 「${esc(a.q)}」 · 측정 ${esc(a.at)} · 이름 ${a.mode === 'named' ? '있음' : '없음'}</li>`;
    talk(st, el, speech);
    focusFirst(el);
    return;
  }
  const turn = callTurn(st.f, st.retry ? st.picks.slice(0, tIndex(st, st.pos)) : st.picks);
  st.lastSpeech = turn.buyer.en;
  main.innerHTML = `${pastHtml(st.log)}<p class="cs-step">질문 ${st.pos + 1}/${total}</p>
    <p class="cs-q" lang="en" data-call-q>${esc(turn.buyer.en)}</p><p class="cs-qko">${esc(turn.buyer.ko)}</p>
    <p class="cs-src">숫자의 출처: 한국 순위 ${srcLink(genrankCategory('ko', st.f.key), `한국 ${st.f.name_ko}`)} · 북미 ${srcLink(genrankCategory('en', st.f.key), `북미 ${st.f.name_ko}`)}</p>
    <p class="cs-first" data-cs-first hidden>먼저 입부터 떼세요 <b lang="en">${esc(FIRST_WORDS[st.pos % FIRST_WORDS.length])}</b></p>
    <p class="cs-ask">하나를 소리 내어 말하고, 말한 답을 누르세요 <button type="button" class="cs-replay" data-call-replay>다시 듣기</button></p>
    <ul class="cs-opts">${turn.options.map((o, i) => `<li><button type="button" class="cs-opt" data-call-pick="${esc(o.id)}"><span class="cs-lab">${'ABCD'[i]} · ${esc(o.label)}</span><span lang="en">${esc(o.en)}</span><small>${esc(o.ko)}</small></button></li>`).join('')}</ul>`;
  memoList.innerHTML = turn.options.map((o, i) => `<li><b>${'ABCD'[i]} · ${esc(o.label)}</b> ${esc(o.card)}</li>`).join('');
  talk(st, el, turn.buyer.en);
  focusFirst(el);
}

function earQ(st, pos) {
  if (seqOf(st)[pos] === 'r') return st.ans.mode === 'named' ? 'Is that right?' : 'Your name is not in it.';
  return callTurn(st.f, st.picks.slice(0, tIndex(st, pos))).buyer.en;
}

function renderEnd(root, st) {
  stopSpeech();
  clearInterval(st.timer);
  clearTimeout(st.talkTimer);
  stopWatch(st);
  st.talkId += 1;
  const redo = st.retry;
  st.retry = false;
  if (st.mic) {
    st.mic.close();
    st.mic = null;
  }
  const el = overlayOf(root);
  el.classList.remove('talking');
  el.classList.add('cs-end');
  el.setAttribute('aria-label', '통화 종료 결과');
  const e = callEnd(st.f, st.picks, { answer: st.ans, confirm: st.confirm });
  st.endInfo = e;
  const box = root.querySelector('[data-flow-hush]');
  const nth = seqOf(st).lastIndexOf('t', seqOf(st).length - 2);
  const mine = st.gaps[nth];
  if (box && mine && mine.via !== 'early') box.innerHTML = hushHtml(st.f, mine, nth + 1);
  const ring = el.querySelector('[data-cs-time]');
  ring.textContent = `종료 ${mmss(st.sec)}`;
  const mt = mailtoOf(e.mail);
  st.mailto = mt;
  el.querySelector('[data-cs-bottom]').innerHTML = `<button type="button" class="cs-btn" data-call-copy>메일 복사</button><a class="cs-btn cs-link" data-call-mailto href="${esc(mt.href)}">메일 앱으로 열기</a><button type="button" class="cs-btn" data-call-again>다시 전화 받기</button><button type="button" class="cs-btn cs-close" data-call-hang>닫기</button>`;
  el.querySelector('[data-cs-memo]').hidden = true;
  const main = el.querySelector('[data-cs-main]');
  main.removeAttribute('aria-live');
  const lines = st.log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('');
  const top = longest(st.gaps);
  const again = top?.again;
  main.innerHTML = `<section class="cs-tape" aria-label="침묵 띠">
      <h2 class="cs-tape-h">${top ? `가장 긴 침묵 <b>${sec(top.ms)}초</b>` : '침묵을 재지 못했습니다'}${again != null ? ` <span>다시 ${sec(again)}초</span>` : ''}</h2>
      <p class="cs-tape-p">${esc(gapLine(top))}</p>
      ${tapeSvg(st.gaps)}
      ${top && top.ms > LINE_MS ? `<h3 class="call-h">내 침묵을 바이어 귀로 <small>답 자리에는 추천 첫마디가 나옵니다</small></h3>${earHtml({ q: esc(earQ(st, top.n - 1)), a: esc(FIRST_WORDS[(top.n - 1) % FIRST_WORDS.length]), ms: top.ms, again: again ?? null })}` : ''}
      <p class="cs-tape-n">바이어 질문이 끝난 때부터 ${measured(st.gaps).some((g) => g.via === 'voice') ? '마이크에 목소리가 잡힌 때' : '「말 시작」이나 답을 누른 때'}까지입니다. 소리는 녹음하지도 보내지도 않았습니다.</p>
      <p class="cs-tape-a">${top && top.ms > LINE_MS ? `<button type="button" class="cs-redo" data-call-redo="${top.n - 1}">질문 ${top.n}만 다시 받기</button>` : ''}<button type="button" class="cs-save" data-call-save>침묵 띠 그림 저장</button>${top ? '<button type="button" class="cs-save" data-call-share>이 침묵을 동료에게 들려주기</button>' : ''}</p>
      ${top ? '<p class="cs-tape-n" data-call-shared role="status">보내는 링크에는 브랜드, 바이어 질문, 초만 담깁니다.</p>' : ''}
    </section>
    <p class="call-thought"><b>바이어 속마음 한 줄</b> <span>${esc(thoughtLine(st.f, e))}</span> <small>모의 메모: 고른 답에서 규칙으로 만든 문장이며 실제 바이어의 말이 아닙니다</small></p>
    <h3 class="call-h">짚은 것·빠뜨린 것 <small>고른 말에 붙은 규칙 3개로 판정</small></h3>
    <ul class="call-check">${e.result.map((r) => `<li class="${r.ok ? 'ok' : 'no'}"><b>${r.ok ? '짚음' : '빠뜨림'}</b> ${esc(r.label)}${r.ok ? '' : `<small>${esc(r.miss)}</small>`}</li>`).join('')}</ul>
    ${e.coaching.length ? `<h3 class="call-h">흔한 실수 코칭 <small>고른 말 중 바이어가 차갑게 받은 것</small></h3>
    <ul class="call-check">${e.coaching.map((c) => `<li class="no"><span>${esc(c.ko)}</span><small lang="en">${esc(c.en)}</small></li>`).join('')}</ul>` : ''}
    ${e.trade ? `<p class="call-trade"><b>이 품목의 수출과 미국 AI</b> ${esc(e.trade)}</p>` : ''}
    <h3 class="call-h">후속 영문 메일 <small>측정된 사실만 · [ ]는 직접 채울 칸</small></h3>
    ${mt.cut ? '<p class="call-cut" data-call-cut>메일이 길어 메일 앱에는 앞부분만 들어갑니다. 전체는 「메일 복사」로 붙여 넣어 주세요.</p>' : ''}
    <pre class="call-mail" lang="en" id="call-mail-out">${esc(e.mail)}</pre>
    <details class="call-script"><summary>통화 기록 보기 <small>내가 고른 말 그대로</small></summary><ol class="call-log">${lines}</ol></details>`;
  main.scrollTop = 0;
  if (!redo) {
    record(st.f, e, st.gaps);
    listHistory();
  }
  el.querySelector('[data-call-redo], [data-call-copy]').focus({ preventScroll: true });
}

function nextStep(root, st) {
  if (st.retry) {
    renderEnd(root, st);
    return;
  }
  st.pos += 1;
  if (st.pos >= seqOf(st).length) renderEnd(root, st);
  else renderTurn(root, st);
}

function unlockVoice() {
  try {
    window.speechSynthesis?.speak(new SpeechSynthesisUtterance(' '));
  } catch {
    return;
  }
}

function say(root, text, bad, again) {
  const live = root.querySelector('[data-call-live]');
  live.hidden = !text;
  live.innerHTML = text ? `<p class="state${bad ? ' error' : ''}" role="${bad ? 'alert' : 'status'}">${esc(text)}</p>${bad && again ? '<button type="button" class="h-retry" data-retry-load>다시 시도</button>' : ''}` : '';
  live.querySelector('[data-retry-load]')?.addEventListener('click', () => {
    say(root, '');
    if (again === AGAIN.brand) swapBrand(root, root.querySelector('[data-call-brand]'));
    else start(root);
  });
}

const patient = (root, job, again = AGAIN.call) => withSlowNotice(job, (text, bad) => say(root, text, bad, again), again);

async function start(root) {
  stopEar();
  unlockVoice();
  const btn = root.querySelector('[data-call-start]');
  if (overlayOf(root) || btn.disabled) return;
  let st = state.get(root);
  if (!st) {
    const facts = await patient(root, loadFacts(root.dataset.base || ''));
    if (!facts || state.get(root)) return;
    const f = facts.find((x) => x.key === root.dataset.key && x.brand === root.dataset.brand);
    if (!f) {
      say(root, SAY.empty, true);
      return;
    }
    const answers = await patient(root, loadAnswers(root.dataset.base || ''));
    if (state.get(root)) return;
    st = { f, picks: [], voice: true, ans: answers?.items?.[`${f.key}|${f.brand}`] || null, lost: !answers };
    state.set(root, st);
  }
  st.picks = [];
  st.pos = 0;
  st.log = [];
  st.confirm = null;
  st.opener = btn;
  root.classList.add('on');
  btn.textContent = '통화 중';
  btn.disabled = true;
  st.gaps = [];
  st.retry = false;
  btn.textContent = '연결 중';
  st.mic = await openMic();
  st.useMic = !!st.mic;
  btn.textContent = '통화 중';
  const el = buildOverlay(root, st);
  tick(st, el);
  renderTurn(root, st);
  if (st.lost) el.querySelector('.cs-step').insertAdjacentHTML('afterend', `<p class="cs-src" role="status">${esc(SAY.noAnswer)}</p>`);
}

function hang(root) {
  stopEar();
  stopSpeech();
  const st = state.get(root);
  if (st) {
    clearInterval(st.timer);
    clearTimeout(st.talkTimer);
    stopWatch(st);
    st.talkId = (st.talkId || 0) + 1;
    st.mic?.close();
    st.mic = null;
    st.picks = [];
  }
  overlayOf(root)?.remove();
  document.documentElement.classList.remove('cs-lock');
  const live = root.querySelector('[data-call-live]');
  live.hidden = true;
  live.innerHTML = '';
  root.classList.remove('on');
  const btn = root.querySelector('[data-call-start]');
  btn.textContent = '받기';
  btn.disabled = false;
  if (st?.opener) st.opener.focus({ preventScroll: true });
}

async function redo(root, st, pos) {
  stopEar();
  const el = overlayOf(root);
  const btn = el.querySelector('[data-call-redo]');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = '연결 중';
  const mic = st.useMic ? await openMic() : null;
  if (overlayOf(root) !== el) {
    mic?.close();
    return;
  }
  st.pos = pos;
  st.retry = true;
  el.classList.remove('cs-end');
  el.setAttribute('aria-label', '바이어 통화 중');
  el.querySelector('[data-cs-bottom]').innerHTML = liveBottom(st);
  st.mic = mic;
  st.useMic = !!st.mic;
  tick(st, el);
  renderTurn(root, st);
}

async function saveTape(st, btn) {
  const css = getComputedStyle(document.documentElement);
  const c = (n) => css.getPropertyValue(n).trim();
  const inner = tapeSvg(st.gaps);
  const [, w, h] = inner.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  const top = longest(st.gaps);
  const style = `text{font-family:Pretendard,"Malgun Gothic",sans-serif;fill:${c('--ink')};font-size:13px}.t-h{font-size:11px}.t-s.max{font-weight:800;fill:${c('--hush-ink')}}.t-gap{opacity:.5}.t-gap.max{opacity:1}.t-buyer{fill:#9a9488}.t-gap,.t-again{fill:${c('--hush')}}.t-again{fill:${c('--pick')}}.t-line{stroke:${c('--ink')};stroke-dasharray:3 3}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${Math.round(((h + 152) / (w + 40)) * 1080)}" viewBox="0 0 ${w + 40} ${h + 152}"><style>${style}</style><rect width="100%" height="100%" fill="${c('--paper')}"/><text x="20" y="34" style="font-size:14px">${esc(shareLine(st.f.brand, top)[0])}</text><text x="20" y="62" style="font-size:21px;font-weight:800">${esc(shareLine(st.f.brand, top)[1])}</text><g transform="translate(20 88)">${inner.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><text x="20" y="${h + 128}" style="font-size:11px">내일 만날 바이어가 오늘 밤 전화합니다 · 질문 출처: GenRank.com</text></svg>`;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    img.src = url;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    cv.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'silence-tape.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    btn.textContent = '저장했습니다';
  } catch {
    btn.textContent = '이 브라우저에서는 저장이 막혀 있습니다';
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function shareHush(root, st) {
  const top = longest(st.gaps);
  const pos = top.n - 1;
  const turn = seqOf(st)[pos] === 'r' ? (st.ans.mode === 'named' ? 'r1' : 'r0') : st.picks.slice(0, tIndex(st, pos)).join('.');
  const url = hearLink(new URL(`${root.dataset.base || ''}index.html`, location.href).href.replace(/index\.html$/, ''), { key: st.f.key, brand: st.f.brand, ms: top.ms, again: top.again ?? null, turn });
  const out = root.querySelector('[data-call-shared]');
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: '바이어가 들은 내 침묵', text: `${st.f.brand} 전화에서 나는 ${sec(top.ms)}초 조용했습니다.`, url });
      out.textContent = '보냈습니다. 받은 사람은 「바이어 귀로 듣기」만 누르면 됩니다.';
      return;
    }
    await navigator.clipboard.writeText(url);
    out.textContent = '링크를 복사했습니다. 받은 사람은 「바이어 귀로 듣기」만 누르면 됩니다.';
  } catch (e) {
    if (e.name === 'AbortError') return;
    out.innerHTML = `이 주소를 길게 눌러 복사하세요: <a href="${esc(url)}">${esc(url)}</a>`;
  }
}

async function copyMail(root, btn) {
  const text = root.querySelector('#call-mail-out').textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = '복사했습니다';
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.className = 'memo';
    area.rows = 12;
    area.readOnly = true;
    root.querySelector('#call-mail-out').after(area);
    area.select();
    btn.textContent = '위 글을 길게 눌러 복사하세요';
  }
}

function trap(e) {
  const root = e.target.closest?.('[data-call]') || document.querySelector('[data-call].on');
  const el = root && overlayOf(root);
  if (!el) return;
  if (e.key === 'Escape') {
    hang(root);
    return;
  }
  if (e.key !== 'Tab') return;
  const items = [...el.querySelectorAll('button:not([disabled]), textarea, a[href], summary')].filter((x) => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items.at(-1);
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

document.addEventListener('keydown', trap);

function pushReadLog(st) {
  st.log.push(...readLog(st.f, st.ans, st.confirm));
}

document.addEventListener('click', (e) => {
  const root = e.target.closest('[data-call]');
  if (!root) return;
  const t = e.target.closest('button');
  if (!t) return;
  const st = state.get(root);
  if (t.hasAttribute('data-call-start')) start(root);
  else if (t.hasAttribute('data-call-hang')) hang(root);
  else if (t.hasAttribute('data-call-again')) {
    hang(root);
    start(root);
  } else if (t.hasAttribute('data-call-copy')) copyMail(root, t);
  else if (t.hasAttribute('data-call-memo')) {
    const memo = root.querySelector('[data-cs-memo]');
    memo.hidden = !memo.hidden;
    t.setAttribute('aria-expanded', String(!memo.hidden));
    t.textContent = memo.hidden ? '실측 메모' : '메모 닫기';
  } else if (t.hasAttribute('data-call-voice') && st) {
    st.voice = !st.voice;
    t.setAttribute('aria-pressed', st.voice);
    t.textContent = st.voice ? '음성 끄기' : '음성 켜기';
    if (!st.voice) stopSpeech();
  } else if (t.hasAttribute('data-call-replay') && st) {
    const saved = st.voice;
    st.voice = true;
    talk(st, overlayOf(root), st.lastSpeech);
    st.voice = saved;
  } else if (t.hasAttribute('data-call-speak') && st) {
    hushEnd(st, overlayOf(root), performance.now() - st.hush.t0, 'tap');
  } else if (t.hasAttribute('data-call-redo') && st) redo(root, st, Number(t.dataset.callRedo));
  else if (t.hasAttribute('data-call-save') && st) saveTape(st, t);
  else if (t.hasAttribute('data-call-share') && st) shareHush(root, st);
  else if (t.hasAttribute('data-call-yes') && st) {
    takeGap(st, overlayOf(root));
    if (!st.retry) {
      st.confirm = { status: 'ok' };
      pushReadLog(st);
    }
    nextStep(root, st);
  } else if (t.hasAttribute('data-call-fixopen')) {
    const form = root.querySelector('[data-call-fix]');
    form.hidden = false;
    if (st.phase === 'hush') hushEnd(st, overlayOf(root), performance.now() - st.hush.t0, 'pick');
    form.querySelector('textarea').focus();
  } else if (t.hasAttribute('data-call-pick') && st) {
    takeGap(st, overlayOf(root));
    if (st.retry) {
      nextStep(root, st);
      return;
    }
    const turn = callTurn(st.f, st.picks);
    const o = turn.options.find((x) => x.id === t.dataset.callPick);
    st.log.push({ who: 'buyer', en: turn.buyer.en, ko: turn.buyer.ko }, { who: 'me', en: o.en, ko: o.ko });
    st.picks.push(o.id);
    nextStep(root, st);
  }
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ex-copy]');
  if (!b) return;
  const pre = document.getElementById(b.dataset.exCopy);
  try {
    await navigator.clipboard.writeText(pre.textContent);
    b.textContent = '복사했습니다';
  } catch {
    getSelection().selectAllChildren(pre);
    b.textContent = '글을 골라 두었습니다. 길게 눌러 복사하세요';
  }
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-swap]');
  if (!b) return;
  const sel = document.querySelector('[data-call-brand]');
  sel.value = b.dataset.swap;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  sel.closest('[data-call]').querySelector('.h-phone').scrollIntoView({ block: 'start' });
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-call-fix]');
  if (!form) return;
  e.preventDefault();
  const root = form.closest('[data-call]');
  const st = state.get(root);
  const text = form.querySelector('textarea').value.replace(/\s+/g, ' ').trim();
  if (!text) {
    form.querySelector('textarea').focus();
    return;
  }
  takeGap(st, overlayOf(root));
  st.confirm = { status: 'fix', fix: text };
  if (!st.retry) pushReadLog(st);
  nextStep(root, st);
});

async function swapBrand(root, sel) {
  const [key, brand] = sel.value.split('|');
  const facts = await patient(root, loadFacts(root.dataset.base || ''), AGAIN.brand);
  if (sel.value !== `${key}|${brand}`) return null;
  const f = facts?.find((x) => x.key === key && x.brand === brand);
  if (!f) {
    if (facts) say(root, SAY.empty, true);
    sel.value = `${root.dataset.key}|${root.dataset.brand}`;
    return null;
  }
  hang(root);
  state.delete(root);
  root.dataset.key = key;
  root.dataset.brand = brand;
  root.querySelector('[data-call-sum]').innerHTML = summaryLine(f);
  const fact = root.querySelector('[data-call-fact]');
  if (fact) fact.innerHTML = factLine(f);
  (root.querySelector('[data-call-script]') || document.querySelector('[data-call-script]')).innerHTML = transcriptHtml(f);
  const open = root.querySelector('[data-call-open]');
  if (open) open.innerHTML = openingLine(f);
  stopEar();
  const earLine = root.querySelector(':scope > .ear [data-ear-q]');
  if (earLine) setEar(earLine.closest('[data-ear]'), { ms: SAMPLE.ms, again: SAMPLE.again, q: mainQuestion(f).en });
  (root.querySelector('.call-script summary small') || document.querySelector('.call-script summary small')).textContent = `${f.brand} · 선택지를 첫 번째로 고른 한 편`;
  const flow = root.querySelector('[data-flow]');
  if (!flow) return f;
  root.querySelector('[data-call-ask]').innerHTML = askHtml(f);
  flow.innerHTML = flowHtml(f, null, null);
  const answers = await patient(root, loadAnswers(root.dataset.base || ''));
  if (root.dataset.key !== key || root.dataset.brand !== brand) return null;
  if (!answers) say(root, SAY.noAnswer, true);
  const a = answers?.items?.[`${key}|${brand}`] || null;
  flow.innerHTML = flowHtml(f, a, null);
  document.querySelector('[data-ex-next]').innerHTML = nextItems(f, a);
  const m = sampleMail(f, a);
  document.getElementById('ex-mail').textContent = m.mail;
  document.querySelector('[data-ex-mailto]').href = m.href;
  return f;
}

document.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-call-brand]');
  if (sel) swapBrand(sel.closest('[data-call]'), sel);
});

async function openHear() {
  const h = readHear(location.hash);
  const root = document.querySelector('.h-top[data-call]');
  if (!h || !root) return;
  const sel = root.querySelector('[data-call-brand]');
  const want = `${h.key}|${h.brand}`;
  if (![...sel.options].some((o) => o.value === want)) {
    say(root, SAY.empty, true);
    return;
  }
  hang(root);
  sel.value = want;
  const f = await swapBrand(root, sel);
  const q = f && askedText(f, h.turn);
  if (!q) return;
  setEar(root.querySelector(':scope > .ear'), { ms: h.ms, again: h.again, q, from: `받은 링크입니다. ${f.brand} 전화에서 이 질문 뒤에 ${sec(h.ms)}초 조용했습니다. 「바이어 귀로 듣기」를 누르세요.` });
  root.scrollIntoView({ block: 'start' });
}

function markStale() {
  const el = document.querySelector('[data-next]');
  if (el && isStale(el.dataset.next)) el.textContent = SAY.stale;
}

markStale();
openHear();
addEventListener('hashchange', openHear);
document.addEventListener('click', (e) => {
  if (e.target.closest('a[href^="#hear?"]')?.hash === location.hash && location.hash) openHear();
});
