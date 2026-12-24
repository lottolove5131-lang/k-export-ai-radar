import { drawScene } from './scene.js';
import { sec } from './silence.js';

let run = 0;

function hiss() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    g.gain.value = 0.004;
    src.connect(g).connect(ctx.destination);
    src.start();
    return () => ctx.close().catch(() => null);
  } catch {
    return () => null;
  }
}

function sayLine(text, pitch) {
  const est = 500 + text.split(/\s+/).length * 330;
  return new Promise((ok) => {
    let begun = false;
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      ok();
    };
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      setTimeout(end, est);
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.pitch = pitch;
    u.onstart = () => { begun = true; };
    u.onend = end;
    u.onerror = () => setTimeout(end, begun ? 0 : est);
    synth.speak(u);
    setTimeout(() => { if (!begun) setTimeout(end, Math.max(0, est - 1500)); }, 1500);
    setTimeout(end, est * 2 + 4000);
  });
}

function count(ms, paint, alive) {
  return new Promise((ok) => {
    const t0 = performance.now();
    const step = () => {
      const t = performance.now() - t0;
      if (!alive()) return ok();
      paint(Math.min(t, ms));
      return t >= ms ? ok() : setTimeout(step, 33);
    };
    step();
  });
}

function reset(box) {
  const ms = Number(box.dataset.ms);
  drawScene(box.querySelector('svg.scene'), ms, { talking: true, note: '초 조용했습니다' });
  box.querySelector('[data-ear-cap] i').textContent = `${sec(ms)}초 침묵`;
  box.querySelector('[data-ear-play]').textContent = '바이어 귀로 듣기';
  box.dataset.step = '';
}

export function stopEar() {
  run += 1;
  window.speechSynthesis?.cancel();
  document.querySelectorAll('[data-ear]').forEach((b) => { if (b.dataset.step) reset(b); });
}

export async function playEar(box) {
  if (box.dataset.step) {
    stopEar();
    return;
  }
  stopEar();
  const id = run;
  const alive = () => id === run && box.isConnected;
  const svg = box.querySelector('svg.scene');
  const ms = Number(box.dataset.ms);
  box.querySelector('[data-ear-play]').textContent = '멈추기';
  box.dataset.step = 'q';
  drawScene(svg, 0, { note: '바이어가 묻습니다' });
  await sayLine(box.querySelector('[data-ear-q]').textContent, 0.9);
  if (!alive()) return;
  box.dataset.step = 'hush';
  const off = hiss();
  await count(ms, (t) => drawScene(svg, t, { note: '초째 조용합니다' }), alive);
  off();
  if (!alive()) return;
  box.dataset.step = 'a';
  drawScene(svg, ms, { talking: true, note: '초 만에 입을 뗐습니다' });
  await sayLine(box.querySelector('[data-ear-a]').textContent, 1.15);
  if (alive()) reset(box);
}

export function setEar(box, { ms, again = null, q, from = '' }) {
  stopEar();
  box.dataset.ms = ms;
  if (q) box.querySelector('[data-ear-q]').textContent = q;
  const opts = box.querySelector('[data-ear-opts]');
  opts.hidden = again == null;
  const [one, two] = opts.children;
  one.dataset.earMs = ms;
  one.textContent = `첫 통화 ${sec(ms)}초`;
  one.setAttribute('aria-pressed', 'true');
  two.dataset.earMs = again ?? ms;
  two.textContent = `다시 받고 ${sec(again ?? ms)}초`;
  two.setAttribute('aria-pressed', 'false');
  const line = box.querySelector('[data-ear-from]');
  line.hidden = !from;
  line.textContent = from;
  reset(box);
}

document.addEventListener('click', (e) => {
  const box = e.target.closest?.('[data-ear]');
  if (!box) return;
  const pick = e.target.closest('[data-ear-ms]');
  if (pick) {
    stopEar();
    box.dataset.ms = pick.dataset.earMs;
    box.querySelectorAll('[data-ear-ms]').forEach((b) => b.setAttribute('aria-pressed', String(b === pick)));
    reset(box);
    playEar(box);
  } else if (e.target.closest('[data-ear-play]')) playEar(box);
});
