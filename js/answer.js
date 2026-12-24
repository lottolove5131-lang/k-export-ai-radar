import { genrankQuestion } from './labels.js';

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

const GENERIC = new Set(['baby', 'the', 'natural', 'organic', 'premium', 'original', 'ultra', 'daily', 'gentle', 'soft', 'pure', 'best', 'smart', 'super', 'mini', 'pro', 'classic', 'advanced', 'active', 'fresh', 'clean', 'cool', 'dual', 'extra', 'new', 'all', 'one', 'sun', 'skin', 'hair', 'face', 'water', 'air', 'home', 'kids', 'kid', 'travel', 'moisture', 'sensitive', 'light', 'mild', 'real', 'good', 'great', 'first', 'complete', 'total', 'power', 'magic', 'tea', 'ice', 'hot', 'green', 'black', 'white', 'red', 'blue', 'rice', 'dry', 'wet']);

export function otherBrandNames(productNames, ownNames = []) {
  const own = ownNames.map((n) => String(n).toLowerCase());
  const out = new Set();
  for (const raw of productNames) {
    const words = String(raw).replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
    const one = words[0];
    if (!one) continue;
    const cand = /^[A-Z][A-Za-z'&.-]{3,}$/.test(one) && !GENERIC.has(one.toLowerCase()) ? [one] : [];
    if (words[1] && /^[A-Z][A-Za-z'&.-]{2,}$/.test(one) && /^[A-Z][A-Za-z'&.-]{2,}$/.test(words[1]) && !GENERIC.has(words[1].toLowerCase()) && one.length + words[1].length >= 7) cand.push(`${one} ${words[1]}`);
    for (const c of cand) if (!own.some((o) => o === c.toLowerCase() || c.toLowerCase().includes(o) || o.includes(c.toLowerCase()))) out.add(c);
  }
  return [...out];
}

const hasExact = (text, word) => new RegExp(`(^|[^A-Za-z0-9])${escRe(String(word))}($|[^A-Za-z0-9])`).test(text);

function rivalCandidates(responseText, names, others) {
  const out = [];
  for (const raw of String(responseText).split(/\n+/)) {
    if (/^\s*#{1,6}\s/.test(raw) || /^\s*\|/.test(raw)) continue;
    const line = plainText(raw);
    if (line.length < 30) continue;
    const list = sentencesOf(line);
    const at = list.findIndex((x) => others.some((n) => hasExact(x, n)));
    if (at < 0) continue;
    const q = fitSentences(list, at) || list[at];
    if (usable(q) && q.length <= MAX_QUOTE && !names.some((n) => hasWord(q, n)) && others.some((n) => hasExact(q, n))) out.push({ q, list: BULLET.test(raw) });
  }
  return out;
}

export function rivalQuote(responseText, names, others) {
  const c = rivalCandidates(responseText, names, others);
  const best = c.find((x) => goodLen(x.q));
  return best ? best.q : null;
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

export function pickAnswer(questions, names, key, others = [], allow = null) {
  const ranked = [...questions].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const make = (q, r, mode, quote) => ({
    mode, ai_id: r.model_id, ai: aiLabel(r.model_id), q: q.text, slug: q.slug, week: q.week_start,
    at: String(r.measured_at).slice(0, 10), quote, link: genrankQuestion('en', q.slug),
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
  let rival = null;
  if (others.length) {
    for (const [ai, pref] of AI_PREF.entries()) {
      for (const [qi, q] of ranked.entries()) {
        if (allow && !allow.includes(q.slug)) continue;
        const r = q.responses.find((x) => x.model_id === pref && x.status === 'ok' && !names.some((n) => hasWord(x.response_text, n)));
        if (!r) continue;
        const quote = rivalQuote(r.response_text, names, others);
        if (!quote) continue;
        const score = -ai * 4 - qi;
        if (!rival || score > rival.score) rival = { score, v: make(q, r, 'unnamed', quote) };
      }
    }
  }
  return rival ? rival.v : null;
}

export const buyerSpeech = (a) => (a.mode === 'named'
  ? `I asked ${a.ai}: ${a.q} It said: ${a.quote} Is that right?`
  : `I asked ${a.ai}: ${a.q} It said: ${a.quote} Your name is not in it.`);

export function confirmLines(a, c) {
  if (!a || !c) return [];
  const src = `${a.ai}, question "${a.q}", measured ${a.at}, GenRank.com`;
  const fix = String(c.fix || '').replace(/\s+/g, ' ').trim().slice(0, 240);
  if (c.status === 'fix' && fix) return ['Confirmed by the company:', `- Correction from our side to the AI answer quoted on the call (${src}): ${fix}`];
  return [];
}
