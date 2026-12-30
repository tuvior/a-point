import { red } from './ramps';
import type { Meat } from './types';

export const lamb: Meat = {
  id: 'lamb',
  name: 'Lamb',
  min: 46,
  max: 76,
  start: 57,
  stops: [
    { at: 54, name: 'Medium rare' },
    { at: 60, name: 'Medium' },
    { at: 71, name: 'Well done' },
  ],
  ramp: red,
  cut: {
    crust: '#6A3524',
    side: '#C99476',
    fat: { size: 1.13, right: -7, down: -7 },
    outline: [
      [-146, 4], [-134, -66], [-76, -112], [8, -120],
      [88, -98], [146, -48], [158, 26], [112, 80],
      [34, 96], [-44, 116], [-116, 84],
    ],
    marks: [
      {
        color: '#FBEDE8',
        opacity: 1,
        seams: [
          { width: 8, path: [[148, -50], [122, -42], [106, -64], [74, -86]] }, // top right
          { width: 7, path: [[-118, 88], [-98, 62], [-64, 74], [-26, 90]] }, // bottom left
          { width: 6.5, path: [[-138, -66], [-112, -50], [-114, -20], [-124, 10]] }, // top left
          { width: 5.5, path: [[114, 82], [98, 60], [66, 72]] }, // bottom right
          { width: 4, path: [[-110, -46], [-92, -66], [-62, -80]] }, // top left
        ],
        flecks: [
          { width: 3, path: [[-20, -96], [6, -98], [30, -92]] }, // top
          { width: 3, path: [[130, -10], [134, 10], [126, 30]] }, // right
          { width: 3, path: [[-120, 34], [-110, 48], [-94, 50]] }, // left
        ],
      },
    ],
  },
};
