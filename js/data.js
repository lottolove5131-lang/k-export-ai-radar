import { STOP_MS } from './states.js';

const cache = new Map();

export class LoadError extends Error {}

export async function loadJson(path) {
  if (cache.has(path)) return cache.get(path);
  let res;
  try {
    res = await fetch(path, { cache: 'no-cache', signal: AbortSignal.timeout ? AbortSignal.timeout(STOP_MS) : undefined });
  } catch (error) {
    throw new LoadError(error?.name === 'TimeoutError' ? `${STOP_MS / 1000}초 동안 응답이 없어 멈췄습니다. 인터넷 연결을 보고 「다시 불러오기」를 눌러 주세요.` : '인터넷 연결을 확인해 주세요. 데이터를 받지 못했습니다.');
  }
  if (res.status === 404) throw new LoadError('이 카테고리의 측정 데이터가 아직 없습니다.');
  if (!res.ok) throw new LoadError(`데이터를 받지 못했습니다(서버 응답 ${res.status}). 잠시 뒤 다시 시도해 주세요.`);
  let data;
  try {
    data = await res.json();
  } catch {
    throw new LoadError('데이터 파일이 손상되었습니다. 잠시 뒤 다시 시도해 주세요.');
  }
  cache.set(path, data);
  return data;
}

export const loadIndex = () => loadJson('data/index.json');

export const loadCategory = (key) => {
  if (!/^[a-z0-9-]+$/.test(key)) return Promise.reject(new LoadError('없는 카테고리 주소입니다.'));
  return loadJson(`data/categories/${key}.json`);
};

const SEEN_KEY = 'radar.seen';
const WATCH_KEY = 'radar.watch';

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

export function newSince(index) {
  const seen = readStore(SEEN_KEY, null);
  writeStore(SEEN_KEY, { na: index.na_week, kr: index.kr_week });
  if (!seen) return [];
  const changes = [];
  if (seen.na && index.na_week && index.na_week > seen.na) changes.push('북미');
  if (seen.kr && index.kr_week && index.kr_week > seen.kr) changes.push('한국');
  return changes;
}

export const watchList = () => readStore(WATCH_KEY, []);

export function toggleWatch(key) {
  const list = watchList();
  const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
  writeStore(WATCH_KEY, next);
  return next.includes(key);
}
