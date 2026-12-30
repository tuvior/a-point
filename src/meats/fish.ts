import { salmon } from './ramps';
import type { Meat } from './types';

export const fish: Meat = {
  id: 'fish',
  name: 'Fish',
  min: 40,
  max: 70,
  start: 50,
  stops: [
    { at: 45, name: 'Soft' },
    { at: 50, name: 'Flaky' },
    { at: 63, name: 'Firm' },
  ],
  ramp: salmon,
  cut: {
    crust: '#C9CDD2',
    side: '#98A2AC',
    fat: { size: 1.035, right: 0, down: 0 },
    outline: [
      [-172, 26], [-142, -48], [-62, -98], [40, -108],
      [130, -82], [176, -10], [168, 58], [90, 84],
      [0, 80], [-90, 90],
    ],
    marks: [
      {
        color: '#FFF1E8',
        opacity: 0.85,
        flecks: [
          { width: 5, path: [[-140, -40], [-124, 10], [-142, 62]] }, // left
          { width: 5.5, path: [[-112, -70], [-91, 4], [-114, 80]] }, // top left
          { width: 5, path: [[-60, -94], [-44, -72], [-38, -48]] }, // top
          { width: 5, path: [[-40, 48], [-46, 64], [-60, 84]] }, // bottom
          { width: 5, path: [[28, -102], [46, -80], [54, -54]] }, // top
          { width: 5, path: [[52, 50], [46, 64], [34, 78]] }, // bottom
          { width: 5.5, path: [[104, -88], [132, -4], [108, 76]] }, // top right
          { width: 5, path: [[142, -70], [163, -4], [148, 58]] }, // top right
        ],
      },
    ],
  },
};
