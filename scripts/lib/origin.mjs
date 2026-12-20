const PATTERNS = [
  /\b(?:from|based in|headquartered in|founded in|made in|originating in|originated in|developed in|produced in)\s+(?:the\s+)?(?:South\s+)?Korea\b/i,
  /\bSouth\s+Korean\b/i,
  /\bKorean\b(?![- ](?:style|inspired|BBQ|barbecue|fried|cuisine|dish|dishes|recipe|recipes|flavor|flavors|flavour|food\s+truck|restaurant|American|War|language|drama))/i,
  /\bK-beauty\b/i,
  /\bSeoul-based\b/i,
];

const FOREIGN_MAKER = /\b(?:American|U\.S\.|US-based|Canadian|Japanese|Chinese|British|French)\s+(?:[a-z-]+\s+){0,3}(?:company|brand|maker|manufacturer|firm)\b|\bbased in (?:Oregon|California|New York|Texas|the U\.?S\.?|the United States)\b/i;

export function detectKorean(text, overrides = {}, slug = '') {
  if (slug && Object.prototype.hasOwnProperty.call(overrides, slug)) {
    const v = overrides[slug];
    return { korean: Boolean(v), evidence: v ? (typeof v === 'string' ? `수동 확인: ${v}` : '수동 확인') : null };
  }
  if (!text) return { korean: false, evidence: null };
  if (FOREIGN_MAKER.test(text) && !/\bSouth\s+Korea/i.test(text)) return { korean: false, evidence: null };
  for (const re of PATTERNS) {
    const m = text.match(re);
    if (m) return { korean: true, evidence: snippet(text, m.index, m[0].length) };
  }
  return { korean: false, evidence: null };
}

export function koreanBrands(cache) {
  return Object.values(cache)
    .filter((e) => e.korean && !e.inherited && e.name && e.name.split(/\s+/).length <= 2)
    .map((e) => ({ name: e.name.replace(/\s*\(.*\)$/, ''), evidence: e.evidence }))
    .filter((b) => b.name.length >= 2)
    .sort((a, b) => b.name.length - a.name.length);
}

export function inheritBrand(name, brands) {
  const lower = name.toLowerCase();
  for (const b of brands) {
    const prefix = b.name.toLowerCase();
    if (lower !== prefix && lower.startsWith(prefix + ' ')) {
      return { korean: true, inherited: true, evidence: `${b.name} 브랜드 제품 — ${b.evidence}` };
    }
  }
  return null;
}

function snippet(text, at, len) {
  const start = Math.max(0, at - 30);
  const end = Math.min(text.length, at + len + 30);
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}
