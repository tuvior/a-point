import { Skia, SkPath, SkPathBuilder } from '@shopify/react-native-skia';
import type { Marks, Point, Stroke } from '../meats/types';

/** Points drawn between two points of a stroke. */
const STEPS = 8;

/** Width along a stroke, from 0 at its start to 1 at its end. */
const tipped = (t: number) => (1 - t) ** 0.8 + 0.7 * Math.max(0, 1 - t * 9); // flares where it leaves the fat
const thinEnds = (t: number) => Math.sin(Math.PI * t) ** 0.8;

/** A smooth line through the points: where it is, and the direction square to it. */
function sample(path: readonly Point[]) {
  return path.slice(1).flatMap((next, i) => {
    const here = path[i];
    const before = path[Math.max(0, i - 1)];
    const after = path[Math.min(path.length - 1, i + 2)];
    return Array.from({ length: i ? STEPS : STEPS + 1 }, (_, s) => {
      const t = (i ? s + 1 : s) / STEPS;
      const [x, y] = [0, 1].map((k) => {
        const [b, c, d] = [next[k] - before[k], 2 * before[k] - 5 * here[k] + 4 * next[k] - after[k], 3 * here[k] - before[k] - 3 * next[k] + after[k]];
        return { at: 0.5 * (2 * here[k] + b * t + c * t * t + d * t ** 3), slope: b + 2 * c * t + 3 * d * t * t };
      });
      const size = Math.hypot(x.slope, y.slope) || 1;
      return { x: x.at, y: y.at, right: -y.slope / size, down: x.slope / size };
    });
  });
}

function addStroke(to: SkPathBuilder, { width, path }: Stroke, profile: (t: number) => number) {
  const line = sample(path);
  const half = line.map((_, i) => (width / 2) * profile(i / (line.length - 1)));
  const oneSide = line.map((p, i) => [p.x + p.right * half[i], p.y + p.down * half[i]]);
  const otherSide = line.map((p, i) => [p.x - p.right * half[i], p.y - p.down * half[i]]).reverse();
  [...oneSide, ...otherSide].forEach(([x, y], i) => (i ? to.lineTo(x, y) : to.moveTo(x, y)));
  to.close();
}

/** Turning by the golden angle spreads the crumbs evenly, the way mince packs. */
const GOLDEN = 2.39996;

function addCrumbs(to: SkPathBuilder, { count, seed }: NonNullable<Marks['crumbs']>) {
  let last = seed;
  const random = () => (last = (last * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const angle = i * GOLDEN + seed + random() * 0.5;
    const out = 0.2 + 0.7 * Math.sqrt((i + random()) / count);
    const [x, y] = [Math.cos(angle) * out * 162, Math.sin(angle) * out * 106];
    const [w, h] = [5 + random() * 5, 4 + random() * 3.5];
    to.addOval(Skia.XYWHRect(x - w, y - h, 2 * w, 2 * h));
  }
}

/** All marks of one colour as a single path. */
export function marksPath({ seams = [], flecks = [], crumbs }: Marks): SkPath {
  const path = Skia.PathBuilder.Make();
  seams.forEach((s) => addStroke(path, s, tipped));
  flecks.forEach((s) => addStroke(path, s, thinEnds));
  if (crumbs) addCrumbs(path, crumbs);
  return path.build();
}
