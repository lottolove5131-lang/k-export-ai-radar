import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex } from './lib/index-builder.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(path.join(ROOT, 'config', 'categories.json'), 'utf8'));
const prev = JSON.parse(await readFile(path.join(ROOT, 'data', 'index.json'), 'utf8').catch(() => '{}'));
const changed = await buildIndex(ROOT, config, { naWeek: prev.na_week, krWeek: prev.kr_week, calls: prev.calls_last_run ?? 0, complete: prev.complete ?? false });
console.log(changed ? 'data/index.json 을 다시 만들었습니다.' : '바뀐 내용이 없어 그대로 둡니다.');
