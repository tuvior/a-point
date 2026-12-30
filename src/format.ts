export const toUnit = (c: number, f: boolean) => Math.round(f ? c * 1.8 + 32 : c);
export const deg = (c: number, f: boolean) => `${toUnit(c, f)}°`;

/** Minutes when close, five-minute steps further out. */
const step = (ms: number) => { const m = ms / 60000; return m >= 20 ? Math.round(m / 5) * 5 : Math.max(1, Math.round(m)); };

/** From an hour on, half hours are as fine as the estimate gets. */
const hours = (m: number, round: (n: number) => number) => { const n = round(m / 30); return `${Math.floor(n / 2) || ''}${n % 2 ? '½' : ''}`; };
const roughly = (m: number, round: (n: number) => number) => (m < 60 ? `${m} min` : `${hours(m, round)} h`);

/** One figure when the estimate is tight, a range when it is not, and only the lower end when it is a guess. */
export function timeLeft(likely: number, soonest: number, latest: number): string {
  const [from, to] = [step(soonest), step(latest)];
  if (to - from <= Math.max(3, step(likely) * 0.35)) return `About ${roughly(step(likely), Math.round)} left`;
  if (to > from * 3 && to > 20) return `At least ${roughly(from, Math.floor)} left`;
  if (to < 60) return `${from} to ${to} min left`;
  return `${from < 60 ? `${from} min` : hours(from, Math.floor)} to ${hours(to, Math.ceil)} h left`;
}

export const exactly = (ms: number) => minutes(Math.max(1, Math.round(ms / 60000)));

function minutes(m: number) {
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
}

export const ago = (ms: number) => (ms < 60000 ? `${Math.round(ms / 1000)} s` : exactly(ms));

export function clock(at: Date) {
  return `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`;
}
