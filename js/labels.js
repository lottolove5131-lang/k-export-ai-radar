export const SIGNAL = {
  open: {
    label: '열린 문',
    short: '북미 AI 10위 안에 한국 브랜드',
    advice: '북미 AI가 이미 이 카테고리 답으로 한국 브랜드를 꺼냅니다. 「한국 제품」이라는 이유만으로 밀리지는 않는다는 뜻이고, 경쟁 상대는 아래 한국 브랜드들입니다.',
  },
  niche: {
    label: '틈새',
    short: '한국 브랜드가 11~15위',
    advice: '한국 브랜드가 답에 오르긴 하지만 뒤쪽입니다. 북미 AI가 근거로 쓰는 출처(아래)에 리뷰·기사가 늘면 앞으로 올라올 여지가 있습니다.',
  },
  blank: {
    label: '빈 땅',
    short: '15위 안에 한국 브랜드 없음',
    advice: '북미 AI 추천 상위 15개에 한국 브랜드가 하나도 없습니다. 먼저 들어가면 첫 자리를 잡을 수 있지만, AI가 참고하는 출처에 실리는 일부터 해야 답에 오릅니다.',
  },
};

export const SIGNAL_ORDER = ['open', 'niche', 'blank'];

const SURFACE = {
  'serpapi/google-ai-overview': '구글 AI 개요',
  'serpapi/google-ai-mode': '구글 AI 모드',
  'serpapi/bing-copilot': 'MS Copilot',
  'openai/gpt-6-luna': 'ChatGPT',
  'serpapi/naver-ai-overview': '네이버 AI 브리핑',
};

export function surfaceName(s) {
  if (SURFACE[s.model_id]) return SURFACE[s.model_id];
  if (/claude/i.test(s.model_id)) return 'Claude';
  if (/gemini/i.test(s.model_id)) return 'Gemini';
  if (/gpt|openai/i.test(s.model_id)) return 'ChatGPT';
  return s.name || s.model_id;
}

export const SOURCE_TYPE = {
  portal: '포털',
  social: '영상·SNS',
  community: '커뮤니티',
  directory: '디렉터리',
  shopping: '쇼핑몰',
  media: '언론',
  reference: '백과·참고',
  public: '공공기관',
  other: '리뷰·전문 사이트 등',
};

export const genrankCategory = (lang, key) =>
  `https://www.genrank.com/${lang === 'en' ? 'en-us' : 'ko-kr'}/c/${encodeURIComponent(key)}`;

export const genrankQuestion = (lang, slug) => `https://www.genrank.com/${lang === 'ko' ? 'ko-kr' : 'en-us'}/q/${encodeURIComponent(slug)}`;

const linkText = (url) => (url.includes('/q/') ? 'GenRank 질문 원문' : url.includes('/e/') ? 'GenRank 브랜드 쪽' : url.includes('/ko-kr/') ? 'GenRank 한국 순위' : 'GenRank 북미 순위');

export const srcLink = (url, what, text = linkText(url)) =>
  `<a class="gr" href="${url}" target="_blank" rel="noopener" aria-label="${text}: ${String(what).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">${text}</a>`;

export const genrankEntity = (lang, slug) =>
  `https://www.genrank.com/${lang === 'en' ? 'en-us' : 'ko-kr'}/e/${encodeURIComponent(slug)}`;

export function formatWeek(week) {
  if (!week) return '측정 없음';
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 주`;
}

export function formatMonthEdition(week) {
  if (!week) return '측정 없음';
  const d = new Date(`${week}T00:00:00+09:00`);
  d.setDate(d.getDate() + 3);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 판`;
}
