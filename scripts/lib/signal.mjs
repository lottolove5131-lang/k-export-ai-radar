export const SIGNALS = {
  open: { label: '열린 문', note: '북미 AI 추천 10위 안에 한국 브랜드가 있습니다.' },
  niche: { label: '틈새', note: '한국 브랜드가 보이지만 11위 아래입니다.' },
  blank: { label: '빈 땅', note: '북미 AI 추천 상위권에 한국 브랜드가 없습니다.' },
};

export function signalOf(koreanRanks, topN = 10) {
  const ranks = koreanRanks.filter((r) => Number.isFinite(r));
  if (ranks.length === 0) return 'blank';
  return Math.min(...ranks) <= topN ? 'open' : 'niche';
}

export function surfaceShare(rows, surfaces) {
  return surfaces.map((s, i) => {
    let mentions = 0;
    let trials = 0;
    for (const row of rows) {
      const cell = row.cells[i];
      if (!cell) continue;
      mentions += cell.mentions;
      trials = Math.max(trials, cell.trials);
    }
    return { model_id: s.model_id, name: s.name, weight: s.weight, mentions, trials };
  });
}

export function typeShares(types) {
  const totals = types.map((t) => ({
    type: t.type,
    responses: t.by_model.reduce((a, b) => a + b.responses, 0),
    answers: t.by_model.reduce((a, b) => a + b.answers, 0),
  }));
  return totals.filter((t) => t.responses > 0).sort((a, b) => b.responses - a.responses);
}
