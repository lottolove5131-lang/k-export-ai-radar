const pad = (n) => String(n).padStart(2, '0');
const KEY = 'radar.meeting';
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const stamp = (d, h, m) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;

export function eveOf(day) {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return d;
}

export function nextMonday(now) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + (((8 - d.getDay()) % 7) || 7));
  return d;
}

export function icsFor(day, url, now = new Date()) {
  let eve = eveOf(day);
  let hour = 21;
  if (new Date(eve.getFullYear(), eve.getMonth(), eve.getDate(), 21) <= now) {
    eve = new Date(`${day}T00:00:00`);
    hour = 8;
  }
  const mon = nextMonday(now);
  const event = (uid, d, h, m, title, note) => ['BEGIN:VEVENT', `UID:${uid}@k-export-ai-radar`, `DTSTAMP:${stamp(now, now.getHours(), now.getMinutes())}`, `DTSTART:${stamp(d, h, m)}`, 'DURATION:PT10M', `SUMMARY:${title}`, `DESCRIPTION:${note}\\n${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//k-export-ai-radar//KO', 'CALSCALE:GREGORIAN',
    ...event(`call-${day}`, eve, hour, 0, hour === 21 ? '내일 만날 바이어가 전화합니다' : '오늘 바이어 미팅, 나가기 전 한 통', '가장 길었던 질문 하나만 다시 받기'),
    ...(mon < new Date(`${day}T00:00:00`) ? event(`week-${ymd(mon)}`, mon, 13, 0, '바이어 질문이 새 순위로 바뀌었습니다', 'GenRank.com 한국 순위 새 측정 반영') : []),
    'END:VCALENDAR', ''].join('\r\n');
}

export function planLine(day, now = new Date()) {
  const left = Math.round((new Date(`${day}T00:00:00`) - new Date(`${ymd(now)}T00:00:00`)) / 864e5);
  if (left < 0) return '지난 미팅입니다. 다음 미팅 날짜를 넣어 두세요.';
  if (left === 0) return '오늘이 미팅입니다. 가장 길었던 질문 하나만 다시 받고 가세요.';
  if (left === 1) return '내일이 미팅입니다. 오늘 밤 전화를 받으세요.';
  const e = eveOf(day);
  return `미팅까지 ${left}일. ${e.getMonth() + 1}월 ${e.getDate()}일 밤 9시에 전화를 받으세요.`;
}

function init() {
  const box = document.querySelector('[data-plan]');
  if (!box) return;
  const input = box.querySelector('input');
  const out = box.querySelector('[data-plan-line]');
  const btn = box.querySelector('[data-plan-ics]');
  const show = () => {
    btn.disabled = !input.value;
    if (input.value) out.textContent = planLine(input.value);
  };
  input.min = ymd(new Date());
  try {
    input.value = localStorage.getItem(KEY) || '';
  } catch {
    input.value = '';
  }
  if (!input.value) {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    input.value = ymd(t);
  }
  show();
  input.addEventListener('change', () => {
    try {
      localStorage.setItem(KEY, input.value);
    } catch {
      out.textContent = '';
    }
    show();
  });
  btn.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([icsFor(input.value, location.href.split('#')[0])], { type: 'text/calendar' }));
    a.download = 'buyer-call.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    btn.textContent = '달력 파일을 내려받았습니다';
  });
}
if (typeof document !== 'undefined') init();
