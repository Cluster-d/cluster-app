import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../lib/haptics';
import { toOutline } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { colors, fonts, radius } from '../theme';

interface Props {
  map: ClusterMap;
  topInset: number;
  bottomInset: number;
  onOpenNode: (id: string) => void;
  onToggle: (id: string) => void;
}

/** The map as an indented list: the old "Convert to List" menu item, now real. */
export default function Outline({ map, topInset, bottomInset, onOpenNode, onToggle }: Props) {
  const rows = useMemo(() => toOutline(map, false), [map]);
  if (!rows.length) {
    return (
      <View style={[styles.empty, { paddingTop: topInset }]}>
        <Text style={styles.emptyText}>Nothing here yet. Add a cluster on the map first.</Text>
      </View>
    );
  }
  return (
    <ScrollView
      testID="outline"
      contentContainerStyle={[styles.list, { paddingTop: topInset + 8, paddingBottom: bottomInset + 24 }]}
    >
      {rows.map((row) => (
        <View
          key={row.id}
          style={[styles.row, { marginLeft: row.depth * 22 }, row.depth === 0 && styles.rootRow]}
          testID={`outline-row-${row.id}`}
        >
          {row.childCount > 0 ? (
            <Pressable
              onPress={() => {
                haptics.tap();
                onToggle(row.id);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${row.collapsed ? 'Unfold' : 'Fold'} ${row.label}`}
              style={styles.chevron}
            >
              <Ionicons
                name={row.collapsed ? 'chevron-forward' : 'chevron-down'}
                size={16}
                color={colors.textDim}
              />
            </Pressable>
          ) : (
            <View style={styles.chevron} />
          )}
          <Pressable
            style={styles.main}
            onPress={() => onOpenNode(row.id)}
            accessibilityRole="button"
            accessibilityHint="Shows this idea on the map"
          >
            <View style={[styles.dot, { backgroundColor: row.color }, row.depth === 0 && styles.rootDot]} />
            <View style={styles.texts}>
              <Text style={[styles.label, row.depth === 0 && styles.rootLabel]}>{row.label}</Text>
              {row.note ? <Text style={styles.note}>{row.note}</Text> : null}
            </View>
            {row.collapsed && row.childCount > 0 ? <Text style={styles.count}>{row.childCount}</Text> : null}
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, gap: 2, width: '100%', maxWidth: 680, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 40 },
  rootRow: { marginTop: 14 },
  chevron: { width: 26, height: 40, alignItems: 'center', justifyContent: 'center' },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    paddingRight: 8,
    borderRadius: radius.sm,
  },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5, borderWidth: 2, borderColor: colors.ink },
  rootDot: { width: 16, height: 16, borderRadius: 8, marginTop: 6 },
  texts: { flex: 1, gap: 2 },
  label: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 16 },
  rootLabel: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.3 },
  note: { color: colors.textDim, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  count: {
    color: colors.textDim,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
    marginTop: 2,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { color: colors.textDim, fontFamily: fonts.body, fontSize: 16, textAlign: 'center' },
});
