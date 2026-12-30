import { TextStyle } from 'react-native';

export const color = {
  ground: '#4B1020',
  raised: '#64182C',
  line: '#A35868',
  cream: '#FBEDE8',
  soft: '#EDC3BE', // secondary text on ground, 8:1
  rose: '#F2A7A6',
  blush: '#F7B9B5',
  white: '#FFFFFF',
} as const;

const face = (w: '500Medium' | '700Bold' | '800ExtraBold') => ({ fontFamily: `Gabarito_${w}` });

export const type = {
  hero: { ...face('800ExtraBold'), fontSize: 132, lineHeight: 140, letterSpacing: -5 },
  display: { ...face('800ExtraBold'), fontSize: 64, lineHeight: 68, letterSpacing: -1.5 },
  outside: { ...face('700Bold'), fontSize: 44, lineHeight: 48, letterSpacing: -1 },
  headline: { ...face('700Bold'), fontSize: 32, lineHeight: 37 },
  title: { ...face('700Bold'), fontSize: 24, lineHeight: 29 },
  label: { ...face('700Bold'), fontSize: 18, lineHeight: 23 },
  body: { ...face('500Medium'), fontSize: 17, lineHeight: 23 },
  small: { ...face('500Medium'), fontSize: 15, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

export const gutter = 24;

const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export type Ramp = readonly (readonly [number, string])[];

/** Colour at a temperature on a ramp of [degrees, colour] stops. */
export function rampColor(ramp: Ramp, t: number): string {
  if (t <= ramp[0][0]) return ramp[0][1];
  for (let i = 1; i < ramp.length; i++) {
    const [b, cb] = ramp[i];
    if (t > b) continue;
    const [a, ca] = ramp[i - 1];
    const f = (t - a) / (b - a);
    const [x, y] = [parse(ca), parse(cb)];
    return '#' + x.map((v, k) => Math.round(v + (y[k] - v) * f).toString(16).padStart(2, '0')).join('');
  }
  return ramp[ramp.length - 1][1];
}

function luminance(hex: string) {
  const [r, g, b] = parse(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or burgundy, whichever reads better on this colour. */
export function inkOn(hex: string) {
  const l = luminance(hex);
  return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance(color.ground) + 0.05) ? color.white : color.ground;
}

/** The air around the meat: plum at room temperature, ember in a hot oven. */
export const heatRamp: Ramp = [
  [25, '#661A33'], [80, '#7E2233'], [140, '#9E2C2A'], [200, '#B93C1F'], [280, '#C24A16'],
];
