import { ReactNode, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deg } from './format';
import type { Meat } from './meats';
import { PLATE } from './slice/look';
import { usePlateScroll, useSlice } from './slice/Plate';
import { Rise } from './Rise';
import { color, gutter, type } from './theme';
import { Battery, IconButton, Text } from './ui';
import type { ThermoState } from '../modules/thermo-link/src/ThermoLinkModule';

type Props = {
  state: ThermoState;
  meat: Meat;
  core: number;
  text: string;
  faded?: boolean;
  sliceLabel: string;
  onSettings: () => void;
  above?: ReactNode;
  children: ReactNode;
};

const SLICE_RATIO = PLATE.height / PLATE.width;
const UNDER_SLICE = 24;
const BOTTOM = 20;

/** The shared frame: outside temperature in the heat field, room for the slice in the middle, the rest below. The slice takes the height the rest leaves. */
export function Stage({ state, meat, core, text, faded, sliceLabel, onSettings, above, children }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [screen, setScreen] = useState(0);
  const [sliceTop, setSliceTop] = useState(0);
  const [below, setBelow] = useState(0);
  const measured = screen > 0 && sliceTop > 0 && below > 0;
  const largest = Math.min(width, (height * 0.38) / SLICE_RATIO);
  const room = (screen - sliceTop - UNDER_SLICE - below - insets.bottom - BOTTOM) / SLICE_RATIO;
  const sliceWidth = measured ? Math.max(largest * 0.6, Math.min(largest, room)) : largest;
  const blocked = state.link === 'bluetooth_off' || state.link === 'needsPermission';
  // Mid-cook the headline names the state, and the last outside temperature stays, faded.
  const missing = state.stale && !state.cook;
  const looking = missing && !blocked;
  const sliceHeight = sliceWidth * SLICE_RATIO;
  useSlice(measured ? { meat, core, text, faded, y: sliceTop + sliceHeight / 2, width: sliceWidth, outside: state.stale ? null : state.outside, searching: looking ? 1.2 : undefined } : null);

  // The slice lies behind this screen and has to scroll along.
  const scroll = usePlateScroll();
  const onScroll = useAnimatedScrollHandler((e) => { scroll.set(e.contentOffset.y); });
  useEffect(() => () => scroll.set(0), [scroll]);
  return (
    <Animated.ScrollView onScroll={onScroll} style={styles.screen} onLayout={(e) => setScreen(e.nativeEvent.layout.height)} contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + BOTTOM }]} showsVerticalScrollIndicator={false} bounces={false} overScrollMode="never">
      <View style={styles.header}>
        <View style={styles.corner}>
          {missing ? blocked ? null : (
            <View accessible accessibilityLiveRegion="polite">
              <Text style={type.title}>{state.link === 'connected' && state.quietFor != null ? 'No reading' : 'Connecting'}</Text>
              {state.link === 'connected' ? null : <Text style={[type.body, styles.soft]}>Shake the handle</Text>}
            </View>
          ) : state.outside == null ? null : (
            <View style={state.stale && styles.old} accessible accessibilityLabel={`${state.stale ? 'Last outside reading' : 'Outside'} ${deg(state.outside, state.fahrenheit)}`}>
              <Text style={type.body}>Outside</Text>
              <Text style={type.outside}>{deg(state.outside, state.fahrenheit)}</Text>
            </View>
          )}
        </View>
        <View style={styles.tools}>
          {state.probeBattery != null && !state.stale ? (
            <View style={styles.battery} accessible accessibilityLabel={`Battery ${state.probeBattery} percent${state.charging ? ', charging' : ''}`}>
              <Battery percent={state.probeBattery} charging={state.charging} />
              <Text style={type.label}>{state.probeBattery}%</Text>
            </View>
          ) : null}
          <IconButton icon="settings" label="Settings" onPress={onSettings} />
        </View>
      </View>
      {above ? <Rise>{above}</Rise> : null}
      <View style={{ height: sliceHeight }} onLayout={(e) => setSliceTop(e.nativeEvent.layout.y)} accessible accessibilityRole="image" accessibilityLabel={sliceLabel} />
      <View style={styles.below}>
        <Rise style={styles.stack} onLayout={(e) => setBelow(e.nativeEvent.layout.height)}>{children}</Rise>
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: gutter, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  corner: { flex: 1, minHeight: 71 },
  soft: { color: color.soft },
  old: { opacity: 0.5 },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 12, marginRight: -12 },
  battery: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  below: { flexGrow: 1, justifyContent: 'flex-end', marginTop: UNDER_SLICE - 12 },
  stack: { gap: 16 },
});
