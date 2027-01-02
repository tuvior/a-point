import type { TextStyle } from 'react-native';
import type { Ramp } from './ramp';

export const color = {
  ground: '#4B1020',
  raised: '#64182C',
  line: '#A85D6D',
  cream: '#FBEDE8',
  soft: '#EDC3BE', // secondary text on ground, 9:1
  rose: '#F2A7A6',
  blush: '#F7B9B5',
  white: '#FFFFFF',
} as const;

/** What a press leaves behind: on dark fills, on cream, and around a bare icon. */
export const ripple = { onDark: '#FBEDE833', onCream: '#4B102033', icon: '#FBEDE844' } as const;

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

/** The air around the meat: plum at room temperature, ember in a hot oven. */
export const heatRamp: Ramp = [
  [25, '#661A33'], [80, '#7E2233'], [140, '#9E2C2A'], [200, '#B93C1F'], [280, '#C24A16'],
];
