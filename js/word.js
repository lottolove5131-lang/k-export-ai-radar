import { genrankQuestion, genrankCategory, srcLink, formatMonthEdition } from './labels.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const matcher = (names) => new RegExp(`(?<![A-Za-z0-9])(?:${names.map(escRe).join('|')})(?![A-Za-z0-9])`, 'i');
export const asksKorean = (text) => /\bkorean?\b|k-beauty/i.test(text);

export function countWord(cats, brands, pool) {
  const any = matcher(pool);
  const zero = () => ({ questions: 0, answers: 0, named: 0 });
  const sum = { all: zero(), asked: zero(), plain: zero() };
  const by = {};
  for (const [key, c] of Object.entries(cats)) {
    const mine = brands.filter((b) => b.key === key).map((b) => ({ ...b, rx: matcher(b.names), asked: 0, plain: 0 }));
    const row = (by[key] = { week: c.week, asked: zero(), plain: zero(), question: null, brands: {} });
    for (const q of c.questions) {
      const side = asksKorean(q.text) ? 'asked' : 'plain';
      if (side === 'asked') row.question = { slug: q.slug, text: q.text };
      const texts = q.responses.map((r) => r.response_text).filter(Boolean);
      const named = texts.filter((t) => any.test(t)).length;
      for (const box of [sum.all, sum[side], row[side]]) {
        box.questions += 1;
        box.answers += texts.length;
        box.named += named;
      }
      for (const b of mine) b[side] += texts.filter((t) => b.rx.test(t)).length;
    }
    for (const b of mine) row.brands[b.brand] = { asked: b.asked, plain: b.plain };
  }
  return { ...sum, by };
}

export function wordFact(w, key, brand) {
  const c = w?.by?.[key];
  const b = c?.brands?.[brand];
  return b ? { q: c.question, asked: [b.asked, c.asked.answers], plain: [b.plain, c.plain.answers], nq: c.plain.questions } : null;
}

export function wordLine(x) {
  if (!x) return '';
  if (x.q) return `「Korean」이 든 질문에서는 답 ${x.asked[1]}편 중 ${x.asked[0]}편, 없는 질문에서는 ${x.plain[1]}편 중 ${x.plain[0]}편에 이름이 나옵니다.`;
  return `미국 AI의 이 품목 답 ${x.plain[1]}편 중 ${x.plain[0]}편에 이름이 나옵니다(질문 ${x.nq}개).`;
}

export function wordSection(w, f, names = {}) {
  const c = w?.by?.[f.key];
  const b = c?.brands?.[f.brand];
  if (!c?.question || !b?.asked) return '';
  const rows = Object.entries(c.brands).filter(([, x]) => x.asked || x.plain).sort((p, q) => q[1].asked - p[1].asked || p[1].plain - q[1].plain);
  const none = Object.entries(c.brands).filter(([, x]) => !x.asked && !x.plain).map(([n]) => n);
  const elsewhere = Object.entries(w.by).filter(([k, x]) => k !== f.key && x.brands[f.brand]?.plain).map(([k, x]) => [names[k] || k, [x.brands[f.brand].plain, x.plain.answers], k]);
  const pages = (n, t, label, cls) => `<figure class="w-pages ${cls}"><figcaption>${label}</figcaption><p><b>${n}</b>/${t}편</p><span aria-hidden="true">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(t - n)}</span></figure>`;
  const bar = (n, t, cls) => `<span class="w-bar ${cls}" style="--w:${((n / t) * 100).toFixed(1)}%"><b>${n}</b>/${t}편</span>`;
  return `<section class="h-word" aria-labelledby="wd-h">
    <h2 id="wd-h">미국 AI의 ${esc(f.name_ko)} 답에서 <span class="nb">${esc(f.brand)}</span> 이름은 <span class="nb">「Korean」이</span> 든 질문에서${b.plain ? ' 주로' : '만'} 나왔습니다</h2>
    <div class="w-two">${pages(b.asked, c.asked.answers, '「Korean」이 든 질문', 'in')}${pages(b.plain, c.plain.answers, `그 말이 없는 질문 ${c.plain.questions}개`, 'out')}</div>
    <p>네모 하나가 답 한 편이고, 칠한 네모가 이름이 나온 답입니다. 그 질문에는 AI 6곳 중 ${b.asked}곳이 이름을 댔고, 그 말이 없는 질문 ${c.plain.questions}개의 답 ${c.plain.answers}편에는 <b>${b.plain}번</b>입니다. 순위표에는 북미 ${f.na_rank}위로만 보입니다.</p>
    <p class="finding-src">「Korean」이 든 질문 ${srcLink(genrankQuestion('en', c.question.slug), c.question.text)}, 나머지 질문 ${srcLink(genrankCategory('en', f.key), `북미 ${f.name_ko}`)}</p>
    <p class="h-say"><b>그래서 바이어에게 이렇게 말합니다</b> <span lang="en">Ask your AI for <em>Korean</em> ${esc(f.name_en.toLowerCase())} brands. ${b.asked} of 6 services name ${esc(f.brand)}.</span> <small>이 한 줄은 끊고 받는 메일에도 들어갑니다.</small></p>
    <details class="more"><summary>다른 한국 브랜드와 견주기</summary><p>${elsewhere.length ? ` 같은 ${esc(f.brand)}이 ${elsewhere.map(([n, x, k]) => `${esc(n)} 답에서는 ${x[1]}편 중 ${x[0]}편(${srcLink(genrankCategory('en', k), `북미 ${n}`)})`).join(', ')}에 그 말 없이도 나옵니다. 어느 품목으로 말을 꺼낼지가 여기서 갈립니다.` : ''}</p>
    <table class="w-table"><caption>한국 AI 10위 안 브랜드가 미국 AI의 ${esc(f.name_ko)} 답에 나온 편수</caption><thead><tr><th scope="col">브랜드</th><th scope="col">「Korean」 든 질문</th><th scope="col">없는 질문</th></tr></thead><tbody>${rows.map(([n, x]) => `<tr><th scope="row">${esc(n)}</th><td>${bar(x.asked, c.asked.answers, 'in')}</td><td>${bar(x.plain, c.plain.answers, 'out')}</td></tr>`).join('')}</tbody></table>${none.length ? `
    <p class="finding-src">${esc(none.join(', '))}: 양쪽 모두 0편</p>` : ''}</details>
    <details class="more"><summary>센 방법과 한계</summary><p class="finding-src">센 방법: GenRank.com이 기록한 미국 AI 답변 원문 ${w.all.answers.toLocaleString('en-US')}편(24개 품목, 질문 ${w.all.questions}개)에서 브랜드 이름을 찾았습니다. 「Korean」이 든 질문은 ${w.asked.questions}개뿐이고 나머지 질문은 묻는 내용도 달라, 그 단어 때문이라고 증명한 것은 아닙니다.</p></details>
    <p class="finding-src">출처: <a href="${esc(genrankQuestion('en', c.question.slug))}" target="_blank" rel="noopener">GenRank 질문 「${esc(c.question.text)}」</a> · <a href="${esc(genrankCategory('en', f.key))}" target="_blank" rel="noopener">${esc(f.name_ko)} 북미 순위</a> · 북미 ${esc(formatMonthEdition(c.week))}</p>
  </section>`;
}
