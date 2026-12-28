import { loadIndex, loadCategory, newSince, watchList, toggleWatch, LoadError } from './data.js';
import { homeView, resultsView, detailView, memoText, esc } from './views.js';
import { formatWeek, formatMonthEdition } from './labels.js';
import { SAY, SLOW_MS } from './states.js';

const app = document.getElementById('app');
const weeks = document.getElementById('weeks');
const ui = { query: '', group: 'all', fresh: [] };
let index = null;
const HOME_TITLE = document.title;

function errorView(message) {
  return `<section class="state error" role="alert">
    <p>${esc(message)}</p>
    <p><button type="button" class="btn" data-retry>다시 불러오기</button> <a href="#">처음 화면으로</a></p>
  </section>`;
}

async function renderHome(keepFocus) {
  app.innerHTML = homeView(index, { ...ui, watch: watchList() });
  if (keepFocus) {
    const q = document.getElementById('q');
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  }
}

async function renderDetail(key) {
  app.innerHTML = '<p class="state">카테고리 데이터를 불러오는 중…</p>';
  const c = await loadCategory(key);
  app.innerHTML = detailView(c, { watching: watchList().includes(key) });
  document.getElementById('pp-home')?.setAttribute('hidden', '');
  document.title = `${c.name_ko} — 바이어 전화 근거 자료`;
  app.dataset.key = key;
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function route() {
  const slow = setTimeout(() => {
    app.innerHTML = `<p class="state" role="status">${esc(SAY.slow)}</p>`;
  }, SLOW_MS);
  try {
    if (!index) {
      index = await loadIndex();
      if (!index.categories?.length) throw new LoadError('아직 측정 데이터가 없습니다. 첫 수집이 끝나면 여기에 나타납니다.');
      ui.fresh = newSince(index);
      const fresh = document.querySelector('[data-again-fresh]');
      if (fresh && ui.fresh.length) {
        fresh.textContent = `지난번 보신 뒤 ${ui.fresh.join('·')} 새 측정이 들어왔습니다.`;
        fresh.hidden = false;
      }
      weeks.textContent = `북미 ${formatMonthEdition(index.na_week)} · 한국 ${formatWeek(index.kr_week)}`;
    }
    const m = location.hash.match(/^#c\/([a-z0-9-]+)$/);
    if (m) await renderDetail(m[1]);
    else {
      document.title = HOME_TITLE;
      delete app.dataset.key;
      document.getElementById('pp-home')?.removeAttribute('hidden');
      await renderHome(false);
    }
  } catch (e) {
    app.innerHTML = errorView(e instanceof LoadError ? e.message : '화면을 그리다 문제가 생겼습니다. 다시 불러와 주세요.');
    if (!(e instanceof LoadError)) console.error(e);
  } finally {
    clearTimeout(slow);
  }
}

function renderResults() {
  const box = document.getElementById('results');
  if (box) box.innerHTML = resultsView(index, ui);
}

app.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  ui.query = e.target.value;
  renderResults();
});

app.addEventListener('click', async (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.group) {
    ui.group = t.dataset.group;
    renderHome(false);
  } else if (t.hasAttribute('data-clear')) {
    ui.query = '';
    renderHome(true);
  } else if (t.hasAttribute('data-retry')) {
    index = null;
    route();
  } else if (t.hasAttribute('data-watch')) {
    const on = toggleWatch(app.dataset.key);
    t.setAttribute('aria-pressed', on);
    t.textContent = on ? '지켜보는 중' : '이 카테고리 지켜보기';
  } else if (t.hasAttribute('data-copy')) {
    const c = await loadCategory(app.dataset.key);
    const text = memoText(c);
    try {
      await navigator.clipboard.writeText(text);
      t.textContent = '복사했습니다';
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.className = 'memo';
      area.rows = 9;
      area.readOnly = true;
      t.closest('.actions').after(area);
      area.select();
      t.textContent = '아래 글을 길게 눌러 복사하세요';
    }
  }
});

window.addEventListener('hashchange', route);
route();
