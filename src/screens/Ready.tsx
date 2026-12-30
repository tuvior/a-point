import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Thermo, { ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { ago, deg, exactly } from '../format';
import { meatById } from '../meats';
import { PLATE } from '../slice/look';
import { useSlice } from '../slice/Plate';
import { Rise } from '../Rise';
import { color, gutter, type } from '../theme';
import { Button, Text } from '../ui';

/** The alarm is ringing. Blush floods the screen from the core, so it reads from across the kitchen. */
export function Ready({ state }: { state: ThermoState }) {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cook = state.cook!;
  const core = state.core;
  const live = core != null && !state.stale;
  const f = state.fahrenheit;
  const climbs = cook.takeOutAt < cook.target && (!live || core < cook.target);
  const message = climbs ? `Resting takes it to about ${deg(cook.target, f)}`
    : live && core >= cook.target + 1 ? `Past ${deg(cook.target, f)}` : cook.label;
  const foot = core == null ? 'No reading' : !live ? `Last reading ${ago(state.quietFor ?? 0)} ago`
    : climbs ? 'Leave the probe in' : `Cooked for ${exactly(cook.elapsed)}`;
  const size = Math.min(width, height * 0.5);
  const [y, setY] = useState(0);
  useSlice(y ? { meat: meatById(cook.meat), core: core ?? cook.takeOutAt, text: core == null ? '' : deg(core, f), faded: !live && core != null, y, width: size, outside: state.stale ? null : state.outside, ringing: true } : null);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style="dark" />
      <View accessibilityLiveRegion="assertive">
        <Rise after={460}>
          <Text style={[type.display, styles.ink]} maxFontSizeMultiplier={1.2}>Take it out</Text>
          <Text style={[type.title, styles.ink]}>{message}</Text>
        </Rise>
      </View>
      <View style={{ height: (size * PLATE.height) / PLATE.width }} onLayout={(e) => setY(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)} accessible accessibilityRole="image" accessibilityLabel={live ? `Inside ${deg(core, f)}` : 'No current reading'} />
      <View style={styles.foot}>
        <Text style={[type.body, styles.ink]}>{foot}</Text>
        <Button title="Stop alarm" kind="dark" onPress={() => Thermo.silence()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: gutter, justifyContent: 'space-between' },
  ink: { color: color.ground },
  foot: { gap: 16 },
});
