import { genrankCategory } from './labels.js';

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const hasWord = (text, word) => new RegExp(`(^|[^a-z0-9])${escRe(String(word).toLowerCase())}($|[^a-z0-9])`, 'i').test(text);

export function plainText(md) {
  return String(md ?? '')
    .replace(/\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!|&$<>~])/g, '$1')
    .replace(/[*_`]{1,3}/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,;:!?])/g, '$1')
    .trim();
}

export function sentencesOf(line) {
  return String(line)
    .split(/(?<=[.!?])\s+(?=[A-Z"“(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const MAX_QUOTE = 260;

function fitSentences(list, from, max = MAX_QUOTE) {
  const out = [];
  let len = 0;
  for (let i = from; i < list.length && out.length < 2; i++) {
    const add = list[i].length + (out.length ? 1 : 0);
    if (len + add > max) break;
    out.push(list[i]);
    len += add;
  }
  return out.join(' ');
}

const JUNK = /viewer dialog|^\s*\||^\[\d+\]/i;
const usable = (q) => q && !JUNK.test(q) && !/\|\s*$/.test(q);
const BULLET = /^\s*(?:[-*•]|\d+[.)])\s/;

function candidates(responseText, names, wantName) {
  const out = [];
  for (const raw of String(responseText).split(/\n+/)) {
    if (/^\s*#{1,6}\s/.test(raw) || /^\s*\|/.test(raw)) continue;
    const line = plainText(raw);
    if (line.length < 30) continue;
    const list = sentencesOf(line);
    if (wantName) {
      const at = list.findIndex((x) => names.some((n) => hasWord(x, n)));
      if (at < 0) continue;
      const q = fitSentences(list, at) || list[at];
      if (usable(q) && names.some((n) => hasWord(q, n)) && q.length <= MAX_QUOTE + 80) out.push({ q, list: BULLET.test(raw) });
    } else {
      const q = fitSentences(list, 0);
      if (usable(q) && !names.some((n) => hasWord(q, n))) out.push({ q, list: BULLET.test(raw) });
    }
  }
  return out;
}

const goodLen = (q) => q.length >= 60 && q.length <= MAX_QUOTE && /[.!?]$/.test(q);

export function namedQuote(responseText, names) {
  const c = candidates(responseText, names, true);
  return (c.find((x) => goodLen(x.q)) || c[0] || {}).q ?? null;
}

export function leadQuote(responseText, names = []) {
  const c = candidates(responseText, names, false);
  return (c.find((x) => x.list && goodLen(x.q)) || c.find((x) => goodLen(x.q)) || c[0] || {}).q ?? null;
}

export const isVerbatim = (quote, responseText) => {
  const flat = (s) => String(s).replace(/\s+/g, ' ');
  return flat(plainText(responseText)).includes(flat(quote)) || String(responseText).split(/\n+/).some((l) => flat(plainText(l)).includes(flat(quote)));
};

const AI_NAME = {
  'serpapi/google-ai-overview': 'Google AI Overviews',
  'serpapi/google-ai-mode': 'Google AI Mode',
  'serpapi/bing-copilot': 'Microsoft Copilot',
  'openai/gpt-6-luna': 'ChatGPT',
};
export const aiLabel = (id) => AI_NAME[id] || (/claude/i.test(id) ? 'Claude' : /gemini/i.test(id) ? 'Gemini' : id);
export const AI_PREF = ['openai/gpt-6-luna', 'anthropic/claude-haiku-5.5', 'google/gemini-3.5-flash-lite', 'serpapi/google-ai-overview', 'serpapi/google-ai-mode', 'serpapi/bing-copilot'];

export function pickAnswer(questions, names, key) {
  const ranked = [...questions].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const make = (q, r, mode, quote) => ({
    mode, ai_id: r.model_id, ai: aiLabel(r.model_id), q: q.text, slug: q.slug, week: q.week_start,
    at: String(r.measured_at).slice(0, 10), quote, link: genrankCategory('en', key),
  });
  let best = null;
  for (const [ai, pref] of AI_PREF.entries()) {
    for (const [qi, q] of ranked.entries()) {
      const r = q.responses.find((x) => x.model_id === pref && x.status === 'ok' && names.some((n) => hasWord(x.response_text, n)));
      if (!r) continue;
      const quote = namedQuote(r.response_text, names);
      if (!quote) continue;
      const score = (goodLen(quote) ? 100 : 0) - ai * 4 - qi;
      if (!best || score > best.score) best = { score, v: make(q, r, 'named', quote) };
    }
  }
  if (best) return best.v;
  const q0 = ranked[0];
  if (q0) {
    for (const pref of AI_PREF) {
      const r = q0.responses.find((x) => x.model_id === pref && x.status === 'ok' && !names.some((n) => hasWord(x.response_text, n)));
      if (!r) continue;
      const quote = leadQuote(r.response_text, names);
      if (quote) return make(q0, r, 'unnamed', quote);
    }
  }
  return null;
}

export const buyerSpeech = (a) => (a.mode === 'named'
  ? `I asked ${a.ai}: ${a.q} It said: ${a.quote} Is that right?`
  : `I asked ${a.ai}: ${a.q} It said: ${a.quote} Your name is not in it.`);

export function confirmLines(a, c) {
  if (!a || !c) return [];
  const src = `${a.ai}, question "${a.q}", measured ${a.at}, GenRank.com`;
  const fix = String(c.fix || '').replace(/\s+/g, ' ').trim().slice(0, 240);
  const head = ['Confirmed by the company:'];
  if (c.status === 'fix' && fix) head.push(`- Correction from our side to the AI answer quoted on the call (${src}): ${fix}`);
  else if (a.mode === 'named') head.push(`- We confirm the AI answer quoted on the call is accurate for our brand (${src}): "${a.quote}"`);
  else head.push(`- We confirm our brand is not named in the AI answer quoted on the call (${src}).`);
  return head;
}
