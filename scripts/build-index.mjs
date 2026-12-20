import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex } from './lib/index-builder.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(path.join(ROOT, 'config', 'categories.json'), 'utf8'));
const prev = JSON.parse(await readFile(path.join(ROOT, 'data', 'index.json'), 'utf8').catch(() => '{}'));
await buildIndex(ROOT, config, { naWeek: prev.na_week, krWeek: prev.kr_week, calls: 0, complete: prev.complete ?? false });
console.log('data/index.json 을 다시 만들었습니다.');
