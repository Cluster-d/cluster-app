import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { useAutoFocus } from '../hooks/useAutoFocus';

import { childColor } from '../model/color';
import { childrenOf, cleanLabel, depthOf, MAX_LABEL_LENGTH, MAX_NOTE_LENGTH } from '../model/graph';
import type { ClusterMap } from '../model/types';
import { useStyles, useTheme, type Theme } from '../theme';
import IconButton from './IconButton';
import Sheet from './Sheet';
import Swatches from './Swatches';

export type NodeSheetMode =
  { kind: 'root'; color: string } | { kind: 'child'; parentId: string } | { kind: 'edit'; id: string };

export interface NodeSheetValues {
  label: string;
  /** null means "match the branch" (only offered for new children). */
  color: string | null;
  note: string;
  applyToBranch: boolean;
}

interface Props {
  mode: NodeSheetMode | null;
  map: ClusterMap;
  onSubmit: (values: NodeSheetValues) => void;
  onClose: () => void;
  onDelete?: (id: string) => void;
}

function initialValues(mode: NodeSheetMode, map: ClusterMap): NodeSheetValues {
  if (mode.kind === 'edit') {
    const n = map.nodes[mode.id];
    return { label: n?.label ?? '', color: n?.color ?? null, note: n?.note ?? '', applyToBranch: false };
  }
  if (mode.kind === 'root') return { label: '', color: mode.color, note: '', applyToBranch: false };
  return { label: '', color: null, note: '', applyToBranch: false };
}

function Form({ mode, map, onSubmit, onClose, onDelete }: Props & { mode: NodeSheetMode }) {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  const [values, setValues] = useState(() => initialValues(mode, map));
  const [showNote, setShowNote] = useState(Boolean(values.note));
  const inputRef = useAutoFocus();
  const valid = cleanLabel(values.label).length > 0;

  const parent = mode.kind === 'child' ? map.nodes[mode.parentId] : null;
  const editing = mode.kind === 'edit' ? map.nodes[mode.id] : null;
  const hasChildren = editing ? childrenOf(map, editing.id).length > 0 : false;
  const colorChanged = editing ? values.color !== editing.color : false;

  const submit = () => {
    if (valid) onSubmit(values);
  };

  return (
    <View style={styles.body}>
      <View style={styles.inputWrap}>
        <TextInput
          testID="node-label-input"
          ref={inputRef}
          autoFocus
          value={values.label}
          onChangeText={(label) => setValues((v) => ({ ...v, label }))}
          placeholder={mode.kind === 'root' ? 'Name this cluster' : 'What is the idea?'}
          placeholderTextColor={t.colors.textMuted}
          maxLength={MAX_LABEL_LENGTH}
          returnKeyType="done"
          onSubmitEditing={submit}
          style={styles.input}
          accessibilityLabel="Label"
        />
        <Text style={styles.counter}>
          {values.label.length}/{MAX_LABEL_LENGTH}
        </Text>
      </View>

      {showNote ? (
        <TextInput
          testID="node-note-input"
          value={values.note}
          onChangeText={(note) => setValues((v) => ({ ...v, note }))}
          placeholder="Add a note (optional)"
          placeholderTextColor={t.colors.textMuted}
          maxLength={MAX_NOTE_LENGTH}
          multiline
          style={[styles.input, styles.note]}
          accessibilityLabel="Note"
        />
      ) : (
        <Pressable onPress={() => setShowNote(true)} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.addNote}>+ Add a note</Text>
        </Pressable>
      )}

      <Text style={styles.section}>Colour</Text>
      <Swatches
        value={values.color}
        onChange={(color) => setValues((v) => ({ ...v, color }))}
        inheritColor={parent ? childColor(parent.color, depthOf(map, parent.id)) : undefined}
      />

      {hasChildren && colorChanged && (
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Recolour the whole branch</Text>
          <Switch
            testID="apply-branch-switch"
            value={values.applyToBranch}
            onValueChange={(applyToBranch) => setValues((v) => ({ ...v, applyToBranch }))}
            trackColor={{ true: t.colors.accent, false: t.colors.surfaceRaised }}
            thumbColor={t.colors.text}
            accessibilityLabel="Recolour the whole branch"
          />
        </View>
      )}

      <View style={styles.actions}>
        {editing && onDelete ? (
          <IconButton
            testID="node-delete"
            icon="trash-outline"
            label="Delete"
            variant="danger"
            onPress={() => onDelete(editing.id)}
          />
        ) : (
          <View />
        )}
        <View style={styles.actionsRight}>
          <IconButton icon="close" label="Cancel" showLabel variant="ghost" onPress={onClose} />
          <IconButton
            testID="node-save"
            icon={editing ? 'checkmark' : 'add'}
            label={editing ? 'Save' : 'Add'}
            showLabel
            variant="primary"
            disabled={!valid}
            onPress={submit}
          />
        </View>
      </View>
    </View>
  );
}

/** Create a cluster, add an idea under a node, or edit one. */
export default function NodeSheet(props: Props) {
  const { mode, map, onClose } = props;
  if (!mode) return null;
  const title = mode.kind === 'root' ? 'New cluster' : mode.kind === 'child' ? 'New idea' : 'Edit idea';
  const subtitle =
    mode.kind === 'child' && map.nodes[mode.parentId]
      ? `Branching from “${map.nodes[mode.parentId].label}”`
      : mode.kind === 'root'
        ? 'A new centre for related ideas'
        : undefined;
  const key = mode.kind === 'edit' ? `e-${mode.id}` : mode.kind === 'child' ? `c-${mode.parentId}` : 'root';
  return (
    <Sheet visible title={title} subtitle={subtitle} onClose={onClose} testID="node-sheet">
      <Form key={key} {...props} mode={mode} />
    </Sheet>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    body: { marginTop: 16, gap: 12 },
    inputWrap: { position: 'relative' },
    input: {
      backgroundColor: t.colors.bg,
      borderRadius: t.chrome.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.ink,
      color: t.colors.text,
      fontFamily: t.fonts.bodySemi,
      fontSize: 17,
      paddingHorizontal: 16,
      paddingVertical: 14,
      paddingRight: 64,
    },
    counter: {
      position: 'absolute',
      right: 14,
      top: 0,
      bottom: 0,
      textAlignVertical: 'center',
      lineHeight: 52,
      color: t.colors.textMuted,
      fontFamily: t.fonts.body,
      fontSize: 12,
    },
    note: { minHeight: 80, fontSize: 15, textAlignVertical: 'top', paddingRight: 16 },
    addNote: { color: t.colors.link, fontFamily: t.fonts.bodySemi, fontSize: 14 },
    section: {
      color: t.colors.textDim,
      fontFamily: t.fonts.bodyBold,
      fontSize: 12,
      letterSpacing: 1,
      textTransform: 'uppercase',
      marginTop: 4,
    },
    switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    switchLabel: { color: t.colors.text, fontFamily: t.fonts.bodySemi, fontSize: 15 },
    actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    actionsRight: { flexDirection: 'row', gap: 8 },
  });
