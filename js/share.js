import { callTurn } from './call.js';
import { CAP_MS } from './silence.js';

const READ = { r1: 'Is that right?', r0: 'Your name is not in it.' };

export function hearLink(base, { key, brand, ms, again = null, turn }) {
  const p = new URLSearchParams({ b: `${key}|${brand}`, ms: String(Math.round(ms)), q: turn });
  if (again != null) p.set('again', String(Math.round(again)));
  return `${base.split('#')[0]}#hear?${p}`;
}

const msOf = (v) => (/^\d{1,5}$/.test(v || '') && Number(v) <= CAP_MS ? Number(v) : null);

export function readHear(hash) {
  if (!hash.startsWith('#hear?')) return null;
  const p = new URLSearchParams(hash.slice(6));
  const [key, brand] = (p.get('b') || '').split('|');
  const ms = msOf(p.get('ms'));
  return key && brand && ms != null ? { key, brand, ms, again: msOf(p.get('again')), turn: p.get('q') || '' } : null;
}

export function askedText(f, turn) {
  if (READ[turn]) return READ[turn];
  const picks = turn ? turn.split('.') : [];
  for (let i = 0; i < picks.length; i += 1) {
    if (!callTurn(f, picks.slice(0, i)).options?.some((o) => o.id === picks[i])) return null;
  }
  return callTurn(f, picks).buyer?.en ?? null;
}
