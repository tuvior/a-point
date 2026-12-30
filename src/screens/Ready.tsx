import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Thermo, { ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { ago, deg, exactly } from '../format';
import { meatById } from '../meats';
import { Slice } from '../Slice';
import { color, gutter, type } from '../theme';
import { Button, Text } from '../ui';

/** The alarm is ringing. The screen turns inside out so it reads from across the kitchen. */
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
  const beat = useRef(new Animated.Value(0)).current;
  const [still, setStill] = useState(true);

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill); }, []);
  useEffect(() => {
    if (still) return;
    const ease = Easing.bezier(0.16, 1, 0.3, 1);
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(beat, { toValue: 1, duration: 260, easing: ease, useNativeDriver: true }),
      Animated.timing(beat, { toValue: 0, duration: 900, easing: ease, useNativeDriver: true }),
      Animated.delay(500),
    ]));
    loop.start();
    return () => loop.stop();
  }, [still, beat]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style="dark" />
      <View accessibilityLiveRegion="assertive">
        <Text style={[type.display, styles.ink]} maxFontSizeMultiplier={1.2}>Take it out</Text>
        <Text style={[type.title, styles.ink]}>{message}</Text>
      </View>
      <Animated.View style={[styles.slice, { transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }]}>
        <Slice meat={meatById(cook.meat)} core={core ?? cook.takeOutAt} text={core == null ? '' : deg(core, f)} faded={!live && core != null} fadedInk={color.ground} width={size} accessibilityLabel={live ? `Inside ${deg(core, f)}` : 'No current reading'} />
      </Animated.View>
      <View style={styles.foot}>
        <Text style={[type.body, styles.ink]}>{foot}</Text>
        <Button title="Stop alarm" kind="dark" onPress={() => Thermo.silence()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.blush, paddingHorizontal: gutter, justifyContent: 'space-between' },
  ink: { color: color.ground },
  slice: { alignItems: 'center', marginHorizontal: -gutter },
  foot: { gap: 16 },
});
