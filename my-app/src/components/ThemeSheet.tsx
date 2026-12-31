import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Logo from './Logo';
import MiniMap from './MiniMap';
import Sheet from './Sheet';

import { haptics } from '../lib/haptics';
import { sampleMap } from '../model/graph';
import { useMaps } from '../store/useMaps';
import { THEMES, useStyles, useTheme, type Theme, type ThemeId } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const PREVIEW_W = 132;
const PREVIEW_H = 96;

/** Pick the look of the whole app. Each choice is drawn in its own theme. */
export default function ThemeSheet({ visible, onClose }: Props) {
  const current = useTheme();
  const styles = useStyles(makeStyles);
  const setTheme = useMaps((s) => s.setTheme);
  const sample = useMemo(() => sampleMap(0), []);

  const choose = (id: ThemeId) => {
    haptics.tap();
    setTheme(id);
  };

  return (
    <Sheet
      visible={visible}
      title="Theme"
      subtitle="Changes the look of every map."
      onClose={onClose}
      testID="theme-sheet"
    >
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {THEMES.map((theme) => (
          <ThemeRow
            key={theme.id}
            theme={theme}
            selected={theme.id === current.id}
            sample={sample}
            onPress={() => choose(theme.id)}
          />
        ))}
      </ScrollView>
    </Sheet>
  );
}

function ThemeRow({
  theme,
  selected,
  sample,
  onPress,
}: {
  theme: Theme;
  selected: boolean;
  sample: ReturnType<typeof sampleMap>;
  onPress: () => void;
}) {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      testID={`theme-${theme.id}`}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${theme.name}. ${theme.description}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        selected && { borderColor: t.colors.ink, borderWidth: Math.max(2, t.chrome.line) },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.preview,
          {
            backgroundColor: theme.colors.bg,
            borderRadius: theme.chrome.radius.md,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <MiniMap map={sample} width={PREVIEW_W} height={PREVIEW_H} theme={theme} />
      </View>
      <View style={styles.text}>
        <View style={styles.nameRow}>
          <Logo size={22} theme={theme} />
          <Text style={[styles.name, { fontFamily: theme.fonts.display }]}>{theme.name}</Text>
        </View>
        <Text style={styles.description}>{theme.description}</Text>
        <View style={styles.swatches}>
          {theme.palette.slice(0, 9).map((s) => (
            <View key={s.hex} style={[styles.swatch, { backgroundColor: s.hex }]} />
          ))}
        </View>
      </View>
      <View style={styles.check}>
        {selected ? <Ionicons name="checkmark-circle" size={24} color={t.colors.text} /> : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    list: { maxHeight: 520, marginTop: 14, marginHorizontal: -4 },
    listContent: { gap: 10, paddingHorizontal: 4, paddingBottom: 6 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 8,
      borderRadius: t.chrome.radius.lg,
      borderWidth: Math.max(1, t.chrome.line - 1),
      borderColor: t.colors.border,
      backgroundColor: t.colors.surface,
    },
    pressed: { opacity: 0.8 },
    preview: { width: PREVIEW_W, height: PREVIEW_H, overflow: 'hidden', borderWidth: 1 },
    text: { flex: 1, gap: 4 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    name: { color: t.colors.text, fontFamily: t.fonts.display, fontSize: 18 },
    description: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 13, lineHeight: 18 },
    swatches: { flexDirection: 'row', gap: 3, marginTop: 4 },
    swatch: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
    check: { width: 26, alignItems: 'center' },
  });
