import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Choose } from './src/screens/Choose';
import { Cooking } from './src/screens/Cooking';
import { Find } from './src/screens/Find';
import { Ready } from './src/screens/Ready';
import { Settings } from './src/screens/Settings';
import { PlateProvider } from './src/slice/Plate';
import { color } from './src/theme';
import { useAlarmProblems, useThermo } from './src/useThermo';

function Root() {
  const state = useThermo();
  const problems = useAlarmProblems();
  const [settings, setSettings] = useState(false);
  const [changing, setChanging] = useState(false);
  const ringing = state?.cook?.phase === 'ringing';

  const cooking = state?.cook != null;

  useEffect(() => { if (ringing) { setSettings(false); setChanging(false); } }, [ringing]);
  useEffect(() => { if (!cooking) setChanging(false); }, [cooking]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (settings) setSettings(false);
      else if (changing) setChanging(false);
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [settings, changing]);

  if (!state) return null;
  if (ringing) return <Ready state={state} />;
  const shared = { state, problems, onSettings: () => setSettings(true) };
  const screen = state.cook
    ? changing ? <Choose key="change" {...shared} onClose={() => setChanging(false)} /> : <Cooking {...shared} onChange={() => setChanging(true)} />
    : state.device ? <Choose key="new" {...shared} /> : <Find state={state} />;
  // The screen stays mounted under the settings, so a half-made choice survives.
  return (
    <>
      <View style={styles.fill} importantForAccessibility={settings ? 'no-hide-descendants' : 'auto'}>{screen}</View>
      {settings ? <View style={StyleSheet.absoluteFill}><Settings state={state} onClose={() => setSettings(false)} /></View> : null}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={[styles.fill, { backgroundColor: color.ground }]}><PlateProvider><Root /></PlateProvider></View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
