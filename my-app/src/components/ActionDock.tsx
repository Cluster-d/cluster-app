import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import type { ClusterNode } from '../model/types';
import { colors, fonts, radius } from '../theme';
import { EASE_OUT, motion } from '../theme/motion';
import IconButton from './IconButton';

interface Props {
  node: ClusterNode;
  childCount: number;
  onAddChild: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Floating actions for the selected node. */
export default function ActionDock({
  node,
  childCount,
  onAddChild,
  onEdit,
  onToggle,
  onDelete,
  onClose,
}: Props) {
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.base.duration).easing(EASE_OUT)}
      exiting={FadeOutDown.duration(150)}
      style={styles.dock}
      testID="action-dock"
    >
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: node.color }]} />
        <Text style={styles.title} numberOfLines={1}>
          {node.label}
        </Text>
        <IconButton icon="close" label="Deselect" variant="ghost" size={18} onPress={onClose} />
      </View>
      <View style={styles.row}>
        <IconButton
          testID="dock-add"
          icon="add"
          label="Add idea"
          showLabel
          variant="primary"
          onPress={onAddChild}
          style={styles.grow}
        />
        <IconButton testID="dock-edit" icon="create-outline" label="Edit" onPress={onEdit} />
        {childCount > 0 && (
          <IconButton
            testID="dock-toggle"
            icon={node.collapsed ? 'expand-outline' : 'contract-outline'}
            label={node.collapsed ? 'Unfold branch' : 'Fold branch'}
            onPress={onToggle}
          />
        )}
        <IconButton
          testID="dock-delete"
          icon="trash-outline"
          label="Delete"
          variant="danger"
          onPress={onDelete}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dock: {
    backgroundColor: 'rgba(20, 26, 56, 0.95)',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    padding: 12,
    paddingTop: 6,
    gap: 8,
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  title: { flex: 1, color: colors.text, fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.3 },
  row: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
