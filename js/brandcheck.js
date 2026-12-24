import { KR_BRANDS } from './kr_brands.js';

export const EXTRA_KEYS = { 'products-beauty-eye-makeup': '아이 메이크업', 'products-home-bath-fixtures': '욕실 설비' };

export const MORE_NAMES = {
  Atopalm: ['아토팜'], 'Jung Saem Mool': ['Jung Saem', 'Jungsaemmool'], Beplain: ['Be plain'], 'Dr.G': ['DrG', 'Dr G'],
  'Mise en Scene': ['Mise en Scène', 'Miseenscene'], 'S.Nature': ['S Nature'], 'Labo-H': ['LaboH'], Ryo: ['Ryoe'],
  'Chung Jung One': ['Chungjungone', 'O’Food', 'OFood'], Hot6: ['Hot Six'], Lalasweet: ['Lala Sweet'], Hetbahn: ['Hetban', 'Haetbahn'],
  Lotte: ['Pepero'], Orion: ['Choco Pie', 'Turtle Chips'], Osulloc: ['O’sulloc', "O'sulloc"], Teazen: ['Tea Zen'], 'SK Magic': ['SK Intellix'],
  CJ: ['CJ CheilJedang'],
};

export const UNSURE_NAMES = { CJ: { names: ['Bibigo'], why: 'CJ제일제당이라는 이름은 없고 그 회사의 브랜드 비비고만 있습니다' } };

export const NOT_SAME = [/^Orion Sleep System/i, /^CJ Olive Young/i];

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rx = (names) => new RegExp(`(?<![A-Za-z0-9])(?:${names.map(escRe).join('|')})(?![A-Za-z0-9])`, 'i');

export function checkBrand(entry, lists) {
  const id = entry.en[0];
  const find = (names) => {
    const re = rx(names);
    const out = [];
    for (const c of lists) for (const r of c.rankings) if (re.test(r.name) && !NOT_SAME.some((x) => x.test(r.name))) out.push({ key: c.key, rank: r.rank, name: r.name });
    return out.sort((a, b) => a.rank - b.rank);
  };
  const hits = find([...entry.en, ...entry.ko.map((x) => x.trim()).filter((x) => x.length > 1), ...(MORE_NAMES[id] || [])]);
  if (hits.length) return { state: 'yes', hits };
  const u = UNSURE_NAMES[id];
  const near = u ? find(u.names) : [];
  return near.length ? { state: 'unsure', hits: near, why: u.why } : { state: 'no', hits: [] };
}

export const checkAll = (lists) => Object.fromEntries(KR_BRANDS.map((b) => [b.en[0], checkBrand(b, lists)]));

export function stateOf(check, brand, listedHere = false) {
  if (listedHere) return 'yes';
  return check?.brands?.[brand]?.state || 'unsure';
}
