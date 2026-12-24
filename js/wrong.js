import { genrankCategory, genrankQuestion, srcLink } from './labels.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const quoteOf = (x) => `${x.before}${x.wrong}${x.after}`;

export function wrongSection(w) {
  if (!w || w.items.length < 3) return '';
  const li = (x) => `<li><h3>${esc(x.title)}</h3>
      <blockquote lang="en">${x.lead ? `[${esc(x.lead)}] ` : ''}${esc(x.before)}<mark>${esc(x.wrong)}</mark>${esc(x.after)}</blockquote>
      <p class="h-to">${esc(x.ai)}의 답, 질문 「<a href="${esc(genrankQuestion('en', x.slug))}" target="_blank" rel="noopener">${esc(x.q)}</a>」, 측정 ${esc(x.at)} · ${srcLink(genrankQuestion('en', x.slug), x.q)}</p>
      <p><b>확인한 사실</b> ${esc(x.fact)} <a href="${esc(x.url)}" target="_blank" rel="noopener">농심 USA 공식 쪽</a></p>
      <p class="h-fix"><b>전화에서 할 말</b> <span lang="en">${esc(x.say)}</span></p></li>`;
  return `<section class="h-wrong" aria-labelledby="wr-h"><h2 id="wr-h">미국 AI가 신라면을 틀리게 말한 답이 ${w.read}편 중 ${w.items.length}편입니다</h2>
    <p>GenRank.com이 기록한 라면·간편식 답변(${srcLink(genrankCategory('en', 'products-food-instant'), '북미 라면 및 간편식')})에서 찾았습니다. 바이어가 이런 답을 읽고 전화하면 담당자는 그 자리에서 고쳐 말해야 합니다.</p>
    <ol>${li(w.items[0])}</ol>
    <details class="more"><summary>나머지 ${w.items.length - 1}편: 소 사골 국물을 돼지 사골이라고 적음</summary><ol>${w.items.slice(1).map(li).join('')}</ol></details>
    <details class="more"><summary>찾은 방법과 한계</summary><p class="finding-src">라면·간편식 답 가운데 신라면이나 농심이 나온 ${w.read}편을 읽고 농심 USA 공식 제품 쪽과 대조했습니다(${esc(w.checked)} 확인). 미국 판매품 표기를 기준으로 했고, 한국 판매품은 성분이 다를 수 있습니다. 답은 물을 때마다 달라집니다. 같은 Gemini가 다른 질문에서는 소 사골이라고 맞게 답했습니다. 인용문은 원문에서 굵은 글씨 기호와 링크 찌꺼기만 뺐고, 대괄호 안은 앞에 나온 제품 이름입니다.</p></details></section>`;
}
