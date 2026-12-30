import { red } from './ramps';
import type { Meat } from './types';

export const beef: Meat = {
  id: 'beef',
  name: 'Beef',
  min: 42,
  max: 74,
  start: 54,
  stops: [
    { at: 49, name: 'Rare' },
    { at: 54, name: 'Medium rare' },
    { at: 60, name: 'Medium' },
    { at: 71, name: 'Well done' },
  ],
  ramp: red,
  cut: {
    crust: '#5E2E22',
    side: '#CF9A7C',
    fat: { size: 1.075, right: 0, down: 0 },
    outline: [
      [-150, -60], [-95, -118], [0, -122], [95, -128],
      [158, -70], [166, 10], [120, 62], [60, 78],
      [10, 112], [-70, 128], [-140, 84], [-166, 14],
    ],
    marks: [
      {
        color: '#FBEDE8',
        opacity: 1,
        seams: [
          { width: 8, path: [[22, -126], [6, -99], [-34, -89], [-76, -80], [-106, -50]] }, // top
          { width: 4.5, path: [[-30, -90], [-58, -102], [-94, -95]] }, // top
          { width: 4, path: [[-72, -81], [-82, -60], [-78, -40]] }, // top left
          { width: 9, path: [[68, 84], [46, 70], [12, 76], [-30, 86], [-72, 78]] }, // bottom right
          { width: 4.5, path: [[16, 75], [0, 92], [-28, 106]] }, // bottom
          { width: 7.5, path: [[170, 6], [146, 4], [131, -22], [127, -56]] }, // right
          { width: 4, path: [[142, 0], [138, 22], [121, 40]] }, // right
          { width: 7, path: [[-170, 20], [-140, 14], [-120, 30], [-112, 54], [-90, 74]] }, // left
          { width: 4, path: [[-138, 14], [-126, -4], [-124, -28]] }, // left
        ],
        flecks: [
          { width: 3.5, path: [[50, -101], [74, -95], [94, -80]] }, // top
          { width: 3, path: [[92, -102], [108, -92], [116, -78]] }, // top right
          { width: 3, path: [[-84, 100], [-66, 106], [-48, 104]] }, // bottom left
          { width: 3, path: [[-146, -16], [-142, -34], [-130, -50]] }, // left
          { width: 3, path: [[88, 58], [104, 48], [112, 34]] }, // bottom right
        ],
      },
    ],
  },
};
