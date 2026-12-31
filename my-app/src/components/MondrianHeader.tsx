import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Logo from './Logo';

import { useStyles, useTheme, type Theme } from '../theme';

/**
 * The home screen's title. In the Mondrian theme it sits in a small Mondrian
 * composition; in the other themes it is the logo beside the wordmark.
 */
export default function AppHeader() {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  if (t.chrome.header === 'logo') {
    return (
      <View
        style={styles.brand}
        accessibilityRole="header"
        accessibilityLabel="Cluster·d"
        testID="header-logo"
      >
        <Logo size={44} />
        <Text style={styles.brandMark} importantForAccessibility="no">
          Cluster<Text style={styles.dot}>·</Text>d
        </Text>
      </View>
    );
  }
  return (
    <View
      style={styles.frame}
      accessibilityRole="header"
      accessibilityLabel="Cluster·d"
      testID="header-mondrian"
    >
      <View style={styles.left}>
        <View style={[styles.cell, styles.title]}>
          <Text style={styles.wordmark} importantForAccessibility="no">
            Cluster<Text style={styles.dot}>·</Text>d
          </Text>
        </View>
        <View style={styles.row}>
          <View style={[styles.cell, { flex: 1, backgroundColor: t.palette[1].hex }]} />
          <View style={[styles.cell, { flex: 2.4 }]} />
          <View style={[styles.cell, { flex: 0.6 }]} />
        </View>
      </View>
      <View style={styles.right}>
        <View style={[styles.cell, { flex: 2.2, backgroundColor: t.palette[0].hex }]} />
        <View style={[styles.cell, { flex: 1 }]} />
        <View style={[styles.cell, { flex: 1, backgroundColor: t.palette[2].hex }]} />
      </View>
    </View>
  );
}

const makeStyles = (t: Theme) => {
  const rule = Math.max(2, t.chrome.line * 2);
  return StyleSheet.create({
    brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    brandMark: {
      color: t.colors.text,
      fontFamily: t.fonts.displayHeavy,
      fontSize: t.fonts.display.startsWith('Caveat') ? 54 : 42,
      letterSpacing: t.fonts.display.startsWith('IBMPlexMono') ? -2 : -1.4,
    },
    frame: {
      flexDirection: 'row',
      height: 176,
      backgroundColor: t.colors.ink,
      borderWidth: rule,
      borderColor: t.colors.ink,
      gap: rule,
    },
    left: { flex: 3, gap: rule },
    right: { flex: 1, gap: rule },
    row: { flex: 1, flexDirection: 'row', gap: rule },
    cell: { backgroundColor: t.colors.surface },
    title: { flex: 2.2, justifyContent: 'flex-end', paddingHorizontal: 14, paddingBottom: 8 },
    wordmark: { color: t.colors.text, fontFamily: t.fonts.displayHeavy, fontSize: 40, letterSpacing: -1.2 },
    dot: { color: t.dark ? t.colors.accent : t.colors.danger },
  });
};
