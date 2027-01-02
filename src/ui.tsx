import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as RNText, TextProps, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { color, ripple, type } from './theme';

export function Text(props: TextProps) {
  return <RNText maxFontSizeMultiplier={1.5} {...props} style={[styles.text, props.style]} />;
}

const icons = {
  settings: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M8 14.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
  back: 'M14.5 5l-7 7l7 7',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  warning: 'M12 4L21 19.5H3ZM12 10v4M12 16.9v.1',
} as const;

export function Icon({ name, size = 24, tint = color.cream }: { name: keyof typeof icons; size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={tint} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d={icons[name]} />
    </Svg>
  );
}

/** A battery filled to its charge, or with a bolt while it charges. */
export function Battery({ percent, charging }: { percent: number; charging: boolean }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={color.cream} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M2 6.5h17v11H2ZM22 11v2" />
      {charging
        ? <Path d="M11.8 8 7 12.7h2.9L9.2 16 14 11.3h-2.9Z" fill={color.cream} stroke="none" />
        : <Rect x={4.4} y={8.9} width={Math.max(1, (12.2 * percent) / 100)} height={6.2} fill={color.cream} stroke="none" />}
    </Svg>
  );
}

type ButtonProps = { title: string; onPress: () => void; kind?: 'solid' | 'outline' | 'dark'; disabled?: boolean; grow?: boolean };

export function Button({ title, onPress, kind = 'solid', disabled, grow }: ButtonProps) {
  const fg = kind === 'solid' ? color.ground : color.cream;
  const bg = kind === 'solid' ? color.cream : kind === 'dark' ? color.ground : 'transparent';
  return (
    <View style={[styles.clip, grow && styles.grow]}>
      <Pressable
        onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
        android_ripple={{ color: kind === 'solid' ? ripple.onCream : ripple.onDark }}
        style={[styles.button, { backgroundColor: disabled ? color.raised : bg }, kind === 'outline' && styles.outline]}>
        <Text style={[type.label, { color: disabled ? color.soft : fg, textAlign: 'center' }]}>{title}</Text>
      </Pressable>
    </View>
  );
}

export function IconButton({ icon, label, onPress, filled }: { icon: keyof typeof icons; label: string; onPress: () => void; filled?: boolean }) {
  return (
    <Pressable
      onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      android_ripple={{ color: ripple.icon, borderless: true, radius: 26 }}
      style={[styles.icon, filled && styles.filled]}>
      <Icon name={icon} />
    </Pressable>
  );
}

/** Something the cook should know, with the way out next to it. */
export function Notice({ children, action, onPress }: { children: ReactNode; action?: string; onPress?: () => void }) {
  return (
    <View style={styles.notice} accessibilityLiveRegion="polite">
      <Icon name="warning" tint={color.ground} />
      <Text style={[type.body, styles.noticeText]}>{children}</Text>
      {action && onPress ? (
        <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.noticeAction} android_ripple={{ color: ripple.onDark }}>
          <Text style={[type.label, { color: color.cream }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { color: color.cream },
  clip: { borderRadius: 18, overflow: 'hidden' },
  grow: { flex: 1 },
  button: { minHeight: 60, borderRadius: 18, paddingHorizontal: 22, paddingVertical: 12, justifyContent: 'center' },
  outline: { borderWidth: 2, borderColor: color.line },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  filled: { backgroundColor: color.raised, borderRadius: 16 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.blush, borderRadius: 18, paddingVertical: 10, paddingLeft: 14, paddingRight: 10 },
  noticeText: { color: color.ground, flex: 1 },
  noticeAction: { minHeight: 44, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: color.ground, overflow: 'hidden' },
});
