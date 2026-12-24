import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('근거 자료실 HTML에 판정과 카테고리 카드가 미리 들어 있다', () => {
  const html = readFileSync('room.html', 'utf8');
  const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
  assert.ok(!html.includes('불러오는 중'));
  assert.equal((html.match(/class="card card-/g) || []).length, index.categories.length);
  assert.ok(html.includes('출처: GenRank.com'));
});

test('카테고리마다 미리 그린 쪽이 있고 자바스크립트 없이 읽힌다', () => {
  const keys = readdirSync('data/categories').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  for (const k of keys) {
    const page = readFileSync(`c/${k}.html`, 'utf8');
    assert.ok(page.includes('<h1'), k);
    assert.ok(!page.includes('js/app.js'), k);
    assert.ok(page.includes('../style.css'), k);
  }
});

test('빈 땅 체크리스트: 브랜드마다 정적 쪽이 있고 저장 데이터의 인용 사이트가 박혀 있다', async () => {
  const { prepList, prepFile } = await import('../js/prep.js');
  const index = JSON.parse(readFileSync('data/index.json', 'utf8'));
  const list = prepList(index);
  assert.ok(list.length > 0);
  const home = readFileSync('room.html', 'utf8');
  assert.ok(home.includes('href="prep/index.html"'));
  for (const p of list) {
    const page = readFileSync(`prep/${prepFile(p.key, p.brand)}`, 'utf8');
    const c = JSON.parse(readFileSync(`data/categories/${p.key}.json`, 'utf8'));
    for (const d of c.na.citations.domains.slice(0, 3)) assert.ok(page.includes(d.domain), `${p.key} ${d.domain}`);
    assert.ok(page.includes('og:image'), p.brand);
    assert.ok(page.includes(`genrank.com/en-us/c/${p.key}`), p.brand);
  }
});

test('미국 AI 여권: 브랜드마다 정적 여권·도장 수·그림 파일이 있고 도장은 저장된 측정값과 같다', async () => {
  const { existsSync } = await import('node:fs');
  const pass = JSON.parse(readFileSync('data/passport.json', 'utf8'));
  const sum = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
  for (const p of sum) {
    const e = pass.categories[p.key].brands[p.brand];
    const want = e && e.cells ? e.cells.filter((c) => c.mentions > 0).length : 0;
    assert.equal(p.stamps, want, `${p.key} ${p.brand}`);
    assert.equal(p.listed, !!e, p.brand);
    const page = readFileSync(`prep/${p.png.slice('passport/'.length).replace(/\.png$/, '.html')}`, 'utf8');
    assert.ok(page.includes('<article class="passport"'), p.brand);
    assert.ok(page.includes(`입국 도장 <em>${p.stamps}/6</em>`), p.brand);
    assert.ok(page.includes(`content="https://lottolove5131-lang.github.io/k-export-ai-radar/${p.png}"`), p.brand);
    assert.ok(page.includes('id="sheet"'), p.brand);
    assert.ok(existsSync(p.png), p.png);
  }
  const home = readFileSync('room.html', 'utf8');
  assert.ok(home.includes('<article class="passport"'));
  assert.ok(home.includes(`여권 ${sum.length}장 중 ${sum.filter((p) => !p.listed).length}장`));
});

test('오늘 할 일: 여권마다 인용 매체 한 곳과 실제 값이 채워진 영문 메일 초안이 정적으로 있다', async () => {
  const sum = JSON.parse(readFileSync('data/passport_summary.json', 'utf8'));
  for (const p of sum) {
    const page = readFileSync(`prep/${p.png.slice('passport/'.length).replace(/\.png$/, '.html')}`, 'utf8');
    assert.ok(page.includes('오늘 할 일 한 가지'), p.brand);
    const mail = page.match(/<pre id="today-[^"]+-mail">([\s\S]*?)<\/pre>/);
    assert.ok(mail, p.brand);
    assert.ok(mail[1].includes(`ranked #${p.kr_rank} in`), p.brand);
    assert.ok(!/@[a-z]/i.test(mail[1].replace(/https?:\/\/\S+/g, '')), `${p.brand}: 지어낸 이메일 주소 없음`);
  }
  const home = readFileSync('room.html', 'utf8');
  assert.ok(home.indexOf('id="finder-q"') < home.indexOf('<article class="passport"'));
});

test('대미 수출액(UN Comtrade)은 받은 값 그대로, 대응 없는 품목은 엮지 않음', async () => {
  const { readFileSync } = await import('node:fs');
  const map = JSON.parse(readFileSync('data/hs_map.json', 'utf8')).categories;
  const trade = JSON.parse(readFileSync('data/trade_us.json', 'utf8'));
  assert.equal(Object.keys(map).length, 36);
  for (const r of trade.raw) assert.equal(trade.value_usd[r.cmdCode], r.primaryValue);
  assert.equal(trade.year, 2024);
  assert.match(trade.url, /reporterCode=410&partnerCode=842/);
  const home = readFileSync('room.html', 'utf8');
  const top = home.indexOf('id="finder-q"');
  const tr = home.indexOf('class="pp-trade"');
  assert.ok(top > 0 && tr > top, '수출 표는 고르기 아래');
  assert.match(home, /브랜드 수출액이 아닙니다/);
  const mask = readFileSync('c/products-beauty-masks.html', 'utf8');
  assert.match(mask, /HS 3304\.99\) 2024년 한국 대미 수출 13\.1억 달러/);
  const snack = readFileSync('c/products-food-snacks.html', 'utf8');
  assert.match(snack, /엮지 않았습니다/);
  assert.doesNotMatch(snack, /대미 수출 [\d.]+억 달러/);
});

test('품목 쪽마다 공유 그림이 따로 있고 적힌 크기가 파일과 같다', async () => {
  const { existsSync } = await import('node:fs');
  for (const f of readdirSync('data/categories').filter((x) => x.endsWith('.json'))) {
    const k = f.slice(0, -5);
    const page = readFileSync(`c/${k}.html`, 'utf8');
    assert.ok(existsSync(`og/${k}.png`), k);
    assert.ok(page.includes(`property="og:image" content="https://lottolove5131-lang.github.io/k-export-ai-radar/og/${k}.png"`), k);
    const b = readFileSync(`og/${k}.png`);
    assert.ok(page.includes(`og:image:width" content="${b.readUInt32BE(16)}"`), k);
  }
});
