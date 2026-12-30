import { memo, ReactNode, useEffect, useMemo, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { Text } from './ui';
import type { Meat } from './meats';
import { color, heatRamp, inkOn, rampColor, type } from './theme';

const f = (n: number) => n.toFixed(1);

/** A smooth closed outline through the points, scaled around the centre. */
function outline(points: Meat['shape'], scale: number, dx = 0, dy = 0, scaleY = scale) {
  const p = points.map(([x, y]) => [x * scale + dx, y * scaleY + dy]);
  const n = p.length;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + 'Z';
}

const RINGS = [0.945, 0.875, 0.805, 0.73, 0.65, 0.56];
const CORE = RINGS.length - 1;

type Props = {
  meat: Meat;
  /** Core temperature the slice shows, Celsius. */
  core: number;
  text: string;
  width: number;
  faded?: boolean;
  /** Colour of the number when faded, for the ground it stands on. */
  fadedInk?: string;
  accessibilityLabel: string;
};

export const SLICE_RATIO = 300 / 390;

export const Slice = memo(function Slice({ meat, core, text, width, faded, fadedInk = color.cream, accessibilityLabel }: Props) {
  const paths = useMemo(() => {
    const [dx, dy, s] = meat.fat;
    return { fat: outline(meat.shape, s, dx, dy), crust: outline(meat.shape, 1), rings: RINGS.map((r) => outline(meat.shape, r)) };
  }, [meat]);
  // The middle ring is measured. The outer ones illustrate that the edge is always further along.
  const edge = Math.max(core, 80);
  const rings = RINGS.map((_, i) => rampColor(meat.ramp, core + (edge - core) * (1 - i / CORE) ** 1.6));
  return (
    <View style={{ width, height: width * SLICE_RATIO }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width="100%" height="100%" viewBox="-195 -150 390 300" opacity={faded ? 0.35 : 1}>
        <Path d={paths.fat} fill={color.cream} />
        <Path d={paths.crust} fill={meat.crust} />
        {paths.rings.map((d, i) => <Path key={i} d={d} fill={rings[i]} />)}
        <G fill="none" stroke={meat.lineColor} strokeWidth={4} strokeLinecap="round" opacity={0.6}><Path d={meat.lines} /></G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[type.hero, { fontSize: (132 * width) / 390, lineHeight: (140 * width) / 390, color: faded ? fadedInk : inkOn(rings[CORE]) }, styles.number]} maxFontSizeMultiplier={1}>
          {text}
        </Text>
      </View>
    </View>
  );
});

/** Heat stepping outward from the slice while the app is looking. Stands still when animations are off. */
export function Searching({ meat, width, active, reach = 1.6, children }: { meat: Meat; width: number; active: boolean; reach?: number; children: ReactNode }) {
  const wave = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let gone = false;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (gone || still || !active) return;
      loop = Animated.loop(Animated.timing(wave, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }));
      wave.setValue(0);
      loop.start();
    });
    return () => { gone = true; loop?.stop(); wave.setValue(0.45); };
  }, [active, wave]);
  const d = useMemo(() => outline(meat.shape, 1), [meat]);
  const ring = (to: number, fill: string) => (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: wave.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 0.9, 0] }), transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [1, to] }) }] }]}>
      <Svg width="100%" height="100%" viewBox="-195 -150 390 300"><Path d={d} fill={fill} /></Svg>
    </Animated.View>
  );
  return (
    <View style={{ width, height: width * SLICE_RATIO }}>
      {active ? <>{ring(reach, rampColor(heatRamp, 80))}{ring(1 + (reach - 1) * 0.53, rampColor(heatRamp, 180))}</> : null}
      {children}
    </View>
  );
}

/** The air around the meat, in two steps that follow its outline. Both end just under the slice, so no words straddle an edge. */
export function HeatField({ meat, outside, width, slice, centerY, height }: { meat: Meat; outside: number | null; width: number; slice: number; centerY: number; height: number }) {
  const u = width / 390;
  const k = slice / width;
  const lowest = Math.max(...meat.shape.map((p) => p[1]));
  const near = rampColor(heatRamp, outside ?? 25);
  const far = rampColor(heatRamp, 25 + ((outside ?? 25) - 25) * 0.62);
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height} viewBox={`-195 ${-centerY / u} 390 ${height / u}`} pointerEvents="none">
      <Path d={`M-210 ${-centerY / u - 10}H210V0H-210Z`} fill={far} />
      <Path d={outline(meat.shape, 1.72, 0, (1.2 - 1.72) * lowest * k + 18 * k, 1.72 * k)} fill={far} />
      <Path d={outline(meat.shape, 1.36 * k, 0, 0, 1.2 * k)} fill={near} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  number: { paddingLeft: '7%', includeFontPadding: false },
});
