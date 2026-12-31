import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles, useTheme, type Theme } from '../theme';
import { EASE_OUT, motion } from '../theme/motion';

interface Props {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  testID?: string;
}

/** A bottom sheet over a dimmed backdrop. Tap outside or press back to close. */
export default function Sheet({ visible, title, subtitle, onClose, children, testID }: Props) {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View entering={FadeIn.duration(160)} style={StyleSheet.absoluteFill}>
          <Pressable
            style={styles.backdrop}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>
        <Animated.View
          testID={testID}
          entering={SlideInDown.duration(motion.base.duration).easing(EASE_OUT)}
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          accessibilityViewIsModal
        >
          {t.chrome.sheetTop === 'stripe' ? (
            <View style={styles.stripe} pointerEvents="none">
              <View style={[styles.block, { flex: 3, backgroundColor: t.palette[0].hex }]} />
              <View style={[styles.block, { flex: 1 }]} />
              <View style={[styles.block, { flex: 1.4, backgroundColor: t.palette[2].hex }]} />
              <View style={[styles.block, { flex: 0.7, backgroundColor: t.palette[1].hex }]} />
            </View>
          ) : (
            <View style={styles.grabber} pointerEvents="none" />
          )}
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    backdrop: { flex: 1, backgroundColor: t.colors.backdrop },
    sheet: {
      backgroundColor: t.colors.surface,
      borderTopLeftRadius: t.chrome.radius.lg + 6,
      borderTopRightRadius: t.chrome.radius.lg + 6,
      borderWidth: t.chrome.sheetTop === 'stripe' ? t.chrome.line + 1 : t.chrome.line,
      borderStyle: t.chrome.borderStyle,
      boxShadow: t.chrome.line ? undefined : '0 -8px 30px rgba(74, 47, 57, 0.14)',
      borderBottomWidth: 0,
      borderColor: t.colors.ink,
      paddingHorizontal: 20,
      paddingTop: 0,
      overflow: 'hidden',
      width: '100%',
      maxWidth: 560,
      alignSelf: 'center',
    },
    stripe: {
      flexDirection: 'row',
      height: 14,
      gap: t.chrome.line,
      backgroundColor: t.colors.ink,
      borderBottomWidth: t.chrome.line,
      borderColor: t.colors.ink,
      marginHorizontal: -20,
      marginBottom: 16,
    },
    block: { backgroundColor: t.colors.surface },
    grabber: {
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: t.colors.textMuted,
      opacity: 0.5,
      marginTop: 10,
      marginBottom: 14,
    },
    title: { color: t.colors.text, fontFamily: t.fonts.display, fontSize: 22, letterSpacing: -0.4 },
    subtitle: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 14, marginTop: 4 },
  });
