import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '../lib/haptics';
import { readableTextColor } from '../model/color';
import { useStyles, useTheme, type Theme } from '../theme';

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
  const t = useTheme();
  const styles = useStyles(makeStyles);
  const tint =
    variant === 'primary'
      ? t.colors.accentInk
      : variant === 'danger'
        ? readableTextColor(t.colors.danger, t.colors.ink, '#ffffff')
        : t.colors.text;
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

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    base: {
      minWidth: 44,
      height: 44,
      borderRadius: t.chrome.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    },
    withLabel: { paddingHorizontal: 16 },
    surface: {
      backgroundColor: t.colors.surface,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
      borderStyle: t.chrome.borderStyle,
      boxShadow: t.chrome.shadow(3),
    },
    primary: {
      backgroundColor: t.colors.accent,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
      boxShadow: t.chrome.shadow(3),
    },
    dangerBg: {
      backgroundColor: t.colors.danger,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
      boxShadow: t.chrome.shadow(3),
    },
    pressed: { opacity: 0.8 },
    disabled: { opacity: 0.35 },
    label: { fontFamily: t.fonts.bodyBold, fontSize: 15, letterSpacing: 0.2 },
  });
