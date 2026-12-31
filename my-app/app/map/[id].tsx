import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ActionDock from '../../src/components/ActionDock';
import Canvas, { type CanvasHandle } from '../../src/components/Canvas';
import IconButton from '../../src/components/IconButton';
import NodeSheet, { type NodeSheetMode, type NodeSheetValues } from '../../src/components/NodeSheet';
import Outline from '../../src/components/Outline';
import PromptSheet from '../../src/components/PromptSheet';
import Sheet from '../../src/components/Sheet';
import PaperGrid from '../../src/components/PaperGrid';
import ThemeSheet from '../../src/components/ThemeSheet';
import Toast, { type ToastMessage } from '../../src/components/Toast';
import { haptics } from '../../src/lib/haptics';
import { plural } from '../../src/lib/time';
import {
  addChild,
  addRoot,
  childrenOf,
  descendantIds,
  isVisible,
  moveNodes,
  outlineToText,
  recolorBranch,
  removeSubtree,
  roots,
  setAllCollapsed,
  tidyLayout,
  toggleCollapsed,
  updateNode,
} from '../../src/model/graph';
import { useCanRedo, useCanUndo, useMaps } from '../../src/store/useMaps';
import { nextClusterColor, useStyles, useTheme, type Theme } from '../../src/theme';

type ViewMode = 'map' | 'outline';

export default function MapScreen() {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const map = useMaps((s) => (id ? s.maps[id] : undefined));
  const hydrated = useMaps((s) => s.hydrated);
  const apply = useMaps((s) => s.apply);
  const undoMap = useMaps((s) => s.undo);
  const redoMap = useMaps((s) => s.redo);
  const renameMap = useMaps((s) => s.renameMap);
  const canUndo = useCanUndo(id ?? '');
  const canRedo = useCanRedo(id ?? '');

  const canvas = useRef<CanvasHandle>(null);
  // Opened from a link with nothing behind it (web), "back" goes home instead.
  const goHome = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<NodeSheetMode | null>(null);
  const [pendingPoint, setPendingPoint] = useState<{ x: number; y: number } | null>(null);
  const [view, setView] = useState<ViewMode>('map');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);

  // A selection that no longer exists (after delete or undo) counts as none.
  const selected =
    selectedId && map?.nodes[selectedId] && isVisible(map, selectedId) ? map.nodes[selectedId] : null;
  const activeId = selected ? selected.id : null;

  const showToast = useCallback(
    (text: string, withUndo = false) => {
      setToast({
        id: Date.now(),
        text,
        actionLabel: withUndo ? 'Undo' : undefined,
        onAction: withUndo && id ? () => useMaps.getState().undo(id) : undefined,
      });
    },
    [id],
  );

  const change = useCallback(
    (fn: Parameters<typeof apply>[1]) => {
      if (id) apply(id, fn);
    },
    [apply, id],
  );

  const openNewCluster = useCallback(
    (point?: { x: number; y: number }) => {
      if (!map) return;
      setPendingPoint(point ?? canvas.current?.viewportCenter() ?? { x: 0, y: 0 });
      setSheet({ kind: 'root', color: nextClusterColor(t, roots(map).length) });
    },
    [map, t],
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      if (!map) return;
      const node = map.nodes[nodeId];
      if (!node) return;
      const extra = descendantIds(map, nodeId).length;
      haptics.warning();
      change((m) => removeSubtree(m, nodeId));
      setSelectedId(null);
      setSheet(null);
      showToast(`Deleted “${node.label}”${extra ? ` and ${plural(extra, 'idea')}` : ''}`, true);
    },
    [map, change, showToast],
  );

  const submitSheet = (values: NodeSheetValues) => {
    if (!map || !sheet) return;
    haptics.success();
    if (sheet.kind === 'root') {
      let newId = '';
      change((m) => {
        const r = addRoot(
          m,
          {
            label: values.label,
            color: values.color ?? nextClusterColor(t, roots(m).length),
            note: values.note,
          },
          pendingPoint ?? { x: 0, y: 0 },
        );
        newId = r.id;
        return r.map;
      });
      setSelectedId(newId || null);
    } else if (sheet.kind === 'child') {
      let newId = '';
      change((m) => {
        const r = addChild(m, sheet.parentId, {
          label: values.label,
          color: values.color ?? undefined,
          note: values.note,
        });
        newId = r.id;
        return r.map;
      });
      setSelectedId(newId || null);
    } else {
      change((m) => {
        let next = updateNode(m, sheet.id, { label: values.label, note: values.note });
        if (values.color && values.color !== m.nodes[sheet.id]?.color) {
          next = values.applyToBranch
            ? recolorBranch(next, sheet.id, values.color)
            : updateNode(next, sheet.id, { color: values.color });
        }
        return next;
      });
    }
    setSheet(null);
  };

  const onMove = useCallback(
    (positions: Record<string, { x: number; y: number }>) => change((m) => moveNodes(m, positions)),
    [change],
  );
  const onToggle = useCallback((nodeId: string) => change((m) => toggleCollapsed(m, nodeId)), [change]);
  const onEdit = useCallback((nodeId: string) => {
    setSelectedId(nodeId);
    setSheet({ kind: 'edit', id: nodeId });
  }, []);

  const shareOutline = async () => {
    if (!map) return;
    const text = outlineToText(map);
    setMoreOpen(false);
    try {
      if (Platform.OS === 'web') {
        const nav = (globalThis as { navigator?: Navigator }).navigator;
        await nav?.clipboard?.writeText(text);
        showToast('Copied the outline to your clipboard');
      } else {
        await Share.share({ message: text, title: map.title });
      }
    } catch {
      showToast('Could not share the outline');
    }
  };

  // Keyboard shortcuts when running in a desktop browser.
  useEffect(() => {
    if (Platform.OS !== 'web' || !id) return;
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (sheet || renaming || moreOpen || themesOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoMap(id);
        else undoMap(id);
      } else if (activeId && (e.key === 'Backspace' || e.key === 'Delete')) {
        e.preventDefault();
        deleteNode(activeId);
      } else if (activeId && (e.key === 'Enter' || e.key === 'Tab')) {
        e.preventDefault();
        setSheet({ kind: 'child', parentId: activeId });
      } else if (e.key === 'Escape') {
        setSelectedId(null);
      } else if (e.key === 'n' && !mod) {
        openNewCluster();
      }
    };
    doc.addEventListener('keydown', onKey);
    return () => doc.removeEventListener('keydown', onKey);
  }, [id, sheet, renaming, moreOpen, themesOpen, activeId, undoMap, redoMap, deleteNode, openNewCluster]);

  if (!map) {
    return (
      <View style={[styles.screen, styles.missing]}>
        <Text style={styles.missingText}>{hydrated ? 'This map no longer exists.' : 'Loading…'}</Text>
        {hydrated && <IconButton icon="arrow-back" label="Back to maps" showLabel onPress={goHome} />}
      </View>
    );
  }

  const nodeCount = Object.keys(map.nodes).length;
  const topBarHeight = insets.top + 64;
  const bottomSpace = insets.bottom + (selected ? 150 : 96);

  return (
    <View style={styles.screen}>
      {view === 'map' ? (
        <Canvas
          ref={canvas}
          map={map}
          selectedId={activeId}
          insets={{ top: topBarHeight + 16, bottom: bottomSpace, left: 24, right: 24 }}
          onSelect={setSelectedId}
          onToggle={onToggle}
          onEdit={onEdit}
          onMove={onMove}
          onBackgroundDoubleTap={openNewCluster}
        />
      ) : (
        <>
          <PaperGrid />
          <Outline
            map={map}
            topInset={topBarHeight + 12}
            bottomInset={insets.bottom}
            onToggle={onToggle}
            onOpenNode={(nodeId) => {
              setView('map');
              setSelectedId(nodeId);
              setTimeout(() => canvas.current?.focus(nodeId), 60);
            }}
          />
        </>
      )}

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
        <IconButton testID="back" icon="chevron-back" label="Back to maps" onPress={goHome} />
        <Pressable
          style={styles.titleWrap}
          onPress={() => setRenaming(true)}
          accessibilityRole="button"
          accessibilityLabel={`${map.title}. Rename map`}
        >
          <Text style={styles.title} numberOfLines={1} testID="map-title">
            {map.title}
          </Text>
          <Text style={styles.subtitle}>{plural(nodeCount, 'idea')}</Text>
        </Pressable>
        <View style={styles.topActions}>
          <IconButton
            testID="undo"
            icon="arrow-undo"
            label="Undo"
            onPress={() => undoMap(map.id)}
            disabled={!canUndo}
          />
          <IconButton
            testID="redo"
            icon="arrow-redo"
            label="Redo"
            onPress={() => redoMap(map.id)}
            disabled={!canRedo}
          />
          <IconButton
            testID="more"
            icon="ellipsis-horizontal"
            label="More options"
            onPress={() => setMoreOpen(true)}
          />
        </View>
      </View>

      {/* View switch */}
      <View style={[styles.switchWrap, { top: topBarHeight + 4 }]} pointerEvents="box-none">
        <View style={styles.switch} accessibilityRole="tablist">
          {(['map', 'outline'] as const).map((v) => (
            <Pressable
              key={v}
              testID={`view-${v}`}
              onPress={() => {
                haptics.tap();
                setView(v);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: view === v }}
              style={[styles.switchItem, view === v && styles.switchItemOn]}
            >
              <Text style={[styles.switchText, view === v && styles.switchTextOn]}>
                {v === 'map' ? 'Map' : 'Outline'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Zoom controls */}
      {view === 'map' && nodeCount > 0 && (
        <View style={[styles.zoom, { top: topBarHeight + 64 }]} pointerEvents="box-none">
          <IconButton icon="add" label="Zoom in" onPress={() => canvas.current?.zoomBy(1.25)} />
          <IconButton icon="scan-outline" label="Fit map to screen" onPress={() => canvas.current?.fit()} />
          <IconButton icon="remove" label="Zoom out" onPress={() => canvas.current?.zoomBy(0.8)} />
        </View>
      )}

      {/* Empty state */}
      {view === 'map' && nodeCount === 0 && (
        <View style={styles.emptyWrap} pointerEvents="none">
          <Text style={styles.emptyTitle}>A blank sky</Text>
          <Text style={styles.emptyText}>
            Double-tap anywhere, or press New cluster, to place your first idea.
          </Text>
        </View>
      )}

      {/* Bottom: dock for the selected node, or the new cluster button */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        {view === 'map' && selected ? (
          <ActionDock
            node={selected}
            childCount={childrenOf(map, selected.id).length}
            onAddChild={() => setSheet({ kind: 'child', parentId: selected.id })}
            onEdit={() => setSheet({ kind: 'edit', id: selected.id })}
            onToggle={() => onToggle(selected.id)}
            onDelete={() => deleteNode(selected.id)}
            onClose={() => setSelectedId(null)}
          />
        ) : view === 'map' ? (
          <View style={styles.fabRow} pointerEvents="box-none">
            {nodeCount > 0 && (
              <Text style={styles.hint}>Tap to select · Drag to move · Double-tap to fold</Text>
            )}
            <IconButton
              testID="new-cluster"
              icon="add"
              label="New cluster"
              showLabel
              variant="primary"
              style={styles.fab}
              onPress={() => openNewCluster()}
            />
          </View>
        ) : null}
      </View>

      <NodeSheet
        mode={sheet}
        map={map}
        onClose={() => setSheet(null)}
        onSubmit={submitSheet}
        onDelete={deleteNode}
      />

      <PromptSheet
        key={renaming ? 'r-open' : 'r-closed'}
        visible={renaming}
        title="Rename map"
        initial={map.title}
        onClose={() => setRenaming(false)}
        onSubmit={(title) => {
          renameMap(map.id, title);
          setRenaming(false);
        }}
      />

      {moreOpen && (
        <Sheet visible title="Map options" onClose={() => setMoreOpen(false)} testID="more-sheet">
          <View style={styles.moreList}>
            <MoreRow
              icon="sparkles-outline"
              label="Tidy up layout"
              detail="Arrange every cluster in neat rings"
              onPress={() => {
                change(tidyLayout);
                setMoreOpen(false);
                showToast('Tidied up the layout', true);
                setTimeout(() => canvas.current?.fit(), 450);
              }}
            />
            <MoreRow
              icon="contract-outline"
              label="Fold everything"
              detail="Show only cluster centres"
              onPress={() => {
                change((m) => setAllCollapsed(m, true));
                setMoreOpen(false);
              }}
            />
            <MoreRow
              icon="expand-outline"
              label="Unfold everything"
              onPress={() => {
                change((m) => setAllCollapsed(m, false));
                setMoreOpen(false);
              }}
            />
            <MoreRow
              icon={Platform.OS === 'web' ? 'copy-outline' : 'share-outline'}
              label={Platform.OS === 'web' ? 'Copy as a list' : 'Share as a list'}
              detail="A bulleted outline of the whole map"
              onPress={shareOutline}
            />
            <MoreRow
              testID="more-theme"
              icon="color-palette-outline"
              label="Theme"
              detail={`${t.name}. Change the look of every map`}
              onPress={() => {
                setMoreOpen(false);
                setThemesOpen(true);
              }}
            />
          </View>
        </Sheet>
      )}
      {themesOpen && <ThemeSheet visible onClose={() => setThemesOpen(false)} />}
    </View>
  );
}

function MoreRow({
  icon,
  label,
  detail,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  detail?: string;
  onPress: () => void;
  testID?: string;
}) {
  const t = useTheme();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole="button"
      testID={testID}
      style={({ pressed }) => [styles.moreRow, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.moreIcon}>
        <Ionicons name={icon} size={20} color={t.colors.text} />
      </View>
      <View style={styles.moreTexts}>
        <Text style={styles.moreLabel}>{label}</Text>
        {detail ? <Text style={styles.moreDetail}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.bg },
    missing: { alignItems: 'center', justifyContent: 'center', gap: 16 },
    missingText: { color: t.colors.textDim, fontFamily: t.fonts.bodySemi, fontSize: 16 },
    topBar: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    titleWrap: { flex: 1, minWidth: 0 },
    title: { color: t.colors.text, fontFamily: t.fonts.display, fontSize: 20, letterSpacing: -0.4 },
    subtitle: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 12 },
    topActions: { flexDirection: 'row', gap: 6 },
    switchWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    switch: {
      flexDirection: 'row',
      backgroundColor: t.colors.surface,
      borderRadius: t.chrome.radius.pill,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
      padding: 3,
    },
    switchItem: { paddingHorizontal: 18, paddingVertical: 7, borderRadius: t.chrome.radius.pill },
    switchItemOn: { backgroundColor: t.colors.ink },
    switchText: { color: t.colors.textDim, fontFamily: t.fonts.bodyBold, fontSize: 13 },
    switchTextOn: { color: t.colors.surface },
    zoom: { position: 'absolute', right: 14, gap: 8 },
    emptyWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: 40 },
    emptyTitle: { color: t.colors.text, fontFamily: t.fonts.displayHeavy, fontSize: 30, letterSpacing: -0.8 },
    emptyText: {
      color: t.colors.textDim,
      fontFamily: t.fonts.body,
      fontSize: 16,
      textAlign: 'center',
      marginTop: 8,
      maxWidth: 320,
      lineHeight: 22,
    },
    bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, gap: 10 },
    fabRow: { alignItems: 'center', gap: 10 },
    hint: { color: t.colors.textMuted, fontFamily: t.fonts.bodySemi, fontSize: 12 },
    fab: { height: 54, paddingHorizontal: 26 },
    moreList: { marginTop: 12, gap: 4 },
    moreRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
    moreIcon: {
      width: 44,
      height: 44,
      borderRadius: t.chrome.radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.surfaceRaised,
      borderWidth: t.chrome.line,
      borderColor: t.colors.ink,
    },
    moreTexts: { flex: 1 },
    moreLabel: { color: t.colors.text, fontFamily: t.fonts.bodyBold, fontSize: 16 },
    moreDetail: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 13, marginTop: 1 },
  });
