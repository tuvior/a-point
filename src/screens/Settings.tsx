import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Thermo, { ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { color, gutter, type } from '../theme';
import { Button, IconButton, Text } from '../ui';

const linkText: Record<ThermoState['link'], string> = {
  connected: 'connected', connecting: 'connecting', reconnecting: 'reconnecting', searching: 'searching',
  bluetooth_off: 'Bluetooth is off', needsPermission: 'Bluetooth is not allowed', idle: 'not connected',
};

function Choice({ title, options, value, onChange, note }: { title: string; options: string[]; value: number; onChange: (i: number) => void; note?: string }) {
  return (
    <View style={styles.group}>
      <Text style={type.label}>{title}</Text>
      <View style={styles.segments} accessibilityRole="radiogroup">
        {options.map((option, i) => (
          <Pressable key={option} onPress={() => onChange(i)} accessibilityRole="radio" accessibilityState={{ checked: i === value }}
            style={[styles.segment, i === value && styles.on]} android_ripple={{ color: '#FBEDE833' }}>
            <Text style={[type.label, i === value && { color: color.ground }]}>{option}</Text>
          </Pressable>
        ))}
      </View>
      {note ? <Text style={[type.body, styles.soft]}>{note}</Text> : null}
    </View>
  );
}

export function Settings({ state, onClose }: { state: ThermoState; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20, paddingHorizontal: gutter, gap: 36 }}>
      <View style={styles.header}>
        <IconButton icon="back" label="Back" onPress={onClose} />
        <Text style={type.title} accessibilityRole="header">Settings</Text>
      </View>
      <Choice title="Unit" options={['Celsius', 'Fahrenheit']} value={state.fahrenheit ? 1 : 0} onChange={(i) => Thermo.setFahrenheit(i === 1)} />
      <Choice title="Alarm" options={['Early', 'At the target']} value={state.early ? 0 : 1} onChange={(i) => Thermo.setEarly(i === 0)}
        note={state.early ? 'The meat reaches the target while resting' : undefined} />
      <View style={styles.group}>
        <Text style={type.label}>Thermometer</Text>
        <Text style={[type.body, styles.soft]}>
          {state.demo ? 'Demo' : `${state.device ?? 'None'}, ${linkText[state.link]}`}
          {state.probeBattery != null ? `\nProbe battery ${state.probeBattery}%` : ''}
          {state.baseBattery != null ? `\nBase battery ${state.baseBattery}%` : ''}
        </Text>
        {state.cook ? null : state.demo ? (
          <Button title="Leave demo" kind="outline" onPress={() => { Thermo.stopDemo(); onClose(); }} />
        ) : (
          <>
            <Button title="Change thermometer" kind="outline" onPress={() => { Thermo.forget(); onClose(); }} />
            <Button title="Demo" kind="outline" onPress={() => { Thermo.startDemo(); onClose(); }} />
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ground },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -12 },
  group: { gap: 12 },
  soft: { color: color.soft },
  segments: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 2, borderColor: color.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  on: { backgroundColor: color.cream, borderColor: color.cream },
});
