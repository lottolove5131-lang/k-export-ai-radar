import test from 'node:test';
import assert from 'node:assert/strict';
import { signalOf, surfaceShare, typeShares } from '../scripts/lib/signal.mjs';

test('진출 신호: 10위 안이면 열린 문, 아래면 틈새, 없으면 빈 땅', () => {
  assert.equal(signalOf([3, 11]), 'open');
  assert.equal(signalOf([10]), 'open');
  assert.equal(signalOf([11, 15]), 'niche');
  assert.equal(signalOf([]), 'blank');
  assert.equal(signalOf([null, undefined]), 'blank');
});

test('AI 서비스별로 한국 브랜드 언급을 더한다', () => {
  const surfaces = [{ model_id: 'a', name: 'A', weight: 20 }, { model_id: 'b', name: 'B', weight: 10 }];
  const rows = [
    { cells: [{ mentions: 1, trials: 10 }, { mentions: 0, trials: 10 }] },
    { cells: [{ mentions: 2, trials: 10 }, { mentions: 1, trials: 10 }] },
  ];
  assert.deepEqual(surfaceShare(rows, surfaces).map((s) => [s.model_id, s.mentions, s.trials]), [['a', 3, 10], ['b', 1, 10]]);
  assert.deepEqual(surfaceShare([], surfaces).map((s) => s.mentions), [0, 0]);
});

test('출처 유형은 언급이 있는 것만 많은 순으로', () => {
  const types = [
    { type: 'portal', by_model: [{ responses: 1, answers: 10 }] },
    { type: 'other', by_model: [{ responses: 5, answers: 10 }] },
    { type: 'public', by_model: [{ responses: 0, answers: 10 }] },
  ];
  assert.deepEqual(typeShares(types).map((t) => t.type), ['other', 'portal']);
});
