import { Skia } from '@shopify/react-native-skia';
import { meats } from '../meats';
import type { Point } from '../meats/types';

/** How much of each meat is in a mix, in the order of the meats. */
export type Mix = number[];

type Curve = [Point, Point, Point, Point];

/** Every outline has this many curves, so any two can be mixed point by point. */
const CURVES = 12;

const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const length = ([a, , , b]: Curve) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The same curve as two halves. */
function halve([a, b, c, d]: Curve): [Curve, Curve] {
  const [ab, bc, cd] = [middle(a, b), middle(b, c), middle(c, d)];
  const [abc, bcd] = [middle(ab, bc), middle(bc, cd)];
  const center = middle(abc, bcd);
  return [[a, ab, abc, center], [center, bcd, cd, d]];
}

/** A smooth closed line through the points. */
function smooth(points: readonly Point[]): Curve[] {
  const n = points.length;
  const curves = points.map((here, i): Curve => {
    const [before, next, after] = [points[(i + n - 1) % n], points[(i + 1) % n], points[(i + 2) % n]];
    return [
      here,
      [here[0] + (next[0] - before[0]) / 6, here[1] + (next[1] - before[1]) / 6],
      [next[0] - (after[0] - here[0]) / 6, next[1] - (after[1] - here[1]) / 6],
      next,
    ];
  });
  while (curves.length < CURVES) {
    const longest = curves.reduce((best, c, i) => (length(c) > length(curves[best]) ? i : best), 0);
    curves.splice(longest, 1, ...halve(curves[longest]));
  }
  return curves;
}

/** Starts the outline at the curve that lies closest to the model's first, which keeps a mix from twisting. */
function align(curves: Curve[], model: Curve[]): Curve[] {
  const distance = (list: Curve[]) => list.reduce((sum, [a], i) => sum + (a[0] - model[i][0][0]) ** 2 + (a[1] - model[i][0][1]) ** 2, 0);
  const turns = curves.map((_, by) => curves.map((__, i) => curves[(i + by) % CURVES]));
  return turns.reduce((best, turn) => (distance(turn) < distance(best) ? turn : best));
}

/** One flat list of x and y per meat: the start, then the three points of each curve. */
const OUTLINES: number[][] = (() => {
  const model = smooth(meats[0].cut.outline);
  return meats.map((m) => {
    const curves = align(smooth(m.cut.outline), model);
    return [...curves[0][0], ...curves.flatMap(([, b, c, d]) => [...b, ...c, ...d])];
  });
})();

const POINTS = OUTLINES[0].length / 2;

/** A factor for every point of an outline, so that an edge wanders in and out by about this share. Another seed gives another edge. */
export const wander = (share: number, seed: number) => Array.from({ length: POINTS }, (_, i) => {
  const angle = (i / (POINTS - 1)) * 2 * Math.PI;
  return 1 + share * (0.5 * Math.sin(2 * angle + seed * 2.1) + 0.32 * Math.sin(3 * angle + seed * 4.7) + 0.18 * Math.sin(5 * angle + seed * 1.3));
});

const STRAIGHT = wander(0, 0);

type Placing = { width: number; height?: number; right?: number; down?: number; edge?: number[] };

/** The outline of a mix of meats, scaled around the centre and then moved. */
export function outlineOf(mix: Mix, { width, height = width, right = 0, down = 0, edge = STRAIGHT }: Placing) {
  'worklet';
  const path = Skia.PathBuilder.Make();
  const at = (i: number) => {
    let [x, y] = [0, 0];
    for (let m = 0; m < mix.length; m++) {
      if (mix[m] === 0) continue;
      x += OUTLINES[m][2 * i] * mix[m];
      y += OUTLINES[m][2 * i + 1] * mix[m];
    }
    return [x * width * edge[i] + right, y * height * edge[i] + down];
  };
  const start = at(0);
  path.moveTo(start[0], start[1]);
  for (let i = 1; i < POINTS; i += 3) {
    const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
    path.cubicTo(a[0], a[1], b[0], b[1], c[0], c[1]);
  }
  return path.close().build();
}
