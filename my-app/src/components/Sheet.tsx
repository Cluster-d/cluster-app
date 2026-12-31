import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, LINE } from '../theme';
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
          <View style={styles.stripe} pointerEvents="none">
            <View style={[styles.block, { flex: 3, backgroundColor: colors.red }]} />
            <View style={[styles.block, { flex: 1 }]} />
            <View style={[styles.block, { flex: 1.4, backgroundColor: colors.blue }]} />
            <View style={[styles.block, { flex: 0.7, backgroundColor: colors.yellow }]} />
          </View>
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

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: 'rgba(20, 20, 20, 0.35)' },
  sheet: {
    backgroundColor: colors.surfaceSolid,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderWidth: LINE + 1,
    borderBottomWidth: 0,
    borderColor: colors.ink,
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
    gap: LINE,
    backgroundColor: colors.ink,
    borderBottomWidth: LINE,
    borderColor: colors.ink,
    marginHorizontal: -20,
    marginBottom: 16,
  },
  block: { backgroundColor: colors.surface },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.4 },
  subtitle: { color: colors.textDim, fontFamily: fonts.body, fontSize: 14, marginTop: 4 },
});
