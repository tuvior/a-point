import { rosy } from './ramps';
import type { Meat } from './types';

export const pork: Meat = {
  id: 'pork',
  name: 'Pork',
  min: 56,
  max: 80,
  start: 63,
  stops: [
    { at: 63, name: 'Juicy' },
    { at: 71, name: 'Well done' },
  ],
  ramp: rosy,
  cut: {
    crust: '#B07646',
    side: '#CE9A6C',
    fat: { size: 1.1, right: 0, down: -9 },
    outline: [
      [-160, -30], [-124, -92], [-40, -112], [50, -112],
      [130, -90], [164, -26], [150, 44], [98, 92],
      [10, 104], [-80, 98], [-142, 48],
    ],
    marks: [
      {
        color: '#FBEDE8',
        opacity: 1,
        seams: [
          { width: 6.5, path: [[168, -26], [142, -24], [126, -50], [92, -76]] }, // right
          { width: 6, path: [[-146, 50], [-120, 36], [-98, 58], [-56, 80]] }, // bottom left
          { width: 3.5, path: [[138, -28], [134, -6], [122, 14]] }, // right
        ],
        flecks: [
          { width: 3, path: [[-118, -56], [-94, -76], [-62, -86]] }, // top left
          { width: 3, path: [[60, 78], [88, 66], [108, 46]] }, // bottom
          { width: 2.5, path: [[-138, -14], [-134, 4], [-124, 18]] }, // left
          { width: 2.5, path: [[-10, -92], [16, -90], [40, -84]] }, // top
        ],
      },
    ],
  },
};
