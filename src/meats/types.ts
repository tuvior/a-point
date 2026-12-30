import type { Ramp } from '../ramp';

/** Right and down from the centre of the slice. The slice is designed 390 wide and 300 high. */
export type Point = readonly [x: number, y: number];

export type Meat = {
  id: string;
  name: string;
  /** Slider range and starting point, Celsius. */
  min: number;
  max: number;
  start: number;
  /** Named targets, coolest first. */
  stops: readonly { at: number; name: string }[];
  ramp: Ramp;
  cut: Cut;
};

/** How a slice of this meat looks, apart from its doneness. */
export type Cut = {
  /** The browned outside. */
  crust: string;
  /** The side of the slab, seen below the cut face. */
  side: string;
  /** The fat line lies behind the crust. Moved off centre it is thicker on one side. */
  fat: { size: number; right: number; down: number };
  /** Up to 12 points, clockwise from the left. A smooth line runs through them. */
  outline: readonly Point[];
  /** Drawn on the cut face in this order. Keep them clear of the number: 75 left to 115 right, 45 up to 55 down. */
  marks: readonly Marks[];
};

export type Marks = {
  color: string;
  opacity: number;
  /** Fat growing in from the edge: widest at the first point, ending in a tip. */
  seams?: readonly Stroke[];
  /** Loose streaks, thin at both ends. */
  flecks?: readonly Stroke[];
  /** The round grain of ground meat, scattered. Another seed gives another scatter. */
  crumbs?: { count: number; seed: number };
};

export type Stroke = { width: number; path: readonly Point[] };
