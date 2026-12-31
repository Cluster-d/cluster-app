import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import type { ClusterNode } from '../model/types';
import { dotRadius, resolveColor, useStyles, useTheme, type Theme } from '../theme';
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
  const t = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.base.duration).easing(EASE_OUT)}
      exiting={FadeOutDown.duration(150)}
      style={styles.dock}
      testID="action-dock"
    >
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: resolveColor(node.color, t) }]} />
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

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    dock: {
      backgroundColor: t.colors.surface,
      borderRadius: t.chrome.radius.lg,
      boxShadow: t.chrome.shadow(5),
      borderStyle: t.chrome.borderStyle,
      borderWidth: t.chrome.line + 1,
      borderColor: t.colors.ink,
      padding: 12,
      paddingTop: 6,
      gap: 8,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6 },
    dot: {
      width: 14,
      height: 14,
      borderRadius: dotRadius(t, 14),
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
    },
    title: { flex: 1, color: t.colors.text, fontFamily: t.fonts.display, fontSize: 18, letterSpacing: -0.3 },
    row: { flexDirection: 'row', gap: 8 },
    grow: { flex: 1 },
  });
