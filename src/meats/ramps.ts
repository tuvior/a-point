import type { Ramp } from '../ramp';

// Colour of the meat at a temperature in Celsius. Between two stops the colour is mixed.

/** Beef, burger, lamb. */
export const red: Ramp = [
  [5, '#8E0F2B'],
  [45, '#B3122F'],
  [51, '#CB2C48'],
  [57, '#DB5468'],
  [62, '#C4766C'],
  [68, '#A66F60'],
  [82, '#8A5F4C'],
];

/** Poultry. */
export const pale: Ramp = [
  [5, '#E58E8C'],
  [50, '#EFA79C'],
  [65, '#F4CBB6'],
  [74, '#F8E3CC'],
  [90, '#EFD2AC'],
];

/** Pork. */
export const rosy: Ramp = [
  [5, '#D9697A'],
  [50, '#E28590'],
  [60, '#EDB0AC'],
  [66, '#F1CDBF'],
  [75, '#EBD3BD'],
  [85, '#DDBFA2'],
];

/** Fish. */
export const salmon: Ramp = [
  [5, '#EE5A36'],
  [42, '#F26F49'],
  [50, '#F68C68'],
  [57, '#F7A98C'],
  [65, '#F3C0A9'],
  [82, '#E3B497'],
];
