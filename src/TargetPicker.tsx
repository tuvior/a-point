import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { deg } from './format';
import { doneness, Meat, meats } from './meats';
import { rampColor } from './ramp';
import { color, gutter, type } from './theme';
import { IconButton, Text } from './ui';

type Props = { meat: Meat; target: number; fahrenheit: boolean; onMeat: (m: Meat) => void; onTarget: (celsius: number) => void };

export function MeatChips({ meat, onMeat }: Pick<Props, 'meat' | 'onMeat'>) {
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const spots = useRef<Record<string, { x: number; width: number }>>({});
  const { width, fontScale } = useWindowDimensions();
  useEffect(() => {
    const spot = spots.current[meat.id];
    if (spot) row.current?.scrollTo({ x: spot.x + spot.width / 2 - width / 2 });
  }, [meat.id, width]);
  return (
    <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.bleed} accessibilityRole="radiogroup">
      {meats.map((m) => {
        const on = m.id === meat.id;
        return (
          <Pressable key={m.id} onLayout={(e) => { spots.current[m.id] = e.nativeEvent.layout; }} onPress={() => onMeat(m)} accessibilityRole="radio" accessibilityState={{ checked: on }}
            android_ripple={{ color: '#FBEDE833' }} style={[styles.chip, { paddingHorizontal: 16 / fontScale }, on && styles.chipOn]}>
            <Text style={[type.label, on && { color: color.ground }]}>{m.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const THUMB = 44;

export function TargetPicker({ meat, target, fahrenheit, onTarget }: Omit<Props, 'onMeat'>) {
  const [width, setWidth] = useState(0);
  const step = fahrenheit ? 5 / 9 : 1;
  const set = (c: number) => onTarget(Math.min(meat.max, Math.max(meat.min, c)));

  // The responder is created once, so it reads the current props from here.
  const live = useRef({ meat, width, set, target });
  live.current = { meat, width, set, target };
  const pan = useMemo(() => {
    const at = (x: number) => {
      const { meat: m, width: w, set: s } = live.current;
      s(m.min + ((x - THUMB / 2) / (w - THUMB)) * (m.max - m.min));
    };
    let from = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { from = e.nativeEvent.locationX; at(from); },
      onPanResponderMove: (_, g) => at(from + g.dx),
    });
  }, []);

  // Large text does not fit four in a row. Two and two reads better than three and one.
  const pairs = useWindowDimensions().fontScale > 1.1 && meat.stops.length === 4;
  const x = width ? ((target - meat.min) / (meat.max - meat.min)) * (width - THUMB) : 0;
  const stops = Array.from({ length: 9 }, (_, i) => i / 8);
  return (
    <View style={styles.picker}>
      <View style={styles.row}>
        <IconButton icon="minus" label="One degree less" filled onPress={() => set(target - step)} />
        <View
          {...pan.panHandlers} style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible accessibilityRole="adjustable" accessibilityLabel="Target temperature"
          accessibilityValue={{ text: `${deg(target, fahrenheit)}, ${doneness(meat, target)}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => set(target + (e.nativeEvent.actionName === 'increment' ? step : -step))}>
          <Svg width="100%" height={28} pointerEvents="none">
            <Defs>
              <LinearGradient id="r" x1="0" x2="1" y1="0" y2="0">
                {stops.map((s) => <Stop key={s} offset={s} stopColor={rampColor(meat.ramp, meat.min + s * (meat.max - meat.min))} />)}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={28} rx={14} fill="url(#r)" />
          </Svg>
          <View pointerEvents="none" style={[styles.thumb, { left: x }]} />
        </View>
        <IconButton icon="plus" label="One degree more" filled onPress={() => set(target + step)} />
      </View>
      <View style={styles.stops}>
        {meat.stops.map((s) => {
          const on = doneness(meat, target) === s.name;
          return (
            <Pressable key={s.name} onPress={() => set(s.at)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${s.name}, ${deg(s.at, fahrenheit)}`}
              android_ripple={{ color: '#FBEDE833' }} style={[styles.stop, pairs && styles.half, on && styles.stopOn]}>
              <Text style={[type.small, styles.stopText, { color: on ? color.ground : color.soft }]}>{s.name}</Text>
              <Text style={[type.label, styles.stopText, on && { color: color.ground }]}>{deg(s.at, fahrenheit)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -gutter, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: gutter },
  chip: { minHeight: 48, borderRadius: 14, backgroundColor: color.ground, justifyContent: 'center', overflow: 'hidden' },
  chipOn: { backgroundColor: color.cream },
  picker: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { flex: 1, height: 56, justifyContent: 'center' },
  thumb: { position: 'absolute', width: THUMB, height: 50, borderRadius: 16, backgroundColor: color.white, borderWidth: 6, borderColor: color.ground },
  stops: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stop: { flexGrow: 1, minHeight: 56, borderWidth: 2, borderColor: color.line, borderRadius: 14, paddingHorizontal: 6, paddingVertical: 5, justifyContent: 'center', overflow: 'hidden' },
  half: { flexBasis: '45%' },
  stopOn: { backgroundColor: color.cream, borderColor: color.cream },
  stopText: { textAlign: 'center' },
});
