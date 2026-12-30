import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, withTiming } from 'react-native-reanimated';
import { type } from '../theme';
import { roll } from './motion';

const RECOLOR = { transitionProperty: 'color', transitionDuration: 300, transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1) } as const;

/** Each digit that changes rolls the way the temperature went: up when it rose, down when it fell. */
const enter = (from: number) => () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: from }] },
    animations: { opacity: withTiming(1, roll.timing), transform: [{ translateY: withTiming(0, roll.timing) }] },
  };
};
const leave = (to: number) => () => {
  'worklet';
  return {
    initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
    animations: { opacity: withTiming(0, roll.fade), transform: [{ translateY: withTiming(to, roll.timing) }] },
  };
};
const [UP_IN, DOWN_IN, UP_OUT, DOWN_OUT] = [enter(roll.distance), enter(-roll.distance), leave(-roll.distance), leave(roll.distance)];

type Props = { text: string; /** What the text says, to know whether it rose. */ value: number; tint: string; /** Swap digits without rolling. */ still: boolean };

export function Rolling({ text, value, tint, still }: Props) {
  const last = useRef({ value, rising: true });
  if (last.current.value !== value) last.current = { value, rising: value > last.current.value };
  const { rising } = last.current;
  const chars = [...text];
  return (
    <View style={styles.row}>
      {chars.map((c, i) => (
        // Counted from the right, so the ones stay the ones when a hundred appears.
        <View key={chars.length - i}>
          <Animated.Text key={c} allowFontScaling={false} entering={still ? undefined : rising ? UP_IN : DOWN_IN} exiting={still ? undefined : rising ? UP_OUT : DOWN_OUT} style={[type.hero, styles.digit, RECOLOR, { color: tint }]}>
            {c}
          </Animated.Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  digit: { includeFontPadding: false },
});
