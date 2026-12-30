import { ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deg } from './format';
import type { Meat } from './meats';
import { HeatField, Slice, SLICE_RATIO } from './Slice';
import { color, gutter, type } from './theme';
import { Icon, IconButton, Text } from './ui';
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

/** The shared frame: outside temperature in the heat field, the slice in the middle, the rest below. */
export function Stage({ state, meat, core, text, faded, sliceLabel, onSettings, above, children }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const sliceWidth = Math.min(width, (height * 0.38) / SLICE_RATIO);
  const [sliceTop, setSliceTop] = useState(insets.top + 72);
  const outside = state.stale ? null : state.outside;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]} bounces={false} overScrollMode="never">
      <HeatField meat={meat} outside={outside} width={width} centerY={sliceTop + (sliceWidth * SLICE_RATIO) / 2} height={height} />
      <View style={styles.header}>
        <View accessible accessibilityLabel={outside == null ? 'No outside temperature' : `Outside ${deg(outside, state.fahrenheit)}`}>
          <Text style={type.body}>Outside</Text>
          <Text style={type.outside}>{outside == null ? '–' : deg(outside, state.fahrenheit)}</Text>
        </View>
        <View style={styles.tools}>
          {state.demo ? <Text style={[type.label, styles.demo]}>Demo</Text> : null}
          {state.probeBattery != null ? (
            <View style={styles.battery} accessible accessibilityLabel={`Probe battery ${state.probeBattery} percent`}>
              <Icon name="battery" size={22} />
              <Text style={type.label}>{state.probeBattery}%</Text>
            </View>
          ) : null}
          <IconButton icon="settings" label="Settings" onPress={onSettings} />
        </View>
      </View>
      {above}
      <View style={styles.slice} onLayout={(e) => setSliceTop(e.nativeEvent.layout.y)}>
        <Slice meat={meat} core={core} text={text} width={sliceWidth} faded={faded} accessibilityLabel={sliceLabel} />
      </View>
      <View style={styles.below}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  content: { flexGrow: 1, paddingHorizontal: gutter, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: 12, marginRight: -12 },
  battery: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  demo: { backgroundColor: color.cream, color: color.ground, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  slice: { alignItems: 'center', marginHorizontal: -gutter },
  below: { flex: 1, gap: 16, justifyContent: 'flex-end' },
});
