import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createMap as newMap, renameMap as rename, sampleMap } from '../model/graph';
import { canRedo, canUndo, createHistory, push, redo, undo, type History } from '../model/history';
import type { ClusterMap } from '../model/types';
import { DEFAULT_THEME_ID, getTheme, type ThemeId } from '../theme/themes';

export const STORAGE_KEY = 'clusterd-maps';
export const STORAGE_VERSION = 2;

interface PersistedState {
  maps: Record<string, ClusterMap>;
  /** Map ids, most recently created first. */
  order: string[];
  /** True once the sample map has been offered, so deleting it keeps it gone. */
  seeded: boolean;
  /** The chosen look for the whole app. */
  themeId: ThemeId;
}

interface MapsState extends PersistedState {
  /** Undo history per map. Kept in memory only. */
  histories: Record<string, History<ClusterMap>>;
  hydrated: boolean;
  createMap: (title?: string) => string;
  renameMap: (id: string, title: string) => void;
  deleteMap: (id: string) => void;
  /** Apply a pure change to one map and record it for undo. */
  apply: (id: string, change: (map: ClusterMap) => ClusterMap) => void;
  undo: (id: string) => void;
  redo: (id: string) => void;
  seedIfEmpty: () => void;
  setTheme: (id: ThemeId) => void;
}

export const useMaps = create<MapsState>()(
  persist(
    (set, get) => ({
      maps: {},
      order: [],
      seeded: false,
      themeId: DEFAULT_THEME_ID,
      histories: {},
      hydrated: false,

      createMap: (title = 'Untitled map') => {
        const map = newMap(title);
        set((s) => ({ maps: { ...s.maps, [map.id]: map }, order: [map.id, ...s.order] }));
        return map.id;
      },

      renameMap: (id, title) => get().apply(id, (m) => rename(m, title)),

      deleteMap: (id) =>
        set((s) => {
          const maps = { ...s.maps };
          const histories = { ...s.histories };
          delete maps[id];
          delete histories[id];
          return { maps, histories, order: s.order.filter((x) => x !== id) };
        }),

      apply: (id, change) =>
        set((s) => {
          const current = s.maps[id];
          if (!current) return s;
          const next = change(current);
          if (next === current) return s;
          const history = push(s.histories[id] ?? createHistory(current), next);
          return { maps: { ...s.maps, [id]: next }, histories: { ...s.histories, [id]: history } };
        }),

      undo: (id) =>
        set((s) => {
          const h = s.histories[id];
          if (!h || !canUndo(h)) return s;
          const back = undo(h);
          return { maps: { ...s.maps, [id]: back.present }, histories: { ...s.histories, [id]: back } };
        }),

      redo: (id) =>
        set((s) => {
          const h = s.histories[id];
          if (!h || !canRedo(h)) return s;
          const fwd = redo(h);
          return { maps: { ...s.maps, [id]: fwd.present }, histories: { ...s.histories, [id]: fwd } };
        }),

      seedIfEmpty: () => {
        const s = get();
        if (s.seeded) return;
        if (s.order.length) {
          set({ seeded: true });
          return;
        }
        const sample = sampleMap();
        set({ maps: { [sample.id]: sample }, order: [sample.id], seeded: true });
      },

      setTheme: (id) => set({ themeId: getTheme(id).id }),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): PersistedState => ({
        maps: s.maps,
        order: s.order,
        seeded: s.seeded,
        themeId: s.themeId,
      }),
      // Version 1 had no theme: keep the maps and start on the default look.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<PersistedState>;
        if (version < 2) return { ...state, themeId: DEFAULT_THEME_ID } as PersistedState;
        return state as PersistedState;
      },
      onRehydrateStorage: () => () => {
        useMaps.setState({ hydrated: true });
      },
    },
  ),
);

export function useCanUndo(id: string) {
  return useMaps((s) => (s.histories[id] ? canUndo(s.histories[id]) : false));
}

export function useCanRedo(id: string) {
  return useMaps((s) => (s.histories[id] ? canRedo(s.histories[id]) : false));
}
