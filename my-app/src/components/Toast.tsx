import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { useStyles, type Theme } from '../theme';
import { EASE_OUT, motion } from '../theme/motion';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface Props {
  toast: ToastMessage | null;
  onDismiss: () => void;
  duration?: number;
}

/** A short message with an optional action, such as "Deleted · Undo". */
export default function Toast({ toast, onDismiss, duration = 4500 }: Props) {
  const styles = useStyles(makeStyles);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [toast, onDismiss, duration]);

  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.duration(motion.base.duration).easing(EASE_OUT)}
      exiting={FadeOutDown.duration(150)}
      style={styles.toast}
      accessibilityLiveRegion="polite"
      testID="toast"
    >
      <Text style={styles.text} numberOfLines={2}>
        {toast.text}
      </Text>
      {toast.actionLabel && toast.onAction ? (
        <Pressable
          onPress={() => {
            toast.onAction?.();
            onDismiss();
          }}
          accessibilityRole="button"
          hitSlop={10}
          testID="toast-action"
        >
          <Text style={styles.action}>{toast.actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      backgroundColor: t.colors.toast,
      borderRadius: t.chrome.radius.pill,
      boxShadow: t.chrome.shadow(4),
      paddingHorizontal: 16,
      paddingVertical: 12,
      alignSelf: 'center',
      maxWidth: 520,
    },
    text: { flexShrink: 1, color: t.colors.toastText, fontFamily: t.fonts.bodySemi, fontSize: 14 },
    action: { color: t.colors.toastAction, fontFamily: t.fonts.bodyBold, fontSize: 14 },
  });
