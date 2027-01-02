import Thermo, { AlarmProblem, ThermoState } from '../modules/thermo-link/src/ThermoLinkModule';
import { Notice } from './ui';

const alarmText: Record<AlarmProblem, [string, string]> = {
  notifications: ['Notifications are off', 'Turn on'],
  volume: ['Alarm volume is at zero', 'Turn up'],
  silence: ['Total silence mutes the alarm', 'Change'],
  channel: ['Alarm notifications are turned down', 'Turn up'],
  fullScreen: ["Alarm can't fill the lock screen", 'Allow'],
  battery: ['Battery saving can stop the alarm', 'Turn off'],
};

/** The single most important problem right now, or nothing. */
export function TopNotice({ state, problems }: { state: ThermoState; problems: AlarmProblem[] }) {
  if (state.link === 'bluetooth_off') return <Notice action="Turn on" onPress={() => Thermo.fix('bluetooth')}>Bluetooth is off</Notice>;
  if (state.link === 'needsPermission') return <Notice action="Allow" onPress={() => Thermo.fix('permission')}>Bluetooth is not allowed</Notice>;
  if (state.offSoon != null && state.cook && state.cook.phase !== 'done') return <Notice>{state.offSoon > 0 ? `Turns off in ${state.offSoon} min. Shake the handle.` : 'Turning off. Shake the handle.'}</Notice>;
  if (problems.length) {
    const [text, action] = alarmText[problems[0]];
    return <Notice action={action} onPress={() => Thermo.fix(problems[0])}>{text}</Notice>;
  }
  return null;
}
