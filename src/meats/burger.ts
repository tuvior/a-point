import { red } from './ramps';
import type { Meat } from './types';

export const burger: Meat = {
  id: 'burger',
  name: 'Burger',
  min: 60,
  max: 80,
  start: 71,
  stops: [
    { at: 63, name: 'Medium' },
    { at: 71, name: 'Well done' },
  ],
  ramp: red,
  cut: {
    crust: '#4A241B',
    side: '#35170F',
    fat: { size: 1.03, right: 0, down: 0 },
    outline: [
      [-168, -8], [-152, -70], [-88, -106], [0, -112],
      [90, -106], [154, -68], [168, -4], [150, 64],
      [86, 100], [0, 108], [-90, 102], [-150, 60],
    ],
    marks: [
      {
        color: '#5E2E22',
        opacity: 0.1,
        crumbs: { count: 46, seed: 7 },
      },
      {
        color: '#FFE3D2',
        opacity: 0.11,
        crumbs: { count: 52, seed: 31 },
      },
    ],
  },
};
