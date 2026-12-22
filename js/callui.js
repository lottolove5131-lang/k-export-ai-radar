import { callTurn, callEnd, summaryLine, transcriptHtml, openingLine, thoughtLine, readLog, mailtoOf, esc, BUYER } from './call.js';
import { buyerSpeech } from './answer.js';

const state = new WeakMap();
const cache = {};

function loadJson(base, name) {
  const k = base + name;
  if (!cache[k]) {
    cache[k] = fetch(`${base}data/${name}`, { cache: 'no-cache' })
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

function speak(text, st, onEnd) {
  try {
    if (!st.voice || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.97;
    u.onend = onEnd;
    u.onerror = onEnd;
    window.speechSynthesis.speak(u);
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

function record(f, e) {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const list = readStore(CALLS_KEY, []);
  list.unshift({ d: day, brand: f.brand, cat: f.name_ko, ok: e.result.filter((r) => r.ok).length, total: e.result.length });
  writeStore(CALLS_KEY, list.slice(0, 20));
}

function listHistory() {
  const box = document.querySelector('[data-again-list]');
  if (!box) return;
  const list = readStore(CALLS_KEY, []);
  if (!list.length) return;
  box.innerHTML = list.slice(0, 3).map((c) => `<li><b>${esc(c.d)}</b> ${esc(c.brand)} <small>${esc(c.cat)}</small> · 짚은 규칙 ${c.ok}/${c.total}</li>`).join('');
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

function overlayOf(root) {
  return root.querySelector('[data-cs]');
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
    <div class="cs-wave" data-cs-wave aria-hidden="true">${BARS}</div>
    <div class="cs-main" data-cs-main aria-live="polite"></div>
    <div class="cs-memo" data-cs-memo hidden><p class="cs-memo-h">실측 메모 · GenRank.com</p><p class="cs-memo-sum">${summaryLine(st.f)}</p><ul class="cs-memo-list" data-cs-memo-list></ul></div>
    <footer class="cs-bottom" data-cs-bottom>
      <button type="button" class="cs-btn" data-call-memo aria-expanded="false">실측 메모 보기</button>
      <button type="button" class="cs-btn" data-call-voice aria-pressed="${st.voice}">${st.voice ? '음성 끄기' : '음성 켜기'}</button>
      <button type="button" class="cs-hang" data-call-hang aria-label="전화 끊기"><span>끊기</span></button>
    </footer>`;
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
  const est = Math.min(9000, 1200 + text.split(/s+/).length * 330);
  const t0 = Date.now();
  const done = () => {
    clearTimeout(st.talkTimer);
    el.classList.remove('talking');
  };
  const early = () => {
    clearTimeout(st.talkTimer);
    st.talkTimer = setTimeout(done, Math.max(0, est - (Date.now() - t0)));
  };
  const spoke = speak(text, st, early);
  st.talkTimer = setTimeout(done, spoke ? 60000 : est);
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
      <button type="button" class="cs-replay" data-call-replay>다시 듣기</button>
      <ul class="cs-opts"><li><button type="button" class="cs-opt" data-call-yes><span class="cs-lab">${a.mode === 'named' ? 'A · 맞다' : 'A · 알겠다'}</span><span>${a.mode === 'named' ? '이 소개는 맞습니다' : '들었습니다. 이 답은 메일에 넣지 않습니다'}</span></button></li>
      <li><button type="button" class="cs-opt" data-call-fixopen><span class="cs-lab">B · 이렇게 고쳐 달라</span><span>짧게 직접 적어 후속 메일에 넣습니다</span></button></li></ul>
      <form class="cs-fix" data-call-fix hidden><label for="cs-fix-in">회사가 확인한 내용 (영어로 한두 문장)</label><textarea id="cs-fix-in" rows="3" maxlength="240" lang="en" placeholder="e.g. We launched a new line in the US in 2026."></textarea><button type="submit" class="cs-opt cs-go">이 내용으로 계속</button></form>`;
    memoList.innerHTML = `<li><b>읽어 준 원문</b> ${esc(a.ai)} · 질문 「${esc(a.q)}」 · 측정 ${esc(a.at)} · 이름 ${a.mode === 'named' ? '있음' : '없음'}</li>`;
    talk(st, el, speech);
    focusFirst(el);
    return;
  }
  const turn = callTurn(st.f, st.picks);
  st.lastSpeech = turn.buyer.en;
  main.innerHTML = `${pastHtml(st.log)}<p class="cs-step">질문 ${st.pos + 1}/${total}</p>
    <p class="cs-q" lang="en" data-call-q>${esc(turn.buyer.en)}</p><p class="cs-qko">${esc(turn.buyer.ko)}</p>
    <button type="button" class="cs-replay" data-call-replay>다시 듣기</button>
    <p class="cs-ask">어떻게 답할까요?</p>
    <ul class="cs-opts">${turn.options.map((o, i) => `<li><button type="button" class="cs-opt" data-call-pick="${esc(o.id)}"><span class="cs-lab">${'ABCD'[i]} · ${esc(o.label)}</span><span lang="en">${esc(o.en)}</span><small>${esc(o.ko)}</small></button></li>`).join('')}</ul>`;
  memoList.innerHTML = turn.options.map((o, i) => `<li><b>${'ABCD'[i]} · ${esc(o.label)}</b> ${esc(o.card)}</li>`).join('');
  talk(st, el, turn.buyer.en);
  focusFirst(el);
}

function renderEnd(root, st) {
  stopSpeech();
  clearInterval(st.timer);
  clearTimeout(st.talkTimer);
  const el = overlayOf(root);
  el.classList.remove('talking');
  el.classList.add('cs-end');
  el.setAttribute('aria-label', '통화 종료 결과');
  const e = callEnd(st.f, st.picks, { answer: st.ans, confirm: st.confirm });
  st.endInfo = e;
  const ring = el.querySelector('[data-cs-time]');
  ring.textContent = `종료 ${mmss(st.sec)}`;
  const mt = mailtoOf(e.mail);
  st.mailto = mt;
  el.querySelector('[data-cs-bottom]').innerHTML = `<button type="button" class="cs-btn" data-call-copy>메일 복사</button><a class="cs-btn cs-link" data-call-mailto href="${esc(mt.href)}">메일 앱으로 열기</a><button type="button" class="cs-btn" data-call-again>다시 전화 받기</button><button type="button" class="cs-btn cs-close" data-call-hang>닫기</button>`;
  el.querySelector('[data-cs-memo]').hidden = true;
  const main = el.querySelector('[data-cs-main]');
  main.removeAttribute('aria-live');
  const lines = st.log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('');
  main.innerHTML = `<p class="call-thought"><b>바이어 속마음 한 줄</b> <span>${esc(thoughtLine(st.f, e))}</span> <small>모의 메모: 고른 답에서 규칙으로 만든 문장이며 실제 바이어의 말이 아닙니다</small></p>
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
  record(st.f, e);
  listHistory();
  el.querySelector('[data-call-copy]').focus({ preventScroll: true });
}

function nextStep(root, st) {
  st.pos += 1;
  if (st.pos >= seqOf(st).length) renderEnd(root, st);
  else renderTurn(root, st);
}

async function start(root) {
  const btn = root.querySelector('[data-call-start]');
  if (overlayOf(root)) return;
  let st = state.get(root);
  if (!st) {
    let facts;
    try {
      facts = await loadFacts(root.dataset.base || '');
    } catch {
      const live = root.querySelector('[data-call-live]');
      live.hidden = false;
      live.innerHTML = '<p class="state error" role="alert">통화 데이터를 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.</p>';
      return;
    }
    const f = facts.find((x) => x.key === root.dataset.key && x.brand === root.dataset.brand);
    if (!f) return;
    const answers = await loadAnswers(root.dataset.base || '');
    st = { f, picks: [], voice: true, ans: answers?.items?.[`${f.key}|${f.brand}`] || null };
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
  const el = buildOverlay(root, st);
  tick(st, el);
  renderTurn(root, st);
}

function hang(root) {
  stopSpeech();
  const st = state.get(root);
  if (st) {
    clearInterval(st.timer);
    clearTimeout(st.talkTimer);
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
    t.textContent = memo.hidden ? '실측 메모 보기' : '실측 메모 닫기';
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
  } else if (t.hasAttribute('data-call-yes') && st) {
    st.confirm = { status: 'ok' };
    pushReadLog(st);
    nextStep(root, st);
  } else if (t.hasAttribute('data-call-fixopen')) {
    const form = root.querySelector('[data-call-fix]');
    form.hidden = false;
    form.querySelector('textarea').focus();
  } else if (t.hasAttribute('data-call-pick') && st) {
    const turn = callTurn(st.f, st.picks);
    const o = turn.options.find((x) => x.id === t.dataset.callPick);
    st.log.push({ who: 'buyer', en: turn.buyer.en, ko: turn.buyer.ko }, { who: 'me', en: o.en, ko: o.ko });
    st.picks.push(o.id);
    nextStep(root, st);
  }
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
  st.confirm = { status: 'fix', fix: text };
  pushReadLog(st);
  nextStep(root, st);
});

document.addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-call-brand]');
  if (!sel) return;
  const root = sel.closest('[data-call]');
  const [key, brand] = sel.value.split('|');
  let facts;
  try {
    facts = await loadFacts(root.dataset.base || '');
  } catch {
    return;
  }
  const f = facts.find((x) => x.key === key && x.brand === brand);
  if (!f) return;
  hang(root);
  state.delete(root);
  root.dataset.key = key;
  root.dataset.brand = brand;
  root.querySelector('[data-call-sum]').innerHTML = summaryLine(f);
  root.querySelector('[data-call-script]').innerHTML = transcriptHtml(f);
  const open = root.querySelector('[data-call-open]');
  if (open) open.innerHTML = openingLine(f);
  root.querySelector('.call-script summary small').textContent = `${f.brand} · 선택지를 첫 번째로 고른 한 편`;
});
