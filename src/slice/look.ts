/** Everything about how a slice is drawn that is the same for all meats. Sizes are for a slice 390 wide, and 1 means the size of the meat's outline. */

export const PLATE = { width: 390, height: 300 } as const;

/** The slab seen from slightly above: this much of its side shows below the cut face. */
export const DEPTH = 12;

/** Colour steps from the edge to the core. No edge is an exact copy of the next: each wanders in and out by its own share. */
export const RINGS = [
  { size: 0.945, wander: 0.02 },
  { size: 0.875, wander: 0.032 },
  { size: 0.805, wander: 0.044 },
  { size: 0.73, wander: 0.056 },
  { size: 0.65, wander: 0.068 },
  { size: 0.56, wander: 0.08 }, // the core, the one that is measured
];

export const FAT = { wander: 0.022 };
export const CRUST = { wander: 0.014 };

/** The outermost ring is drawn at least this hot. Towards the core the rings cool to the reading, fast at first with a higher curve. */
export const EDGE = { celsius: 80, curve: 1.6 };

/** How much of the slice is left when the reading is old. */
export const FADED = 0.35;

/** The air around the slice, in two bands that swell between a cool room and a hot oven. */
export const HEAT = {
  cool: 25,
  hot: 200,
  near: { width: { cool: 1.1, hot: 1.36 }, height: { cool: 1.08, hot: 1.2 } },
  /** Wider than the near band, reaching this far below it, and showing this share of its warmth. */
  far: { wider: 0.36, below: 18, warmth: 0.62 },
};

/** Heat stepping outward while the app is looking. */
export const SEARCH = {
  outer: { celsius: 80, reach: 1 },
  inner: { celsius: 180, reach: 0.53 },
  /** Where the waves stand when animations are off. */
  still: 0.45,
};

/** The alarm. A wave of blush starts in the core, tints each ring it crosses, then floods the screen. */
export const BLUSH = { start: 0.12, width: 0.32, tint: { ring: 0.9, core: 0.5 } };

/** How large the slice gets when the alarm pulses. */
export const PULSE = 1.05;
