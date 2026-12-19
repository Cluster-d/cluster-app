import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '../lib/haptics';
import { colors, fonts, radius } from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Show the label next to the icon instead of only to screen readers. */
  showLabel?: boolean;
  variant?: 'ghost' | 'surface' | 'primary' | 'danger';
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export default function IconButton({
  icon,
  label,
  onPress,
  showLabel = false,
  variant = 'surface',
  disabled = false,
  size = 20,
  style,
  testID,
}: Props) {
  const tint = variant === 'primary' ? colors.accentInk : variant === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        showLabel && styles.withLabel,
        variant === 'surface' && styles.surface,
        variant === 'primary' && styles.primary,
        variant === 'danger' && styles.dangerBg,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={tint} />
      {showLabel && <Text style={[styles.label, { color: tint }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  withLabel: { paddingHorizontal: 16 },
  surface: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  primary: {
    backgroundColor: colors.accent,
    boxShadow: `0 6px 24px rgba(138, 180, 255, 0.45)`,
  },
  dangerBg: {
    backgroundColor: 'rgba(255, 107, 129, 0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 107, 129, 0.4)',
  },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  disabled: { opacity: 0.35 },
  label: { fontFamily: fonts.bodyBold, fontSize: 15 },
});
