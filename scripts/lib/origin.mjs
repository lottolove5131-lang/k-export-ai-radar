const PATTERNS = [
  /\b(?:from|based in|headquartered in|founded in|made in|originating in|originated in|developed in|produced in)\s+(?:the\s+)?(?:South\s+)?Korea\b/i,
  /\bSouth\s+Korean\b/i,
  /\bKorean\s+(?:brand|company|companies|manufacturer|maker|conglomerate|multinational|chaebol|firm|label|startup|retailer|producer|cosmetics|beauty|skincare|skin-care|food|foods|electronics|appliance|instant|noodle|ramen|snack|beverage|liquor|spirit|soju|makgeolli|kimchi|tech|technology|electronics|group)\b/i,
  /\bK-beauty\b/i,
  /\bSeoul-based\b/i,
];

const NEGATIVE = [/\bKorean[- ](?:style|inspired)\b/i, /\bKorean BBQ\b/i];

export function detectKorean(text, overrides = {}, slug = '') {
  if (slug && Object.prototype.hasOwnProperty.call(overrides, slug)) {
    return { korean: Boolean(overrides[slug]), evidence: '수동 확인' };
  }
  if (!text) return { korean: false, evidence: null };
  for (const re of PATTERNS) {
    const m = text.match(re);
    if (!m) continue;
    const window = text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40);
    if (NEGATIVE.some((n) => n.test(window)) && !/South\s+Korean?\b/i.test(m[0])) continue;
    return { korean: true, evidence: snippet(text, m.index, m[0].length) };
  }
  return { korean: false, evidence: null };
}

function snippet(text, at, len) {
  const start = Math.max(0, at - 30);
  const end = Math.min(text.length, at + len + 30);
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}
