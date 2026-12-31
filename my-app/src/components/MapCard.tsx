import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../lib/haptics';
import { plural, timeAgo } from '../lib/time';
import { roots } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { useStyles, type Theme } from '../theme';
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
  const styles = useStyles(makeStyles);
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

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: t.colors.surface,
      borderRadius: t.chrome.radius.lg,
      boxShadow: t.chrome.shadow(4),
      borderStyle: t.chrome.borderStyle,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
      overflow: 'hidden',
    },
    pressed: { opacity: 0.85 },
    preview: {
      height: 120,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.bgDeep,
      borderBottomWidth: t.chrome.line,
      borderBottomColor: t.colors.ink,
    },
    emptyPreview: { color: t.colors.textMuted, fontFamily: t.fonts.body, fontSize: 13 },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 14,
      paddingRight: 4,
      paddingVertical: 8,
    },
    texts: { flex: 1, gap: 2 },
    title: { color: t.colors.text, fontFamily: t.fonts.display, fontSize: 17, letterSpacing: -0.3 },
    meta: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 12 },
  });
