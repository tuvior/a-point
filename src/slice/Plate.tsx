import { Canvas, createPicture, Picture } from '@shopify/react-native-skia';
import { createContext, ReactNode, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation, SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { Meat, meats } from '../meats';
import { inkOn, rampColor } from '../ramp';
import { color } from '../theme';
import { draw } from './draw';
import { FADED, PLATE, PULSE, SEARCH } from './look';
import * as motion from './motion';
import { Rolling } from './Rolling';

/** What the slice shows, and where a screen wants it. */
export type Scene = {
  meat: Meat;
  /** Core temperature the slice shows, Celsius. */
  core: number;
  text: string;
  /** Centre of the slice from the top of the screen, and its width. */
  y: number;
  width: number;
  /** The reading is old. */
  faded?: boolean;
  /** Outside temperature for the heat field, null when unknown. Left out on screens without the field. */
  outside?: number | null;
  /** Heat steps outward this far while the app is looking. */
  searching?: number;
  /** The alarm: blush floods out of the core and the slice pulses. */
  ringing?: boolean;
};

type Stagehand = { show: (scene: Scene) => void; scroll: SharedValue<number> };
const PlateContext = createContext<Stagehand | null>(null);

/** The current scene, when its core last changed, and whether a finger on the slider is changing it. */
type Shown = { scene: Scene; changedAt: number; held: boolean };

/** A slice of just this meat. */
const only = (index: number) => meats.map((_, i) => (i === index ? 1 : 0));

const same = (a: Scene, b: Scene) => (Object.keys({ ...a, ...b }) as (keyof Scene)[]).every((k) => a[k] === b[k]);

/** One slice for the whole app. It stays while screens come and go, and flows to wherever the current one puts it. */
export function PlateProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const scroll = useSharedValue(0);
  const hand = useMemo<Stagehand>(() => ({
    show: (scene) => {
      const now = Date.now();
      setShown((old) => {
        if (!old) return { scene, changedAt: 0, held: false };
        if (same(old.scene, scene)) return old;
        if (old.scene.core === scene.core) return { ...old, scene };
        return { scene, changedAt: now, held: now - old.changedAt < motion.drag.within };
      });
    },
    scroll,
  }), [scroll]);
  return (
    <PlateContext.Provider value={hand}>
      {shown ? <Plate scene={shown.scene} held={shown.held} scroll={scroll} /> : null}
      {children}
    </PlateContext.Provider>
  );
}

export const usePlateScroll = () => useContext(PlateContext)!.scroll;

/** Puts the slice on the current screen. Pass null until the screen knows where. */
export function useSlice(scene: Scene | null) {
  const { show } = useContext(PlateContext)!;
  useLayoutEffect(() => { if (scene) show(scene); });
}

function Plate({ scene, held, scroll }: { scene: Scene; held: boolean; scroll: SharedValue<number> }) {
  const { width: W, height: H } = useWindowDimensions();
  const still = useReducedMotion();
  const { meat, core, text, faded = false, searching, ringing = false } = scene;
  const index = meats.indexOf(meat);
  const field = scene.outside !== undefined;
  const outside = scene.outside ?? 25;

  const y = useSharedValue(scene.y);
  const width = useSharedValue(scene.width);
  const crust = useSharedValue(only(index));
  const middle = useSharedValue(only(index));
  const inside = useSharedValue(core);
  const heat = useSharedValue(outside);
  const air = useSharedValue(field ? 1 : 0);
  const solid = useSharedValue(faded ? FADED : 1);
  const search = useSharedValue(0);
  const wave = useSharedValue<number>(SEARCH.still);
  const reach = useSharedValue(searching ?? 1.2);
  const flood = useSharedValue(ringing ? 1 : 0);
  const beat = useSharedValue(1);

  useEffect(() => {
    y.set(withSpring(scene.y, motion.travel));
    width.set(withSpring(scene.width, motion.travel));
  }, [scene.y, scene.width, y, width]);

  useEffect(() => {
    crust.set(withSpring(only(index), motion.reshape.crust));
    middle.set(withSpring(only(index), motion.reshape.core));
  }, [index, crust, middle]);

  // A finger on the slider sends a stream of changes. The slice follows it closely instead of easing into each one.
  useEffect(() => { inside.set(withTiming(core, held ? motion.drag : motion.cook)); }, [core, held, inside]);
  useEffect(() => { heat.set(withTiming(outside, motion.heat)); }, [outside, heat]);
  useEffect(() => { air.set(withTiming(field ? 1 : 0, motion.air)); }, [field, air]);
  useEffect(() => { solid.set(withTiming(faded ? FADED : 1, motion.fade)); }, [faded, solid]);

  useEffect(() => {
    search.set(withTiming(searching ? 1 : 0, motion.fade));
    if (!searching) return;
    reach.set(searching);
    if (still) return wave.set(SEARCH.still);
    wave.set(0);
    wave.set(withRepeat(withTiming(1, motion.wave), -1));
    return () => cancelAnimation(wave);
  }, [searching, still, search, reach, wave]);

  useEffect(() => {
    flood.set(ringing ? withTiming(1, motion.flood) : withTiming(0, motion.drain));
    if (!ringing || still) return beat.set(withTiming(1, motion.pulse.stop));
    beat.set(withDelay(motion.flood.duration, withRepeat(withSequence(
      withTiming(PULSE, motion.pulse.up),
      withTiming(1, motion.pulse.down),
      withDelay(motion.pulse.pause, withTiming(1, { duration: 0 })),
    ), -1)));
  }, [ringing, still, flood, beat]);

  const picture = useDerivedValue(() => createPicture((canvas) => draw(canvas, {
    screen: { width: W, height: H }, y: y.get() - scroll.get(), width: width.get(), crust: crust.get(), core: middle.get(),
    inside: inside.get(), outside: heat.get(), air: air.get(), solid: solid.get(),
    search: search.get(), wave: wave.get(), reach: reach.get(), flood: flood.get(),
  }), { width: W, height: H }));

  // The pulse scales the finished picture around the slice, which is much cheaper than drawing it again.
  const pulse = useAnimatedStyle(() => ({
    transform: [{ translateY: (y.get() - scroll.get() - H / 2) * (1 - beat.get()) }, { scale: beat.get() }],
  }));
  const number = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() - scroll.get() - PLATE.height / 2 }, { scale: (width.get() / PLATE.width) * beat.get() }],
  }));
  const tint = faded ? (ringing ? color.ground : color.cream) : inkOn(rampColor(meat.ramp, core));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, pulse]}>
        <Canvas style={StyleSheet.absoluteFill}><Picture picture={picture} /></Canvas>
      </Animated.View>
      <Animated.View style={[styles.number, { left: (W - PLATE.width) / 2 }, number]}>
        <Rolling text={text} value={core} tint={tint} still={held || still} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  number: { position: 'absolute', top: 0, width: PLATE.width, height: PLATE.height, alignItems: 'center', justifyContent: 'center', paddingLeft: '7%' },
});
