import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, LINE } from '../theme';

const RULE = LINE * 2;

/**
 * The home screen's title, set in a small Mondrian composition: white, red,
 * yellow and blue blocks divided by thick black lines.
 */
export default function MondrianHeader() {
  return (
    <View style={styles.frame} accessibilityRole="header" accessibilityLabel="Cluster·d">
      <View style={styles.left}>
        <View style={[styles.cell, styles.title]}>
          <Text style={styles.wordmark} importantForAccessibility="no">
            Cluster<Text style={styles.dot}>·</Text>d
          </Text>
        </View>
        <View style={styles.row}>
          <View style={[styles.cell, { flex: 1, backgroundColor: colors.yellow }]} />
          <View style={[styles.cell, { flex: 2.4 }]} />
          <View style={[styles.cell, { flex: 0.6 }]} />
        </View>
      </View>
      <View style={styles.right}>
        <View style={[styles.cell, { flex: 2.2, backgroundColor: colors.red }]} />
        <View style={[styles.cell, { flex: 1 }]} />
        <View style={[styles.cell, { flex: 1, backgroundColor: colors.blue }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flexDirection: 'row',
    height: 176,
    backgroundColor: colors.ink,
    borderWidth: RULE,
    borderColor: colors.ink,
    gap: RULE,
  },
  left: { flex: 3, gap: RULE },
  right: { flex: 1, gap: RULE },
  row: { flex: 1, flexDirection: 'row', gap: RULE },
  cell: { backgroundColor: colors.surface },
  title: { flex: 2.2, justifyContent: 'flex-end', paddingHorizontal: 14, paddingBottom: 8 },
  wordmark: { color: colors.text, fontFamily: fonts.displayHeavy, fontSize: 40, letterSpacing: -1.2 },
  dot: { color: colors.red },
});
