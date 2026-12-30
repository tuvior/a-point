import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Thermo, { ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { meats } from '../meats';
import { Searching, Slice } from '../Slice';
import { color, gutter, type } from '../theme';
import { Button, Notice, Text } from '../ui';
import { askPermission } from '../useThermo';

/** First run only: from nothing to a connected thermometer. */
export function Find({ state }: { state: ThermoState }) {
  const insets = useSafeAreaInsets();
  const [refused, setRefused] = useState(false);
  const searching = state.link === 'searching';
  const only = state.found.length === 1 ? state.found[0].address : null;

  // With a single thermometer around there is nothing to choose. Wait a moment in case a second appears.
  useEffect(() => {
    if (!only) return;
    const t = setTimeout(() => Thermo.pick(only), 2500);
    return () => clearTimeout(t);
  }, [only]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.slice}><Searching meat={meats[0]} width={300} active={searching && !state.found.length}><Slice meat={meats[0]} core={54} text="" width={300} accessibilityLabel="A slice of beef" /></Searching></View>
      <View style={styles.body}>
        {state.link === 'needsPermission' ? (
          <>
            <Text style={type.headline}>Connect your thermometer</Text>
            {refused ? <Notice action="Settings" onPress={() => Thermo.fix('permission')}>Allow nearby devices in Android settings</Notice> : null}
            <Button title="Find thermometer" onPress={async () => setRefused(!(await askPermission()))} />
          </>
        ) : state.link === 'bluetooth_off' ? (
          <>
            <Text style={type.headline}>Bluetooth is off</Text>
            <Button title="Turn on Bluetooth" onPress={() => Thermo.fix('bluetooth')} />
          </>
        ) : (
          <>
            <Text style={type.headline} accessibilityLiveRegion="polite">{!state.found.length ? 'Searching' : only ? 'Found it' : 'Pick your thermometer'}</Text>
            {state.found.length ? state.found.map((d) => (
              <Pressable key={d.address} onPress={() => Thermo.pick(d.address)} accessibilityRole="button" style={styles.device} android_ripple={{ color: '#FBEDE833' }}>
                <Text style={type.label}>{d.name}</Text>
                {only ? null : <Text style={[type.small, styles.soft]}>{d.rssi > -65 ? 'Very close' : d.rssi > -85 ? 'Nearby' : 'Far away'}</Text>}
              </Pressable>
            )) : (
              <Text style={[type.body, styles.soft, styles.under]}>Move the probe to turn it on</Text>
            )}
          </>
        )}
        <Button title="Demo" kind="outline" onPress={() => Thermo.startDemo()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  content: { flexGrow: 1, paddingHorizontal: gutter, justifyContent: 'space-between', gap: 24 },
  slice: { flex: 1, minHeight: 330, alignItems: 'center', justifyContent: 'center', marginHorizontal: -gutter },
  body: { gap: 16 },
  soft: { color: color.soft },
  under: { marginTop: -12 },
  device: { minHeight: 64, borderRadius: 18, borderWidth: 2, borderColor: color.line, paddingHorizontal: 18, justifyContent: 'center', overflow: 'hidden' },
});
