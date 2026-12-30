import type { Ramp } from './theme';

type Point = readonly [number, number];

export type Meat = {
  id: string;
  name: string;
  /** Slider range and starting point, Celsius. */
  min: number;
  max: number;
  start: number;
  stops: readonly { at: number; name: string }[];
  ramp: Ramp;
  crust: string;
  shape: readonly Point[];
  /** Offset of the fat line, so it is thicker on one side. */
  fat: readonly [number, number, number];
  lines: string;
  lineColor: string;
};

const red: Ramp = [[5, '#8E0F2B'], [45, '#B3122F'], [51, '#CB2C48'], [57, '#DB5468'], [62, '#C4766C'], [68, '#A66F60'], [82, '#8A5F4C']];
const pale: Ramp = [[5, '#E58E8C'], [50, '#EFA79C'], [65, '#F4CBB6'], [74, '#F8E3CC'], [90, '#EFD2AC']];
const pork: Ramp = [[5, '#D9697A'], [50, '#E28590'], [60, '#EDB0AC'], [66, '#F1CDBF'], [75, '#EBD3BD'], [85, '#DDBFA2']];
const salmon: Ramp = [[5, '#EE5A36'], [42, '#F26F49'], [50, '#F68C68'], [57, '#F7A98C'], [65, '#F3C0A9'], [82, '#E3B497']];

export const meats: readonly Meat[] = [
  {
    id: 'beef', name: 'Beef', min: 42, max: 74, start: 54, ramp: red, crust: '#5E2E22', fat: [0, 0, 1.075], lineColor: '#FBEDE8',
    stops: [{ at: 49, name: 'Rare' }, { at: 54, name: 'Medium rare' }, { at: 60, name: 'Medium' }, { at: 71, name: 'Well done' }],
    shape: [[-150, -60], [-95, -118], [0, -122], [95, -128], [158, -70], [166, 10], [120, 62], [60, 78], [10, 112], [-70, 128], [-140, 84], [-166, 14]],
    lines: 'M-138 -30q12 -10 18 -28M112 -92q14 12 32 14M-112 88q22 8 38 -2M126 34q14 -8 20 -24M-22 -108q20 8 42 0',
  },
  {
    id: 'burger', name: 'Burger', min: 60, max: 80, start: 71, ramp: red, crust: '#4A241B', fat: [0, 0, 1.03], lineColor: '#5E2E22',
    stops: [{ at: 63, name: 'Medium' }, { at: 71, name: 'Well done' }],
    shape: [[-168, -8], [-152, -70], [-88, -106], [0, -112], [90, -106], [154, -68], [168, -4], [150, 64], [86, 100], [0, 108], [-90, 102], [-150, 60]],
    lines: 'M-136 -26l10 -8M-128 38l12 6M130 -30l10 10M124 44l12 -8M-60 -88l12 6M50 -92l14 2M-46 88l14 -4M58 84l12 4',
  },
  {
    id: 'pork', name: 'Pork', min: 56, max: 80, start: 63, ramp: pork, crust: '#B07646', fat: [0, -9, 1.1], lineColor: '#FFFFFF',
    stops: [{ at: 63, name: 'Juicy' }, { at: 71, name: 'Well done' }],
    shape: [[-160, -30], [-124, -92], [-40, -112], [50, -112], [130, -90], [164, -26], [150, 44], [98, 92], [10, 104], [-80, 98], [-142, 48]],
    lines: 'M-134 -20q16 -6 24 -24M112 -72q10 14 28 18M-104 74q20 8 36 -2M118 46q14 -6 18 -20',
  },
  {
    id: 'lamb', name: 'Lamb', min: 46, max: 76, start: 57, ramp: red, crust: '#6A3524', fat: [-7, -7, 1.13], lineColor: '#FBEDE8',
    stops: [{ at: 54, name: 'Medium rare' }, { at: 60, name: 'Medium' }, { at: 71, name: 'Well done' }],
    shape: [[-146, 4], [-134, -66], [-76, -112], [8, -120], [88, -98], [146, -48], [158, 26], [112, 80], [34, 96], [-44, 116], [-116, 84]],
    lines: 'M-122 -34q14 -8 18 -26M96 -76q12 12 28 14M-92 84q18 8 34 0M112 46q16 -4 22 -18',
  },
  {
    id: 'poultry', name: 'Poultry', min: 65, max: 85, start: 74, ramp: pale, crust: '#C98A3F', fat: [0, 0, 1.03], lineColor: '#D9A877',
    stops: [{ at: 74, name: 'Done' }, { at: 80, name: 'Well done' }],
    shape: [[-160, 10], [-128, -72], [-40, -112], [60, -106], [140, -62], [172, 8], [130, 62], [40, 86], [-50, 106], [-130, 80]],
    lines: 'M-132 -12q18 -10 30 -40M-124 50q20 4 40 -10M110 -58q14 16 32 24M106 52q16 -6 26 -22',
  },
  {
    id: 'fish', name: 'Fish', min: 40, max: 70, start: 50, ramp: salmon, crust: '#C9CDD2', fat: [0, 0, 1.035], lineColor: '#FFF3EC',
    stops: [{ at: 45, name: 'Soft' }, { at: 50, name: 'Flaky' }, { at: 63, name: 'Firm' }],
    shape: [[-172, 26], [-142, -48], [-62, -98], [40, -108], [130, -82], [176, -10], [168, 58], [90, 84], [0, 80], [-90, 90]],
    lines: 'M-140 -36q22 44 -4 96M-112 -58q28 62 -4 132M118 -74q26 64 -2 142M146 -54q22 50 0 104',
  },
];

export const meatById = (id: string) => meats.find((m) => m.id === id) ?? meats[0];

/** The doneness this temperature belongs to. */
export function doneness(meat: Meat, t: number): string {
  let name = meat.stops[0].name;
  for (const s of meat.stops) if (t >= s.at - 2) name = s.name;
  return t < meat.stops[0].at - 2 ? `Below ${meat.stops[0].name.toLowerCase()}` : name;
}
