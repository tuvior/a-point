import { Easing } from 'react-native-reanimated';

/** Every movement of the slice. Durations are milliseconds. A lower damping ratio swings further past the end. */

const smooth = Easing.bezier(0.77, 0, 0.175, 1);
const settle = Easing.bezier(0.23, 1, 0.32, 1);
const burst = Easing.bezier(0.16, 1, 0.3, 1);

/** To its place on the next screen. */
export const travel = { duration: 520, dampingRatio: 0.86 };

/** Into another meat. The core follows the crust a moment later. */
export const reshape = {
  crust: { duration: 460, dampingRatio: 0.72 },
  core: { duration: 640, dampingRatio: 0.66 },
};

/** To a new inside temperature. */
export const cook = { duration: 700, easing: smooth };
/** The same while a finger drags the target. Changes closer together than `within` come from a finger. */
export const drag = { duration: 90, easing: Easing.linear, within: 180 };

/** To a new outside temperature, and in or out of the heat field. */
export const heat = { duration: 1200, easing: smooth };
export const air = { duration: 700, easing: smooth };

export const fade = { duration: 300 };

/** One wave while looking. */
export const wave = { duration: 2200, easing: Easing.out(Easing.quad) };

/** Blush over the screen, and back. It leaves the words first and lingers around the slice. */
export const flood = { duration: 900, easing: Easing.bezier(0.3, 0, 0.4, 1) };
export const drain = { duration: 700, easing: settle };

/** One pulse of the alarm. */
export const pulse = {
  up: { duration: 260, easing: burst },
  down: { duration: 900, easing: burst },
  pause: 500,
  stop: { duration: 200 },
};

/** A digit that changed: how far it rolls, how long, and how fast the old one fades. */
export const roll = { distance: 44, timing: { duration: 260, easing: settle }, fade: { duration: 140, easing: settle } };
