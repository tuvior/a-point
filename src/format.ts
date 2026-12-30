export const toUnit = (c: number, f: boolean) => Math.round(f ? c * 1.8 + 32 : c);
export const deg = (c: number, f: boolean) => `${toUnit(c, f)}°`;

/** Rounded to what the estimate is worth: minutes when close, five-minute steps further out. */
export function roughly(ms: number): string {
  const m = ms / 60000;
  return minutes(m >= 20 ? Math.round(m / 5) * 5 : Math.max(1, Math.round(m)));
}

const step = (ms: number) => { const m = ms / 60000; return m >= 20 ? Math.round(m / 5) * 5 : Math.max(1, Math.round(m)); };

/** One figure when the estimate is tight, a range when it is not, and only the lower end when it is a guess. */
export function timeLeft(likely: number, soonest: number, latest: number): string {
  const [from, to] = [step(soonest), step(latest)];
  if (to - from <= Math.max(3, step(likely) * 0.35)) return `Take out in about ${roughly(likely)}`;
  if (to > from * 3 && to > 20) return `At least ${minutes(from)} left`;
  return to < 60 ? `Take out in ${from} to ${to} min` : `Take out in ${minutes(from)} to ${minutes(to)}`;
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
