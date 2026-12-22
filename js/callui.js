import { callTurn, callEnd, summaryLine, transcriptHtml, openingLine, esc } from './call.js';

const state = new WeakMap();
let factsPromise = null;

function loadFacts(base) {
  if (!factsPromise) {
    factsPromise = fetch(`${base}data/call.json`, { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .catch((e) => {
        factsPromise = null;
        throw e;
      });
  }
  return factsPromise;
}

function speak(text, st) {
  try {
    if (!st.voice || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.97;
    window.speechSynthesis.speak(u);
  } catch {
    return;
  }
}

function stopSpeech() {
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    return;
  }
}

const logHtml = (log) => `<ol class="call-log">${log.map((l) => `<li class="${l.who}"><b>${l.who === 'buyer' ? '바이어' : '나'}</b><span lang="en">${esc(l.en)}</span><small>${esc(l.ko)}</small></li>`).join('')}</ol>`;

function renderTurn(root, st) {
  const live = root.querySelector('[data-call-live]');
  const n = st.picks.length;
  const turn = callTurn(st.f, st.picks);
  const said = [];
  for (let i = 0; i < n; i++) {
    const t = callTurn(st.f, st.picks.slice(0, i));
    const o = t.options.find((x) => x.id === st.picks[i]);
    said.push({ who: 'buyer', en: t.buyer.en, ko: t.buyer.ko }, { who: 'me', en: o.en, ko: o.ko });
  }
  live.hidden = false;
  live.innerHTML = `<p class="call-step"><b>통화 중 · ${n + 1}/3</b>
      <button type="button" class="call-mini" data-call-voice aria-pressed="${st.voice}">${st.voice ? '음성 끄기' : '음성 켜기'}</button>
      <button type="button" class="call-mini" data-call-hang>끊기</button></p>
    ${said.length ? logHtml(said) : ''}
    <blockquote class="call-buyer"><b>바이어</b><span lang="en" data-call-q>${esc(turn.buyer.en)}</span><small>${esc(turn.buyer.ko)}</small>
      <button type="button" class="call-mini" data-call-replay>다시 듣기</button></blockquote>
    <p class="call-ask">어떻게 답할까요? 말은 짧게, 숫자는 자료 칸에 있습니다.</p>
    <ul class="call-opts">${turn.options.map((o, i) => `<li>
      <button type="button" class="call-opt" data-call-pick="${esc(o.id)}"><span class="call-lab">${'ABCD'[i]} · ${esc(o.label)}</span><span lang="en">${esc(o.en)}</span><small>${esc(o.ko)}</small></button>
      <p class="call-card"><b>자료 칸</b> ${esc(o.card)}</p></li>`).join('')}</ul>`;
  speak(turn.buyer.en, st);
  live.querySelector('.call-opt')?.focus({ preventScroll: true });
}

function renderEnd(root, st) {
  stopSpeech();
  const e = callEnd(st.f, st.picks);
  const live = root.querySelector('[data-call-live]');
  live.hidden = false;
  live.innerHTML = `<p class="call-step"><b>통화 종료</b></p>
    <h3 class="call-h">통화 기록 <small>내가 고른 말 그대로</small></h3>
    ${logHtml(e.log)}
    <h3 class="call-h">짚은 것·빠뜨린 것 <small>고른 말에 붙은 규칙 3개로 판정</small></h3>
    <ul class="call-check">${e.result.map((r) => `<li class="${r.ok ? 'ok' : 'no'}"><b>${r.ok ? '짚음' : '빠뜨림'}</b> ${esc(r.label)}${r.ok ? '' : `<small>${esc(r.miss)}</small>`}</li>`).join('')}</ul>
    ${e.coaching.length ? `<h3 class="call-h">흔한 실수 코칭 <small>고른 말 중 바이어가 차갑게 받은 것</small></h3>
    <ul class="call-check">${e.coaching.map((c) => `<li class="no"><span>${esc(c.ko)}</span><small lang="en">${esc(c.en)}</small></li>`).join('')}</ul>` : ''}
    ${e.trade ? `<p class="call-trade"><b>이 품목의 수출과 미국 AI</b> ${esc(e.trade)}</p>` : ''}
    <h3 class="call-h">후속 영문 메일 <small>측정된 사실만 · [ ]는 직접 채울 칸</small></h3>
    <pre class="call-mail" lang="en" id="call-mail-out">${esc(e.mail)}</pre>
    <p class="call-actions"><button type="button" class="btn" data-call-copy>메일 복사</button> <button type="button" class="btn ghost" data-call-again>다시 전화 받기</button></p>`;
  live.dataset.done = '1';
  record(st.f, e);
  listHistory();
  live.scrollIntoView({ block: 'nearest' });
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

async function start(root) {
  const btn = root.querySelector('[data-call-start]');
  let st = state.get(root);
  if (!st) {
    let facts;
    try {
      facts = await loadFacts(root.dataset.base || '');
    } catch {
      root.querySelector('[data-call-live]').hidden = false;
      root.querySelector('[data-call-live]').innerHTML = '<p class="state error" role="alert">통화 데이터를 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.</p>';
      return;
    }
    const f = facts.find((x) => x.key === root.dataset.key && x.brand === root.dataset.brand);
    if (!f) return;
    st = { f, picks: [], voice: true };
    state.set(root, st);
  }
  st.picks = [];
  root.classList.add('on');
  btn.textContent = '통화 중';
  btn.disabled = true;
  renderTurn(root, st);
}

function hang(root) {
  stopSpeech();
  const st = state.get(root);
  if (st) st.picks = [];
  const live = root.querySelector('[data-call-live]');
  live.hidden = true;
  live.innerHTML = '';
  delete live.dataset.done;
  root.classList.remove('on');
  const btn = root.querySelector('[data-call-start]');
  btn.textContent = '받기';
  btn.disabled = false;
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
    btn.closest('.call-actions').after(area);
    area.select();
    btn.textContent = '아래 글을 길게 눌러 복사하세요';
  }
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
  else if (t.hasAttribute('data-call-voice') && st) {
    st.voice = !st.voice;
    t.setAttribute('aria-pressed', st.voice);
    t.textContent = st.voice ? '음성 끄기' : '음성 켜기';
    if (!st.voice) stopSpeech();
  } else if (t.hasAttribute('data-call-replay') && st) {
    const saved = st.voice;
    st.voice = true;
    speak(root.querySelector('[data-call-q]').textContent, st);
    st.voice = saved;
  } else if (t.hasAttribute('data-call-pick') && st) {
    st.picks.push(t.dataset.callPick);
    if (st.picks.length >= 3) renderEnd(root, st);
    else renderTurn(root, st);
  }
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
