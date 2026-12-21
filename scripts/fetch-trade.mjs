import { readFileSync, writeFileSync } from 'node:fs';

const YEAR = process.env.TRADE_YEAR || '2024';
const map = JSON.parse(readFileSync('data/hs_map.json', 'utf8')).categories;
const codes = [...new Set(Object.values(map).flatMap((m) => m.hs))].sort();
const url = `https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=410&partnerCode=842&cmdCode=${codes.join(',')}&flowCode=X&period=${YEAR}`;
console.log(`tick UN Comtrade 요청: HS ${codes.length}개`);
const res = await fetch(url);
if (!res.ok) throw new Error(`UN Comtrade ${res.status}`);
const body = await res.json();
const rows = (body.data || []).filter((r) => r.partner2Code === 0 && r.customsCode === 'C00' && String(r.motCode) === '0');
const value = {};
for (const r of rows) value[r.cmdCode] = r.primaryValue;
const missing = codes.filter((c) => !(c in value));
if (missing.length) throw new Error(`응답에 없는 HS: ${missing.join(',')}`);
writeFileSync('data/trade_us.json', JSON.stringify({
  source: 'UN Comtrade public preview API',
  url,
  reporter: 'Republic of Korea (410)',
  partner: 'USA (842)',
  flow: 'Export',
  year: Number(YEAR),
  classification: rows[0]?.classificationCode || null,
  fetched_at: new Date().toISOString(),
  value_usd: value,
  raw: rows.map((r) => ({ cmdCode: r.cmdCode, refYear: r.refYear, flowCode: r.flowCode, reporterCode: r.reporterCode, partnerCode: r.partnerCode, primaryValue: r.primaryValue, fobvalue: r.fobvalue, netWgt: r.netWgt })),
}, null, 1) + '\n');
console.log(`저장 data/trade_us.json · HS ${rows.length}줄`);
