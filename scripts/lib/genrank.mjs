const BASE = 'https://www.genrank.com/api/v2';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class GenRankClient {
  constructor({ key, minGapMs = 2200, budget = 900, log = console.log }) {
    if (!key) throw new Error('GENRANK_API_KEY 환경변수가 없습니다.');
    this.key = key;
    this.minGapMs = minGapMs;
    this.budget = budget;
    this.used = 0;
    this.last = 0;
    this.log = log;
  }

  get remaining() {
    return this.budget - this.used;
  }

  async get(path, params = {}) {
    if (this.used >= this.budget) {
      const err = new Error(`호출 예산 ${this.budget}건을 다 썼습니다.`);
      err.code = 'BUDGET';
      throw err;
    }
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) {
      if (Array.isArray(v)) v.forEach((x) => url.searchParams.append(k, x));
      else if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const slot = Math.max(Date.now(), this.last + this.minGapMs);
      this.last = slot;
      if (slot > Date.now()) await sleep(slot - Date.now());
      this.used++;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${this.key}` } });
      if (res.ok) return res.json();
      const body = await res.json().catch(() => ({}));
      if (res.status === 429 && body.code === 'RATE_LIMITED') {
        const secs = Number(res.headers.get('retry-after') || body.retry_after_seconds || 30);
        this.log(`  분당 한도: ${secs}초 기다림`);
        await sleep((secs + 1) * 1000);
        continue;
      }
      if (res.status === 503 && attempt < 3) {
        await sleep(5000);
        continue;
      }
      const err = new Error(`${res.status} ${body.code || ''} ${url.pathname}: ${body.error || ''}`);
      err.status = res.status;
      err.code = body.code;
      throw err;
    }
    throw new Error(`재시도 끝에 실패: ${url.pathname}`);
  }
}
