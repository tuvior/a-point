import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { clock, deg } from './format';
import { color, type } from './theme';
import { Text } from './ui';
import type { ThermoState } from '../modules/thermo-link/src/ThermoLinkModule';

type Props = { cook: NonNullable<ThermoState['cook']>; fahrenheit: boolean; demo: boolean; stale: boolean };
type Point = [minute: number, degrees: number];

const LINE = 4;
const DOT = 8;
const EDGE = LINE / 2;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** This cook so far, the target, and where the meat should come out: a dotted line to the likely moment on a bar as wide as the doubt. */
export function Curve({ cook, fahrenheit, demo, stale }: Props) {
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const screen = useWindowDimensions();
  const scale = Math.min(screen.fontScale, 1.5);
  const labels = 2 * type.small.lineHeight * (scale - 1);
  const height = clamp(screen.height * 0.19, 132, 190) + labels;
  const points = read(cook.curve);
  const last = points[points.length - 1];
  const now = last ? last[0] : 0;

  const cooking = cook.phase === 'cooking';
  const next = cooking && !stale && cook.remaining != null ? {
    at: now + cook.remaining / 60000,
    from: now + (cook.soonest ?? cook.remaining) / 60000,
    to: now + (cook.latest ?? cook.remaining) / 60000,
  } : null;
  // An open-ended range runs off the right edge instead of squeezing the cook into a corner.
  const span = Math.max(next ? Math.min(next.to, next.at + (next.at - now) + now * 0.25) : cooking ? now * 1.25 : now, 5);
  const out = cooking ? null : points.reduce<Point | null>((best, p) => {
    const m = cook.elapsed / 60000;
    return !best || Math.abs(p[0] - m) < Math.abs(best[0] - m) ? p : best;
  }, null);

  const temps = points.map((p) => p[1]);
  const low = Math.min(...temps, cook.target - 10);
  const high = Math.max(...temps, cook.target);
  const top = type.small.lineHeight * scale + 4;
  const X = (m: number) => EDGE + (m / span) * (w - EDGE - DOT);
  const Y = (t: number) => top + ((high - t) / (high - low)) * (h - top - DOT);

  const early = cook.takeOutAt < cook.target - 0.5;
  const mark = next ? { x: X(next.at), y: Y(cook.takeOutAt), at: next.at } : out ? { x: X(out[0]), y: Y(out[1]), at: out[0] } : null;
  const when = (minute: number) => clock(new Date(Date.now() + (minute - now) * 60000));
  const summary = [
    last ? `${stale ? 'Last reading' : 'Now'} ${deg(last[1], fahrenheit)}` : 'No reading yet',
    `target ${deg(cook.target, fahrenheit)}`,
    next && early ? `take out at ${deg(cook.takeOutAt, fahrenheit)}` : out ? `taken out at ${deg(out[1], fahrenheit)}` : null,
  ].filter(Boolean).join(', ');

  // A label under a point, kept clear of the edges and of whatever stands to its left.
  const labelWidth = 148 * scale;
  const under = (x: number, clear: number) => ({ left: clamp(x - labelWidth / 2, clear, Math.max(clear, w - labelWidth)), width: labelWidth });
  const markLabel = mark ? under(mark.x, 64 * scale) : null;
  const pinned = markLabel ? mark!.x - labelWidth / 2 > markLabel.left : false;

  return (
    <View style={{ height, gap: 6 }} accessible accessibilityRole="image" accessibilityLabel={`Temperature curve. ${summary}`}>
      <View style={styles.plot} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {w > 0 && last ? (
          <>
            <Svg width={w} height={h}>
              <Path d={`M0 ${Y(cook.target)}H${w}`} stroke={color.line} strokeWidth={2} />
              {next && mark ? (
                <>
                  <Path d={`M${X(next.from)} ${mark.y}H${Math.min(X(next.to), w + 20)}`} stroke={color.line} strokeWidth={12} strokeLinecap="round" />
                  <Path d={ahead(points, [next.at, cook.takeOutAt], X, Y)} stroke={color.rose} strokeWidth={LINE} strokeDasharray="0.1 9" strokeLinecap="round" fill="none" />
                  <Circle cx={mark.x} cy={mark.y} r={6} fill={color.cream} />
                </>
              ) : null}
              <Path d={line(points, X, Y)} stroke={color.rose} strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              {out && mark && X(now) - mark.x > DOT * 2.5 ? <Circle cx={mark.x} cy={mark.y} r={6} fill={color.ground} stroke={color.cream} strokeWidth={3} /> : null}
              <Circle cx={Math.max(X(now), DOT)} cy={Y(last[1])} r={stale ? DOT - 1.5 : DOT} fill={stale ? color.ground : color.white} stroke={stale ? color.rose : 'none'} strokeWidth={3} />
            </Svg>
            <Text style={[type.small, styles.soft, styles.float, { bottom: h - Y(cook.target) + 3 }]}>Target {deg(cook.target, fahrenheit)}</Text>
          </>
        ) : null}
      </View>
      <View style={{ height: type.small.lineHeight * scale }}>
        <Text style={[type.small, styles.soft, styles.float]}>{demo ? 'Start' : when(0)}</Text>
        {mark && markLabel ? (
          <Text numberOfLines={1} style={[type.small, styles.soft, styles.float, markLabel, { textAlign: pinned ? 'right' : 'center' }]}>
            {next ? (demo ? 'Take out' : when(mark.at)) : `Out${demo ? ' at' : ` ${when(mark.at)},`} ${deg(out![1], fahrenheit)}`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** The probe reads in tenths. Averaging neighbours takes that staircase out of the drawing; both ends stay exact. */
function read(flat: number[]): Point[] {
  const raw: Point[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) raw.push([flat[i], flat[i + 1]]);
  return raw.map((p, i) => (i === 0 || i === raw.length - 1 ? p : [p[0], (raw[i - 1][1] + 2 * p[1] + raw[i + 1][1]) / 4]));
}

type Scale = (v: number) => number;
const line = (points: Point[], X: Scale, Y: Scale) => 'M' + points.map(([m, t]) => `${X(m).toFixed(1)} ${Y(t).toFixed(1)}`).join('L');

/** Leaves the curve in the direction it is heading and bends to the take-out point. */
function ahead(points: Point[], end: Point, X: Scale, Y: Scale) {
  const last = points[points.length - 1];
  const back = points[Math.max(0, points.length - 8)];
  const slope = last[0] > back[0] ? (last[1] - back[1]) / (last[0] - back[0]) : 0;
  const middle = (last[0] + end[0]) / 2;
  const bend = clamp(last[1] + slope * (middle - last[0]), Math.min(last[1], end[1]), Math.max(last[1], end[1]));
  return `M${X(last[0])} ${Y(last[1])}Q${X(middle)} ${Y(bend)} ${X(end[0])} ${Y(end[1])}`;
}

const styles = StyleSheet.create({
  plot: { flex: 1, overflow: 'hidden' },
  float: { position: 'absolute' },
  soft: { color: color.soft },
});
