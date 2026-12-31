import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import IconButton from '../src/components/IconButton';
import MapCard from '../src/components/MapCard';
import PromptSheet from '../src/components/PromptSheet';
import AppHeader from '../src/components/MondrianHeader';
import Sheet from '../src/components/Sheet';
import ThemeSheet from '../src/components/ThemeSheet';
import PaperGrid from '../src/components/PaperGrid';
import { haptics } from '../src/lib/haptics';
import { useMaps } from '../src/store/useMaps';
import { useStyles, type Theme } from '../src/theme';

const MAX_WIDTH = 960;

export default function Home() {
  const styles = useStyles(makeStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { maps, order, hydrated, createMap, renameMap, deleteMap, seedIfEmpty } = useMaps(
    useShallow((s) => ({
      maps: s.maps,
      order: s.order,
      hydrated: s.hydrated,
      createMap: s.createMap,
      renameMap: s.renameMap,
      deleteMap: s.deleteMap,
      seedIfEmpty: s.seedIfEmpty,
    })),
  );
  const [optionsFor, setOptionsFor] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);

  useEffect(() => {
    if (hydrated) seedIfEmpty();
  }, [hydrated, seedIfEmpty]);

  const list = useMemo(
    () =>
      order
        .map((id) => maps[id])
        .filter(Boolean)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [order, maps],
  );

  const contentWidth = Math.min(width, MAX_WIDTH) - 40;
  const columns = contentWidth >= 820 ? 3 : 2;
  const gap = 12;
  const cardWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);
  const target = optionsFor ? maps[optionsFor] : null;

  const closeOptions = () => {
    setOptionsFor(null);
    setConfirmDelete(false);
  };

  return (
    <View style={styles.screen}>
      <PaperGrid width={width} height={height} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 120, width: contentWidth + 40 },
        ]}
      >
        <AppHeader />
        <Text style={styles.tagline}>Put an idea in the middle. Let the rest orbit.</Text>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>Your maps</Text>
          <Text style={styles.sectionCount}>{list.length || ''}</Text>
          <View style={styles.sectionSpacer} />
          <IconButton
            testID="open-themes"
            icon="color-palette-outline"
            label="Theme"
            showLabel
            variant="ghost"
            size={18}
            onPress={() => setThemesOpen(true)}
            style={styles.themeButton}
          />
        </View>

        {hydrated && list.length === 0 ? (
          <View style={styles.empty} testID="home-empty">
            <Text style={styles.emptyTitle}>No maps yet</Text>
            <Text style={styles.emptyText}>
              Start one for a project, a trip, or whatever is on your mind.
            </Text>
          </View>
        ) : (
          <View style={[styles.grid, { gap }]}>
            {list.map((m) => (
              <MapCard
                key={m.id}
                map={m}
                width={cardWidth}
                onOpen={() => router.push({ pathname: '/map/[id]', params: { id: m.id } })}
                onMore={() => setOptionsFor(m.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.fabWrap, { bottom: insets.bottom + 20 }]} pointerEvents="box-none">
        <IconButton
          testID="new-map"
          icon="add"
          label="New map"
          showLabel
          variant="primary"
          onPress={() => setCreating(true)}
          style={styles.fab}
        />
      </View>

      <PromptSheet
        key={creating ? 'create-open' : 'create-closed'}
        visible={creating}
        title="New map"
        placeholder="What is it about?"
        confirmLabel="Create"
        onClose={() => setCreating(false)}
        onSubmit={(title) => {
          setCreating(false);
          haptics.success();
          const id = createMap(title);
          router.push({ pathname: '/map/[id]', params: { id } });
        }}
      />

      <PromptSheet
        key={renaming ?? 'rename-closed'}
        visible={Boolean(renaming)}
        title="Rename map"
        initial={renaming ? maps[renaming]?.title : ''}
        onClose={() => setRenaming(null)}
        onSubmit={(title) => {
          if (renaming) renameMap(renaming, title);
          setRenaming(null);
        }}
      />

      {themesOpen && <ThemeSheet visible onClose={() => setThemesOpen(false)} />}

      {target && (
        <Sheet
          visible
          title={confirmDelete ? `Delete “${target.title}”?` : target.title}
          subtitle={
            confirmDelete ? 'This removes the map and every idea in it. It cannot be undone.' : undefined
          }
          onClose={closeOptions}
          testID="map-options"
        >
          <View style={styles.options}>
            {confirmDelete ? (
              <>
                <IconButton icon="close" label="Keep it" showLabel onPress={() => setConfirmDelete(false)} />
                <IconButton
                  testID="confirm-delete-map"
                  icon="trash"
                  label="Delete map"
                  showLabel
                  variant="danger"
                  onPress={() => {
                    haptics.warning();
                    deleteMap(target.id);
                    closeOptions();
                  }}
                />
              </>
            ) : (
              <>
                <IconButton
                  icon="pencil"
                  label="Rename"
                  showLabel
                  onPress={() => {
                    setRenaming(target.id);
                    closeOptions();
                  }}
                />
                <IconButton
                  testID="delete-map"
                  icon="trash-outline"
                  label="Delete"
                  showLabel
                  variant="danger"
                  onPress={() => setConfirmDelete(true)}
                />
              </>
            )}
          </View>
        </Sheet>
      )}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.bg },
    content: { alignSelf: 'center', paddingHorizontal: 20 },
    tagline: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 16, marginTop: 14 },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 28, marginBottom: 10 },
    sectionSpacer: { flex: 1 },
    themeButton: { height: 36, paddingHorizontal: 10, marginRight: -10 },
    section: {
      color: t.colors.textDim,
      fontFamily: t.fonts.bodyBold,
      fontSize: 12,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    sectionCount: { color: t.colors.textMuted, fontFamily: t.fonts.bodyBold, fontSize: 12 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    empty: {
      padding: 28,
      borderRadius: t.chrome.radius.lg,
      borderWidth: t.chrome.line,
      borderStyle: t.chrome.borderStyle,
      borderColor: t.colors.ink,
      backgroundColor: t.colors.surface,
      alignItems: 'center',
      gap: 6,
    },
    emptyTitle: { color: t.colors.text, fontFamily: t.fonts.display, fontSize: 20 },
    emptyText: { color: t.colors.textDim, fontFamily: t.fonts.body, fontSize: 15, textAlign: 'center' },
    fabWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    fab: { height: 54, paddingHorizontal: 26 },
    options: { flexDirection: 'row', gap: 10, marginTop: 18, flexWrap: 'wrap' },
  });
