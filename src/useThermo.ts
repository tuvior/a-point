import { useEffect, useState } from 'react';
import { AppState, Permission, PermissionsAndroid, Platform } from 'react-native';
import Thermo, { AlarmProblem, ThermoState } from '../modules/thermo-link/src/ThermoLinkModule';

export function useThermo() {
  const [state, setState] = useState<ThermoState | null>(null);
  useEffect(() => {
    const sub = Thermo.addListener('onState', setState);
    return () => sub.remove();
  }, []);
  return state;
}

/** Phone settings that could keep the alarm from being heard or seen. Rechecked while the app is open. */
export function useAlarmProblems() {
  const [problems, setProblems] = useState<AlarmProblem[]>([]);
  useEffect(() => {
    const check = () => {
      if (AppState.currentState !== 'active') return;
      const next = Thermo.alarmProblems();
      setProblems((old) => (old.join() === next.join() ? old : next));
    };
    check();
    const timer = setInterval(check, 4000);
    const sub = AppState.addEventListener('change', check);
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return problems;
}

/** Asks for everything at once. Returns false when Android will not ask again. */
export async function askPermission(): Promise<boolean> {
  const P = PermissionsAndroid.PERMISSIONS;
  const wanted: Permission[] = [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT];
  if (Number(Platform.Version) >= 33) wanted.push(P.POST_NOTIFICATIONS);
  const answers = await PermissionsAndroid.requestMultiple(wanted);
  Thermo.connect();
  return answers[P.BLUETOOTH_SCAN] !== 'never_ask_again' && answers[P.BLUETOOTH_CONNECT] !== 'never_ask_again';
}
