import { ClipOp, PathOp, Skia, SkCanvas, SkPaint } from '@shopify/react-native-skia';
import { meats } from '../meats';
import { colorAt, mix, parse, Rgb, scaleOf } from '../ramp';
import { color, heatRamp } from '../theme';
import { BLUSH, CRUST, DEPTH, EDGE, FAT, HEAT, PLATE, RINGS, SEARCH } from './look';
import { marksPath } from './marks';
import { Mix, outlineOf, wander } from './outline';

/** One moment of the slice. Every number in it can be halfway between two states. */
export type Frame = {
  screen: { width: number; height: number };
  /** Centre of the slice from the top of the screen, and its width. */
  y: number;
  width: number;
  /** The meats in the outside of the slice and in its core. The core follows a moment later. */
  crust: Mix;
  core: Mix;
  /** Celsius. */
  inside: number;
  outside: number;
  /** 0 without the heat field, 1 with it. */
  air: number;
  /** 1 for a current reading, less when it is old. */
  solid: number;
  /** The search waves: how visible, how far through, how far they reach. */
  search: number;
  wave: number;
  reach: number;
  /** 0 before the alarm, 1 when blush fills the screen. */
  flood: number;
};

// The data of the meats, ready to draw. Lists are in the order of the meats.
const RAMPS = meats.map((m) => scaleOf(m.ramp));
const CRUSTS = meats.map((m) => parse(m.cut.crust));
const SIDES = meats.map((m) => parse(m.cut.side));
const FATS = meats.map((m) => m.cut.fat);
const LOWEST = meats.map((m) => Math.max(...m.cut.outline.map((p) => p[1])));

const AIR = scaleOf(heatRamp);
const [GROUND, CREAM, PINK] = [color.ground, color.cream, color.blush].map(parse);

const CORE = RINGS.length - 1;
const FAT_EDGE = wander(FAT.wander, 1);
const CRUST_EDGE = wander(CRUST.wander, 2);
/** Where marks may show: the crust and a hair of the fat line. */
const FACE = { width: 1.01, edge: CRUST_EDGE };
const RING_EDGES = RINGS.map((r, i) => wander(r.wander, 3 + i));
/** Trimmed to the crust here, because clipping in every frame is slow. */
const MARKS = meats.map((m, i) => {
  const face = outlineOf(meats.map((_, j) => (i === j ? 1 : 0)), FACE);
  return m.cut.marks.map((k) => {
    const path = marksPath(k);
    return { path: Skia.Path.MakeFromOp(path, face, PathOp.Intersect) ?? path, color: parse(k.color), opacity: k.opacity };
  });
});
/** The middle of what shows of each ring, where the wave of blush crosses it. */
const RING_MIDDLES = RINGS.map((r, i) => (i === CORE ? 0.4 : (r.size + RINGS[i + 1].size) / 2));

const clamp01 = (v: number) => {
  'worklet';
  return Math.max(0, Math.min(1, v));
};

const between = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};

/** A plain fill. */
function fill(c: Rgb, opacity = 1): SkPaint {
  'worklet';
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Float32Array.of(c[0] / 255, c[1] / 255, c[2] / 255, opacity));
  return paint;
}

/** A number each meat has its own version of. */
function blend(parts: Mix, of: (meat: number) => number) {
  'worklet';
  return parts.reduce((sum, part, m) => (part === 0 ? sum : sum + part * of(m)), 0);
}

/** A colour each meat has its own version of. A spring swings past its end, a colour cannot. */
function blendColor(parts: Mix, of: (meat: number) => Rgb): Rgb {
  'worklet';
  const shares = parts.map(clamp01);
  const total = shares.reduce((a, b) => a + b, 0) || 1;
  const channel = (k: number) => blend(shares, (m) => of(m)[k]) / total;
  return [channel(0), channel(1), channel(2)];
}

/** Two bands of warm air, and the far one up to the top of the screen. Both end just under the slice, clear of the words. */
function drawHeat(canvas: SkCanvas, f: Frame, scale: number) {
  'worklet';
  if (f.air === 0) return;
  const { cool, hot, near, far } = HEAT;
  const swell = clamp01((f.outside - cool) / (hot - cool)) * f.air;
  const width = between(near.width.cool, near.width.hot, swell);
  const height = between(near.height.cool, near.height.hot, swell);
  const lowest = blend(f.crust, (m) => LOWEST[m]);
  const farWidth = width + far.wider;

  const nearColor = fill(mix(GROUND, colorAt(AIR, f.outside), f.air));
  const farColor = fill(mix(GROUND, colorAt(AIR, between(cool, f.outside, far.warmth)), f.air));
  const { width: W, height: H } = f.screen;
  canvas.drawRect(Skia.XYWHRect(-W, -f.y - H, 2 * W, f.y + H), farColor);
  canvas.drawPath(outlineOf(f.crust, { width: farWidth * (W / PLATE.width), height: farWidth * scale, down: ((height - farWidth) * lowest + far.below) * scale }), farColor);
  canvas.drawPath(outlineOf(f.crust, { width: width * scale, height: height * scale }), nearColor);
}

/** How far the blush has come, 1 being the edge of the meat. It grows by the same factor in every moment, until it covers the farthest corner. */
function blushFront(f: Frame, scale: number) {
  'worklet';
  if (f.flood === 0 || f.flood === 1) return 0;
  const narrowest = 80 * scale;
  const cover = Math.hypot(f.screen.width / 2, Math.max(f.y, f.screen.height - f.y)) / narrowest;
  return BLUSH.start * (cover / BLUSH.start) ** f.flood;
}

function drawSearch(canvas: SkCanvas, f: Frame) {
  'worklet';
  if (f.search === 0) return;
  // Each wave holds, then fades over the last quarter.
  const opacity = f.search * (f.wave < 0.75 ? between(1, 0.9, f.wave / 0.75) : between(0.9, 0, (f.wave - 0.75) / 0.25));
  for (const { celsius, reach } of [SEARCH.outer, SEARCH.inner]) {
    canvas.drawPath(outlineOf(f.crust, { width: 1 + (f.reach - 1) * reach * f.wave }), fill(colorAt(AIR, celsius), opacity));
  }
}

/** The side of the slab, the fat line and the crust. */
function drawSlab(canvas: SkCanvas, f: Frame) {
  'worklet';
  const fat = { width: blend(f.crust, (m) => FATS[m].size), right: blend(f.crust, (m) => FATS[m].right), down: blend(f.crust, (m) => FATS[m].down), edge: FAT_EDGE };
  const side = fill(blendColor(f.crust, (m) => SIDES[m]));
  for (let d = DEPTH; d > 0; d -= 3) canvas.drawPath(outlineOf(f.crust, { ...fat, down: fat.down + d }), side);
  canvas.drawPath(outlineOf(f.crust, fat), fill(CREAM));
  canvas.drawPath(outlineOf(f.crust, { width: 1, edge: CRUST_EDGE }), fill(blendColor(f.crust, (m) => CRUSTS[m])));
}

/** Doneness from the edge to the core. The core is measured. The rings around it illustrate that the edge is always further along. */
function drawRings(canvas: SkCanvas, f: Frame, front: number) {
  'worklet';
  const edge = Math.max(f.inside, EDGE.celsius);
  for (let i = 0; i <= CORE; i++) {
    const depth = i / CORE;
    const parts = f.crust.map((part, m) => between(part, f.core[m], depth));
    const celsius = between(f.inside, edge, (1 - depth) ** EDGE.curve);
    const meat = blendColor(parts, (m) => colorAt(RAMPS[m], celsius));
    const crest = front > 0 ? clamp01(1 - Math.abs(front - RING_MIDDLES[i]) / (BLUSH.width / 2)) : 0;
    const tint = crest * (i === CORE ? BLUSH.tint.core : BLUSH.tint.ring);
    canvas.drawPath(outlineOf(parts, { width: RINGS[i].size, edge: RING_EDGES[i] }), fill(mix(meat, PINK, tint)));
  }
}

/** Fat seams, flecks and crumbs. They belong to one cut, so they leave early and arrive late. */
function drawMarks(canvas: SkCanvas, f: Frame) {
  'worklet';
  const changing = !f.crust.includes(1);
  canvas.save();
  if (changing) canvas.clipPath(outlineOf(f.crust, FACE), ClipOp.Intersect, true);
  MARKS.forEach((marks, m) => {
    const here = clamp01(f.crust[m] * 2 - 1);
    if (here > 0) for (const k of marks) canvas.drawPath(k.path, fill(k.color, k.opacity * here));
  });
  canvas.restore();
}

/** Everything behind the words, back to front. */
export function draw(canvas: SkCanvas, f: Frame) {
  'worklet';
  const scale = f.width / PLATE.width;
  const front = blushFront(f, scale);
  const flooded = f.flood === 1; // blush covers everything behind the slice

  canvas.drawRect(Skia.XYWHRect(0, 0, f.screen.width, f.screen.height), fill(flooded ? PINK : GROUND));
  canvas.save();
  canvas.translate(f.screen.width / 2, f.y);
  if (!flooded) drawHeat(canvas, f, scale);
  if (!flooded && front > 1) canvas.drawPath(outlineOf(f.crust, { width: front * scale }), fill(PINK));

  canvas.scale(scale, scale);
  drawSearch(canvas, f);
  if (f.solid < 1) canvas.saveLayer(fill(GROUND, f.solid));
  drawSlab(canvas, f);
  drawRings(canvas, f, front);
  drawMarks(canvas, f);
  if (f.solid < 1) canvas.restore();
  canvas.restore();
}
