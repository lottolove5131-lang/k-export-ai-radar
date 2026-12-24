export const LINE_MS = 700;
export const CAP_MS = 20000;

export const REFS = [
  { id: 'bogels', who: 'Bögels, Kendrick & Levinson', year: 2015, title: 'Never Say No… How the Brain Interprets the Pregnant Pause in Conversation', where: 'PLOS ONE 10(12)', url: 'https://doi.org/10.1371/journal.pone.0145474',
    ko: '영어 대화를 센 연구(Kendrick & Torreira 2015)를 인용해, 요청·제안에 0.7초 이상 늦게 나온 답은 약 3분의 2가 거절 쪽이었다고 적었습니다.', use: '침묵 띠의 0.7초 선' },
  { id: 'kohtz', who: 'Kohtz & Niebuhr', year: 2017, title: 'How long is too long? How pause features after requests affect the perceived willingness of affirmative answers', where: 'INTERSPEECH 2017', url: 'https://www.isca-archive.org/interspeech_2017/kohtz17_interspeech.html',
    ko: '독일어 청취자 28명은 같은 「네」라도 0.6초에서 0.8초로 늦어지는 순간 뚜렷하게 덜 내켜 하는 답으로 들었습니다. 저자들은 0.6~0.8초 안에 답을 시작하라고 권합니다.', use: '0.7초를 넘기면 첫마디를 띄움' },
  { id: 'vanos', who: 'van Os, de Jong & Bosker', year: 2020, title: 'Fluency in Dialogue: Turn-Taking Behavior Shapes Perceived Fluency in Native and Nonnative Speech', where: 'Language Learning 70(4)', url: 'https://doi.org/10.1111/lang.12416',
    ko: '외국인이 말할 때는 성급하게 끼어든 답은 점수가 깎이지 않았고, 늦게 나온 답만 유창성 점수가 낮아졌습니다(차이는 작습니다).', use: '발음이 아니라 침묵을 재는 이유' },
  { id: 'stivers', who: 'Stivers 외', year: 2009, title: 'Universals and cultural variation in turn-taking in conversation', where: 'PNAS 106(26)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2705608/',
    ko: '한국어·영어를 포함한 10개 언어에서 질문 뒤 답이 나오기까지 평균 0.21초였습니다.', use: '몇 초가 보통인지 견줄 값' },
  { id: 'kotra', who: 'KOTRA', year: 2023, title: '수출, 더 이상 어렵지 않아요(개정판, 자료 23-092)', where: '46쪽·59쪽', url: 'https://dl.kotra.or.kr/pyxis-api/2/digital-files/fa976ba5-c4b8-43de-83e8-a5279acd590f',
    ko: '바이어 질문은 비슷하니 답을 미리 준비하면 당황하지 않는다고 하고, 메일은 당일이나 늦어도 다음날까지 회신하라고 적었습니다.', use: '질문을 미리 받는 연습과 끊자마자 나오는 메일' },
];

export const FIRST_WORDS = ['Good question. One second.', 'Right, let me check that.', 'Fair point. Here is what we have.', 'Sure. Let me start with one number.'];

export const sec = (ms) => (Math.min(ms, CAP_MS) / 1000).toFixed(1);

export function onsetAt(frames, floor, { ratio = 3, min = 0.012, hold = 120 } = {}) {
  const limit = Math.max(min, floor * ratio);
  let from = null;
  for (const f of frames) {
    if (f.rms < limit) {
      from = null;
      continue;
    }
    if (from == null) from = f.t;
    if (f.t - from >= hold) return from;
  }
  return null;
}

export function floorOf(values) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length * 0.2)];
}

export const measured = (gaps) => gaps.filter((g) => g && g.via !== 'early');

export function longest(gaps) {
  return measured(gaps).reduce((a, g) => (!a || g.ms > a.ms ? g : a), null);
}

export function gapLine(g) {
  if (!g) return '이번 통화에서는 질문이 끝나기 전에 답을 골라 침묵을 재지 못했습니다. 바이어 말이 끝날 때까지 기다렸다 답해 보세요.';
  if (g.ms <= LINE_MS) return '모든 질문에 0.7초 안에 입을 뗐습니다.';
  return `질문 ${g.n}에서 가장 오래 조용했습니다. 0.7초를 넘기면 같은 말도 덜 내켜 하는 답으로 들리기 쉽습니다.`;
}

const WAVE = [5, 11, 17, 9, 20, 13, 7, 16, 10, 18, 6, 12];
const wave = (x, y, n, cls) => Array.from({ length: n }, (_, i) => {
  const h = WAVE[i % WAVE.length];
  return `<rect class="${cls}" x="${(x + i * 5).toFixed(1)}" y="${y - h / 2}" width="3" height="${h}" rx="1.5"/>`;
}).join('');

export function tapeSvg(gaps, { label = '침묵 띠' } = {}) {
  const X0 = 76;
  const W = 360;
  const ROW = 50;
  const top = 30;
  const top1 = Math.max(3, ...gaps.map((g) => Math.min(Math.max(g.ms, (g.again || 0) * 1.12), CAP_MS) / 1000));
  const px = (W - X0 - 62) / top1;
  const H = top + gaps.length * ROW + 6;
  const lineX = X0 + (LINE_MS / 1000) * px;
  const max = longest(gaps);
  const rows = gaps.map((g, i) => {
    const y = top + i * ROW + 24;
    const early = g.via === 'early';
    const w = early ? 0 : Math.max(2, (Math.min(g.ms, CAP_MS) / 1000) * px);
    const again = g.again != null ? Math.max(2, (Math.min(g.again, CAP_MS) / 1000) * px) : null;
    const endX = X0 + w + 38 > lineX && X0 + w < lineX ? lineX : X0 + w;
    return `<g><text class="t-n" x="0" y="${y + 4}">질문 ${g.n}</text>${wave(X0 - 28, y, 5, 't-buyer')}
      ${early ? `<text class="t-s" x="${X0 + 6}" y="${y + 4}">끝나기 전에 답함</text>` : `<rect class="t-gap${g === max && g.ms > LINE_MS ? ' max' : ''}" x="${X0}" y="${y - 9}" width="${w.toFixed(1)}" height="18"/><text class="t-s${g === max ? ' max' : ''}" x="${(endX + 6).toFixed(1)}" y="${y + 5}">${sec(g.ms)}초</text>`}
      ${again != null ? `<rect class="t-again" x="${X0}" y="${y + 12}" width="${again.toFixed(1)}" height="6"/><text class="t-a" x="${(X0 + again + 6).toFixed(1)}" y="${y + 19}">다시 ${sec(g.again)}초</text>` : ''}</g>`;
  }).join('');
  return `<svg class="tape" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}: ${gaps.map((g) => `질문 ${g.n} ${g.via === 'early' ? '재지 못함' : `${sec(g.ms)}초`}`).join(', ')}">
    <text class="t-h" x="${X0 - 28}" y="12">질문 끝</text><text class="t-h" x="${lineX.toFixed(1)}" y="12">0.7초</text>
    <line class="t-line" x1="${lineX.toFixed(1)}" x2="${lineX.toFixed(1)}" y1="18" y2="${H - 4}"/>${rows}</svg>`;
}

export function shareLine(brand, g) {
  return [`미국 바이어가 「${brand}」를 물었습니다`, g ? `나는 ${sec(g.ms)}초 조용했습니다${g.again != null ? `. 다시 받고 ${sec(g.again)}초` : ''}` : ''];
}

export async function openMic() {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  const asked = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }).catch(() => null);
  let late = false;
  const stream = await Promise.race([asked, new Promise((ok) => setTimeout(() => { late = true; ok(null); }, 12000))]);
  if (!stream) {
    if (late) asked.then((x) => x?.getTracks().forEach((t) => t.stop()));
    return null;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  await ctx.resume().catch(() => null);
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Float32Array(an.fftSize);
  const seen = [];
  return {
    level() {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const rms = Math.sqrt(sum / buf.length);
      seen.push(rms);
      if (seen.length > 200) seen.shift();
      return rms;
    },
    floor: () => floorOf(seen),
    close() {
      stream.getTracks().forEach((t) => t.stop());
      ctx.close().catch(() => null);
    },
  };
}
