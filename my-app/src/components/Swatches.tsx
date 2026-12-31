import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { haptics } from '../lib/haptics';
import { readableTextColor } from '../model/color';
import { dotRadius, resolveColor, useStyles, useTheme, type Theme } from '../theme';

interface Props {
  value: string | null;
  onChange: (hex: string | null) => void;
  /** Offer a "match the branch" choice (value null), shown in `inheritColor`. */
  inheritColor?: string;
}

/** A row of primary colours. Replaces the old colour wheel: quicker and always readable. */
export default function Swatches({ value, onChange, inheritColor }: Props) {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  const current = value === null ? null : resolveColor(value, t);
  const options: { key: string; hex: string; label: string; inherit?: boolean }[] = [
    ...(inheritColor
      ? [{ key: 'inherit', hex: resolveColor(inheritColor, t), label: 'Match branch', inherit: true }]
      : []),
    ...t.palette.map((p) => ({ key: p.hex, hex: p.hex, label: p.name })),
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((o) => {
        const selected = o.inherit ? value === null : current === o.hex;
        return (
          <Pressable
            key={o.key}
            testID={`swatch-${o.key}`}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.tap();
              onChange(o.inherit ? null : o.hex);
            }}
            style={[styles.ring, selected && styles.ringOn]}
          >
            <View style={[styles.dot, { backgroundColor: o.hex }]}>
              {o.inherit ? (
                <Ionicons name="git-branch-outline" size={16} color={readableTextColor(o.hex)} />
              ) : selected ? (
                <Ionicons name="checkmark" size={18} color={readableTextColor(o.hex)} />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: { gap: 8, paddingVertical: 4, paddingRight: 8 },
    ring: {
      width: 46,
      height: 46,
      borderRadius: dotRadius(t, 46),
      borderWidth: Math.max(2, t.chrome.line),
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    ringOn: { borderColor: t.colors.text },
    dot: {
      width: 34,
      height: 34,
      borderRadius: dotRadius(t, 34),
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: t.node.border === 'ink' ? t.chrome.line : 1,
      borderColor: t.node.border === 'ink' ? t.colors.ink : t.colors.border,
    },
  });
