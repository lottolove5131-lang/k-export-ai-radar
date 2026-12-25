export const SLOW_MS = 2500;
export const STOP_MS = 15000;

export async function withSlowNotice(job, show, again) {
  const slow = setTimeout(() => show(SAY.slow), SLOW_MS);
  try {
    const result = await job;
    show('');
    return result;
  } catch (error) {
    show(failText(error, again), true);
    return null;
  } finally {
    clearTimeout(slow);
  }
}

export const SAY = {
  slow: '자료를 받는 중입니다. 연결이 느리면 15초까지 걸립니다.',
  stopped: '15초 동안 응답이 없어 멈췄습니다. 인터넷 연결을 보고',
  failed: '자료를 받지 못했습니다. 인터넷 연결을 보고',
  empty: '이 브랜드는 저장된 GenRank.com 측정값이 없습니다. 다른 브랜드를 골라 주세요.',
  noAnswer: 'AI 답변 원문을 받지 못해, 원문을 읽어 주는 질문은 빼고 전화합니다.',
  stale: '새 측정을 아직 받지 못했습니다. 지난 측정을 그대로 보여 줍니다.',
};
export const AGAIN = { call: '「받기」를 다시 눌러 주세요.', brand: '브랜드를 다시 골라 주세요.' };

export const failText = (error, again = AGAIN.call) => `${error?.name === 'TimeoutError' ? SAY.stopped : SAY.failed} ${again}`;

export const isStale = (next, now = new Date()) => now - new Date(`${next}T00:00:00+09:00`) > 2 * 864e5;

export const stateHtml = () => `<section class="h-state" aria-labelledby="st-h"><h2 id="st-h">늦거나 안 되면 이렇게 알립니다</h2>
    <dl>
      <dt>응답이 ${SLOW_MS / 1000}초를 넘으면</dt><dd>「${SAY.slow}」</dd>
      <dt>${STOP_MS / 1000}초가 지나면</dt><dd>「${SAY.stopped} ${AGAIN.call}」</dd>
      <dt>오류가 나면</dt><dd>「${SAY.failed} ${AGAIN.call}」</dd>
    </dl>
    <details class="more"><summary>측정값이 없거나 갱신이 늦을 때</summary><dl>
      <dt>측정값이 없는 브랜드면</dt><dd>「${SAY.empty}」</dd>
      <dt>답변 원문만 못 받으면</dt><dd>「${SAY.noAnswer}」</dd>
      <dt>새 측정이 늦으면</dt><dd>「${SAY.stale}」</dd>
    </dl></details></section>`;
