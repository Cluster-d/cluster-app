import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../lib/haptics';
import { plural, timeAgo } from '../lib/time';
import { roots } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { colors, fonts, radius } from '../theme';
import IconButton from './IconButton';
import MiniMap from './MiniMap';

interface Props {
  map: ClusterMap;
  width: number;
  now?: number;
  onOpen: () => void;
  onMore: () => void;
}

export default function MapCard({ map, width, now, onOpen, onMore }: Props) {
  const count = Object.keys(map.nodes).length;
  const clusters = roots(map).length;
  return (
    <Pressable
      testID={`map-card-${map.id}`}
      onPress={() => {
        haptics.tap();
        onOpen();
      }}
      onLongPress={() => {
        haptics.medium();
        onMore();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${map.title}, ${plural(count, 'idea')}`}
      accessibilityHint="Opens the map. Hold for more options."
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <View style={styles.preview}>
        {count ? (
          <MiniMap map={map} width={width - 2} height={120} />
        ) : (
          <Text style={styles.emptyPreview}>Empty map</Text>
        )}
      </View>
      <View style={styles.footer}>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {map.title}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {plural(count, 'idea')}
            {clusters > 1 ? ` · ${plural(clusters, 'cluster')}` : ''} · {timeAgo(map.updatedAt, now)}
          </Text>
        </View>
        <IconButton
          icon="ellipsis-horizontal"
          label={`More for ${map.title}`}
          variant="ghost"
          onPress={onMore}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  preview: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(3, 5, 13, 0.55)',
  },
  emptyPreview: { color: colors.textMuted, fontFamily: fonts.body, fontSize: 13 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 8,
  },
  texts: { flex: 1, gap: 2 },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 17, letterSpacing: -0.3 },
  meta: { color: colors.textDim, fontFamily: fonts.body, fontSize: 12 },
});
