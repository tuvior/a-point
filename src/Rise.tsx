import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import Animated, { Easing, FadeInDown, useReducedMotion } from 'react-native-reanimated';

/** Words and controls of a new screen settle in from just below, while the slice travels. They can be pressed right away. */
export function Rise({ after = 0, children, ...view }: ViewProps & { after?: number; children: ReactNode }) {
  const still = useReducedMotion();
  const entering = still ? undefined : FadeInDown.duration(280).delay(after).easing(Easing.bezier(0.23, 1, 0.32, 1)).withInitialValues({ opacity: 0, transform: [{ translateY: 14 }] });
  return <Animated.View {...view} entering={entering}>{children}</Animated.View>;
}
