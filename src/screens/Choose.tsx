import { useState } from 'react';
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

/** Picks a meat and a target. The slice shows the result. Also used to change the target mid-cook. */
export function Choose({ state, problems, onSettings, onClose }: Props) {
  const cook = state.cook;
  const [meat, setMeat] = useState<Meat>(() => meatById(cook?.meat ?? 'beef'));
  const [target, setTarget] = useState(cook?.target ?? meat.start);
  const name = doneness(meat, target);
  const label = `${meat.name}, ${name.toLowerCase()}`;
  const live = !state.stale && state.core != null;
  const f = state.fahrenheit;

  return (
    <Stage state={state} meat={meat} core={target} text={deg(target, f)} onSettings={onSettings}
      sliceLabel={`Target, ${label} at ${deg(target, f)}`}
      above={cook ? null : <MeatChips meat={meat} onMeat={(m) => { setMeat(m); setTarget(m.start); }} />}>
      <TopNotice state={state} problems={problems} />
      <View style={styles.name}>
        <Text style={[type.title, styles.title]}>Target: {name.toLowerCase()}</Text>
        {live ? (
          <View style={styles.inside} accessible accessibilityLabel={`Inside now ${deg(state.core!, f)}`}>
            <Text style={type.body}>Inside now</Text>
            <Text style={type.outside}>{deg(state.core!, f)}</Text>
          </View>
        ) : null}
      </View>
      <TargetPicker meat={meat} target={target} fahrenheit={f} onTarget={setTarget} />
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
  inside: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', gap: 12 },
});
