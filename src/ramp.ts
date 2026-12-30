import { color } from './theme';

/** [degrees Celsius, colour] stops, coolest first. */
export type Ramp = readonly (readonly [number, string])[];

export type Rgb = [number, number, number];

/** A ramp with its colours as numbers, for drawing. */
export type Scale = readonly (readonly [number, Rgb])[];

export const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const scaleOf = (ramp: Ramp): Scale => ramp.map(([t, hex]) => [t, parse(hex)]);

export function mix(a: Rgb, b: Rgb, f: number): Rgb {
  'worklet';
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Colour at a temperature. */
export function colorAt(scale: Scale, t: number): Rgb {
  'worklet';
  if (t <= scale[0][0]) return scale[0][1];
  for (let i = 1; i < scale.length; i++) {
    const [b, cb] = scale[i];
    if (t > b) continue;
    const [a, ca] = scale[i - 1];
    return mix(ca, cb, (t - a) / (b - a));
  }
  return scale[scale.length - 1][1];
}

export const rampColor = (ramp: Ramp, t: number) => '#' + colorAt(scaleOf(ramp), t).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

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
