import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useAutoFocus } from '../hooks/useAutoFocus';

import { cleanLabel, MAX_LABEL_LENGTH } from '../model/graph';
import { colors, fonts, radius } from '../theme';
import IconButton from './IconButton';
import Sheet from './Sheet';

interface Props {
  visible: boolean;
  title: string;
  initial?: string;
  placeholder?: string;
  confirmLabel?: string;
  onSubmit: (text: string) => void;
  onClose: () => void;
}

/** Ask for one short line of text, such as a map's name. */
export default function PromptSheet({
  visible,
  title,
  initial = '',
  placeholder,
  confirmLabel = 'Save',
  onSubmit,
  onClose,
}: Props) {
  const [text, setText] = useState(initial);
  const inputRef = useAutoFocus(visible);
  const valid = cleanLabel(text).length > 0;
  const submit = () => valid && onSubmit(cleanLabel(text));
  if (!visible) return null;
  return (
    <Sheet visible title={title} onClose={onClose} testID="prompt-sheet">
      <View style={styles.body}>
        <TextInput
          testID="prompt-input"
          ref={inputRef}
          autoFocus
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          maxLength={MAX_LABEL_LENGTH}
          returnKeyType="done"
          onSubmitEditing={submit}
          selectTextOnFocus
          style={styles.input}
          accessibilityLabel={title}
        />
        <View style={styles.actions}>
          <IconButton icon="close" label="Cancel" showLabel variant="ghost" onPress={onClose} />
          <IconButton
            testID="prompt-save"
            icon="checkmark"
            label={confirmLabel}
            showLabel
            variant="primary"
            disabled={!valid}
            onPress={submit}
          />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 16, gap: 16 },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 17,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
