import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../lib/haptics';
import { plural, timeAgo } from '../lib/time';
import { roots } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { colors, fonts, hardShadow, radius } from '../theme';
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
    borderWidth: 2,
    borderColor: colors.ink,
    overflow: 'hidden',
    boxShadow: hardShadow(4),
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: hardShadow(2) },
  preview: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgDeep,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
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
