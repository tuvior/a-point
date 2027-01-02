import { NativeModule, requireNativeModule } from 'expo';

export type Link =
  | 'needsPermission' | 'bluetooth_off' | 'idle' | 'searching' | 'connecting' | 'connected' | 'reconnecting';

export type Phase = 'cooking' | 'ringing' | 'resting' | 'done';

/** Temperatures are always Celsius here. Durations are milliseconds. */
export type ThermoState = {
  link: Link;
  device: string | null;
  found: { address: string; name: string; rssi: number }[];
  fahrenheit: boolean;
  /** Ring before the target, so the meat reaches it while resting. */
  early: boolean;
  core: number | null;
  outside: number | null;
  /** True when `core` is too old to be shown as the current temperature. */
  stale: boolean;
  quietFor: number | null;
  probe: 'none' | 'connected' | 'unreachable' | null;
  probeBattery: number | null;
  charging: boolean;
  baseBattery: number | null;
  /** Minutes until the thermometer switches itself off, once that is close. */
  offSoon: number | null;
  /** It has switched itself off. */
  off: boolean;
  /** When this state was made, in milliseconds since 1970. */
  now: number;
  cook: null | {
    meat: string;
    label: string;
    target: number;
    phase: Phase;
    elapsed: number;
    eta: 'measuring' | 'steady' | 'reached' | 'ready';
    remaining: number | null;
    /** The range `remaining` will most likely fall in. */
    soonest: number | null;
    latest: number | null;
    /** Where the alarm rings: the target, or less when the meat will climb there by itself. */
    takeOutAt: number;
    /** How many degrees the centre would still climb if the meat came out now. Null when unknown. */
    rise: number | null;
    /** Where it peaked, if it came out too soon. */
    fellShortAt: number | null;
    /** [minutes, degrees, minutes, degrees, …] */
    curve: number[];
  };
};

export type AlarmProblem = 'notifications' | 'volume' | 'silence' | 'channel' | 'fullScreen' | 'battery';

declare class ThermoLinkModule extends NativeModule<{ onState: (state: ThermoState) => void }> {
  connect(): void;
  pick(address: string): void;
  forget(): void;
  startCook(meat: string, label: string, target: number): void;
  changeTarget(label: string, target: number): void;
  silence(): void;
  stopCook(): void;
  setFahrenheit(on: boolean): void;
  setEarly(on: boolean): void;
  alarmProblems(): AlarmProblem[];
  fix(problem: AlarmProblem | 'bluetooth' | 'permission'): void;
}

export default requireNativeModule<ThermoLinkModule>('ThermoLink');
