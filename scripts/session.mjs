import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR || 'playwright');
const url = process.argv[2] || 'http://localhost:8080/';
const facts = JSON.parse(readFileSync('data/call.json', 'utf8'));
const picks = ['products-beauty-skincare|Round Lab', 'products-home-appliances-small|Cuckoo'];
const out = [];
const b = await chromium.launch();
for (const pick of picks) {
  const f = facts.find((x) => `${x.key}|${x.brand}` === pick);
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.selectOption('[data-call-brand]', pick);
  await p.waitForFunction((n) => document.querySelector('[data-call-fact]').textContent.includes(n), f.name_ko);
  const line = await p.locator('[data-call-fact]').innerText();
  await p.click('[data-call-start]');
  const rows = [];
  const turn = async (wait) => {
    await p.waitForSelector('[data-phase=hush]', { timeout: 40000 });
    await p.waitForTimeout(wait);
    await p.click('[data-call-speak]');
    const q = (await p.locator('.cs-q').allInnerTexts()).join(' / ').replace(/\s+/g, ' ');
    const btn = p.locator('[data-call-yes], [data-call-pick]').first();
    const said = (await btn.innerText()).replace(/\s+/g, ' ');
    await btn.click();
    return { q, said };
  };
  for (let i = 0; i < 6 && !(await p.locator('.cs-end .cs-tape').count()); i += 1) {
    rows.push(await turn(i === 2 ? 2500 : 500));
    await p.waitForFunction(() => document.querySelector('.cs-end .cs-tape') || document.querySelector('[data-phase=buyer], [data-phase=hush]'), null, { timeout: 40000 });
  }
  const first = (await p.locator('.cs-end .cs-tape-h').innerText()).replace(/\s+/g, ' ');
  await p.click('[data-call-redo]');
  const redo = await turn(400);
  await p.waitForSelector('.cs-end .cs-tape');
  const again = (await p.locator('.cs-end .cs-tape-h').innerText()).replace(/\s+/g, ' ');
  await p.click('[data-call-copy]');
  const mail = await p.evaluate(() => navigator.clipboard.readText());
  console.log(pick, rows.length, first, '→', again, '메일', mail.length, '오류', errs.length);
  out.push(`## ${f.brand} · ${f.name_ko}

1. 고르기 아래에 뜬 측정값: ${line}
2. 통화

| 바이어가 물은 말 | 누른 답 |
|---|---|
${rows.map((r) => `| ${r.q.replace(/\|/g, '/')} | ${r.said.replace(/\|/g, '/')} |`).join('\n')}

3. 끊고 남은 침묵: **${first}**
4. 다시 받은 질문: ${redo.q}
5. 다시 받은 뒤: **${again}**
6. 「메일 복사」로 복사된 글

\`\`\`
${mail.trim()}
\`\`\`

화면 오류 ${errs.length}건.
`);
  await c.close();
}
await b.close();
writeFileSync('docs/session.md', `# 고르기부터 메일까지, 한 번에 돌린 기록

\`scripts/session.mjs\`가 크롬 390×844에서 브랜드를 고르고, 통화하고, 가장 오래 조용했던 질문을 다시 받고, 메일을 복사하기까지 쉬지 않고 누른 결과입니다. 사람이 말한 것이 아니라 프로그램이 「말 시작」 버튼을 눌렀으므로, 초는 사람의 실력이 아니라 버튼을 누른 때를 잰 값입니다. 마이크는 쓰지 않았습니다.

${out.join('\n')}`);
