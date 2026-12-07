/* Dates, times and money. Pure helpers; nothing here reads app state. */
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fromMin = (m: number) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };

export const inr = (n: number) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
export const nice = (s?: string | null) => { if (!s) return '–'; const d = parseYmd(s); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
export const niceShort = (s: string) => { const d = parseYmd(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const t12 = (t?: string | null) => { if (!t) return '–'; const m = toMin(t); const h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${pad(m % 60)} ${h < 12 ? 'AM' : 'PM'}`; };
export const dur = (m: number) => (m <= 0 ? '–' : `${Math.floor(m / 60)}h ${pad(Math.round(m) % 60)}m`);
export const uid = () => Math.random().toString(36).slice(2, 9);
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const monthLabel = (k: string) => { const [y, m] = k.split('-').map(Number); return `${MON[m - 1]} ${y}`; };

export const hue = (name: string) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
export const initials = (name: string) => name.replace(/^Dr\. /, '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

/* The college's clock: today's date and minutes since midnight, in the server's time zone when known. */
export function collegeNow(tz?: string | null) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { today: `${parts.year}-${parts.month}-${parts.day}`, now: +parts.hour * 60 + +parts.minute };
}
/* Offline demo clock: the real time during the working day, otherwise mid-afternoon so today's figures look lived-in. */
export function demoNow() {
  const n = new Date(); const m = n.getHours() * 60 + n.getMinutes();
  return { today: ymd(n), now: m >= 600 && m <= 1140 ? m : 15 * 60 + 10 };
}
