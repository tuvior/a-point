import { pale } from './ramps';
import type { Meat } from './types';

export const poultry: Meat = {
  id: 'poultry',
  name: 'Poultry',
  min: 65,
  max: 85,
  start: 74,
  stops: [
    { at: 74, name: 'Done' },
    { at: 80, name: 'Well done' },
  ],
  ramp: pale,
  cut: {
    crust: '#C98A3F',
    side: '#A06A28',
    fat: { size: 1.03, right: 0, down: 0 },
    outline: [
      [-160, 10], [-128, -72], [-40, -112], [60, -106],
      [140, -62], [172, 8], [130, 62], [40, 86],
      [-50, 106], [-130, 80],
    ],
    marks: [
      {
        color: '#DDAA78',
        opacity: 0.6,
        flecks: [
          { width: 3.5, path: [[-134, -14], [-104, -58], [-56, -84]] }, // left
          { width: 3, path: [[-108, -20], [-92, -46], [-64, -64]] }, // left
          { width: 3.5, path: [[-24, -92], [28, -92], [80, -74]] }, // top
          { width: 3, path: [[104, -56], [132, -34], [150, 0]] }, // top right
          { width: 3.5, path: [[-130, 34], [-96, 62], [-46, 80]] }, // left
          { width: 3, path: [[-104, 28], [-84, 46], [-56, 58]] }, // left
          { width: 3.5, path: [[-14, 82], [30, 72], [72, 64]] }, // bottom
          { width: 3, path: [[100, 50], [124, 36], [140, 14]] }, // bottom right
        ],
      },
    ],
  },
};
