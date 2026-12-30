import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Thermo, { AlarmProblem, ThermoState } from '../../modules/thermo-link/src/ThermoLinkModule';
import { deg } from '../format';
import { doneness, Meat, meatById } from '../meats';
import { TopNotice } from '../Notices';
import { Stage } from '../Stage';
import { MeatChips, TargetPicker } from '../TargetPicker';
import { type } from '../theme';
import { Button, Text } from '../ui';

type Props = { state: ThermoState; problems: AlarmProblem[]; onSettings: () => void; onClose?: () => void };

/** How long the slice keeps showing a new target before it returns to the reading. */
const PREVIEW = 1200;

/** Picks a meat and a target. The slice shows the reading, and the target while it is being changed. Also used mid-cook. */
export function Choose({ state, problems, onSettings, onClose }: Props) {
  const cook = state.cook;
  const [meat, setMeat] = useState<Meat>(() => meatById(cook?.meat ?? 'beef'));
  const [target, setTarget] = useState(cook?.target ?? meat.start);
  const [preview, setPreview] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const choose = (celsius: number) => {
    setTarget(celsius);
    setPreview(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPreview(false), PREVIEW);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const name = doneness(meat, target);
  const label = `${meat.name}, ${name.toLowerCase()}`;
  const live = !state.stale && state.core != null;
  const f = state.fahrenheit;

  return (
    <Stage state={state} meat={meat} core={preview || !live ? target : state.core!} faded={!preview && !live} text={preview ? deg(target, f) : live ? deg(state.core!, f) : '–'} onSettings={onSettings}
      sliceLabel={live ? `Inside ${deg(state.core!, f)}` : 'No current reading'}
      above={cook ? null : <MeatChips meat={meat} onMeat={(m) => { setMeat(m); choose(m.start); }} />}>
      <TopNotice state={state} problems={problems} />
      <View style={styles.name}>
        <View style={styles.title} accessible accessibilityLabel={`Target: ${name.toLowerCase()}, ${deg(target, f)}`}>
          <Text style={type.body}>Target</Text>
          <Text style={type.title}>{name}</Text>
        </View>
        <Text style={type.outside} importantForAccessibility="no">{deg(target, f)}</Text>
      </View>
      <TargetPicker meat={meat} target={target} fahrenheit={f} onTarget={choose} />
      {cook ? (
        <View style={styles.row}>
          <Button title="Save target" grow onPress={() => { Thermo.changeTarget(label, target); onClose?.(); }} />
          <Button title="Cancel" kind="outline" onPress={() => onClose?.()} />
        </View>
      ) : (
        <Button title={live ? 'Start cooking' : state.link === 'connected' ? 'Waiting for the probe' : 'Connecting'} disabled={!live} onPress={() => Thermo.startCook(meat.id, label, target)} />
      )}
    </Stage>
  );
}

const styles = StyleSheet.create({
  name: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  title: { flex: 1 },
  row: { flexDirection: 'row', gap: 12 },
});
