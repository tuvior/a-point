import { Alert, StyleSheet, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import Thermo, { AlarmProblem, ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { Curve } from '../Curve';
import { ago, clock, deg, exactly, timeLeft } from '../format';
import { meatById } from '../meats';
import { TopNotice } from '../Notices';
import { Stage } from '../Stage';
import { color, type } from '../theme';
import { Button, Text } from '../ui';

type Props = { state: ThermoState; problems: AlarmProblem[]; onSettings: () => void; onChange: () => void };

export function Cooking({ state, problems, onSettings, onChange }: Props) {
  useKeepAwake();
  const cook = state.cook!;
  const f = state.fahrenheit;
  const done = cook.phase === 'done';

  // After a restart the curve still knows the last reading.
  const core = state.core ?? cook.curve.at(-1) ?? null;
  const resting = cook.phase === 'resting';
  const at = (ms: number) => clock(new Date(Date.now() + ms));

  const [headline, detail] = done ? ['Ready to eat', `Cooked for ${exactly(cook.elapsed)}`]
    : state.off ? ['Thermometer is off', 'Shake the handle to turn it on']
    : state.stale ? [
      state.link !== 'connected' ? 'Reconnecting' : state.probe === 'unreachable' ? 'Probe out of range' : 'No reading',
      state.core != null && state.quietFor != null ? `Last reading ${ago(state.quietFor)} ago` : null]
    : resting ? ['Resting', `Climbing to ${deg(cook.target, f)}`]
    : cook.fellShortAt != null && cook.eta !== 'ready' ? ['Put it back in', `It stopped at ${deg(cook.fellShortAt, f)}`]
    : cook.eta === 'ready' && cook.remaining != null
      ? [timeLeft(cook.remaining, cook.soonest!, cook.latest!), `Take out at ${deg(cook.takeOutAt, f)}, around ${at(cook.remaining)}`]
    : cook.eta === 'steady' ? ['Not getting hotter', null]
    : cook.eta === 'reached' ? ['Almost there', null]
    : ['Estimating time', null];

  const stop = () => {
    if (done) return Thermo.stopCook();
    Alert.alert('Stop this cook?', undefined, [
      { text: 'Keep cooking', style: 'cancel' },
      { text: 'Stop', style: 'destructive', onPress: () => Thermo.stopCook() },
    ]);
  };

  return (
    <Stage state={state} meat={meatById(cook.meat)} core={core ?? cook.target} faded={state.stale && core != null} onSettings={onSettings}
      text={core == null ? '' : deg(core, f)}
      sliceLabel={state.stale || state.core == null ? 'No current reading' : `Inside ${deg(state.core, f)}`}>
      <TopNotice state={state} problems={problems} />
      <View style={styles.words}>
        <Text style={type.headline}>{headline}</Text>
        {detail ? <Text style={[type.body, styles.soft]}>{detail}</Text> : null}
      </View>
      <Curve cook={cook} fahrenheit={f} stale={state.stale} />
      <View style={styles.row}>
        <Button title={done ? 'Finish' : 'Change target'} grow onPress={done ? stop : onChange} />
        <Button title={done ? 'Cook longer' : resting ? 'Finish' : 'Stop'} kind="outline" onPress={done ? onChange : stop} />
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  words: { gap: 4 },
  soft: { color: color.soft },
  row: { flexDirection: 'row', gap: 12 },
});
