import AsyncStorage from '@react-native-async-storage/async-storage';
import { act } from '@testing-library/react-native';

import { addChild, addRoot } from '../model/graph';
import { STORAGE_KEY, useMaps } from '../store/useMaps';

const reset = () =>
  act(() => {
    useMaps.setState({
      maps: {},
      order: [],
      seeded: false,
      histories: {},
      hydrated: true,
      themeId: 'mondrian',
    });
  });

describe('maps store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    reset();
  });

  it('creates, renames and deletes maps', () => {
    let id = '';
    act(() => {
      id = useMaps.getState().createMap('Trip');
    });
    expect(useMaps.getState().order).toEqual([id]);
    act(() => useMaps.getState().renameMap(id, 'Lisbon trip'));
    expect(useMaps.getState().maps[id].title).toBe('Lisbon trip');
    act(() => useMaps.getState().deleteMap(id));
    expect(useMaps.getState().maps[id]).toBeUndefined();
    expect(useMaps.getState().order).toEqual([]);
  });

  it('undoes and redoes every kind of change, including the first one', () => {
    let id = '';
    act(() => {
      id = useMaps.getState().createMap('M');
    });
    const { apply, undo, redo } = useMaps.getState();
    act(() => apply(id, (m) => addRoot(m, { label: 'Root', color: '#1f56e0' }, { x: 0, y: 0 }, 'r').map));
    act(() => apply(id, (m) => addChild(m, 'r', { label: 'Kid' }, 'k').map));
    expect(Object.keys(useMaps.getState().maps[id].nodes)).toHaveLength(2);

    act(() => undo(id));
    expect(Object.keys(useMaps.getState().maps[id].nodes)).toEqual(['r']);
    act(() => undo(id));
    expect(useMaps.getState().maps[id].nodes).toEqual({});
    act(() => undo(id)); // nothing left: no crash
    act(() => redo(id));
    act(() => redo(id));
    expect(Object.keys(useMaps.getState().maps[id].nodes).sort()).toEqual(['k', 'r']);
  });

  it('does not record changes that change nothing', () => {
    let id = '';
    act(() => {
      id = useMaps.getState().createMap('M');
    });
    act(() => useMaps.getState().apply(id, (m) => m));
    expect(useMaps.getState().histories[id]).toBeUndefined();
  });

  it('adds the sample map once, and not again after it is deleted', () => {
    act(() => useMaps.getState().seedIfEmpty());
    const [first] = useMaps.getState().order;
    expect(first).toBe('m_sample');
    act(() => useMaps.getState().deleteMap(first));
    act(() => useMaps.getState().seedIfEmpty());
    expect(useMaps.getState().order).toEqual([]);
  });

  it('does not add the sample when maps already exist', () => {
    act(() => {
      useMaps.getState().createMap('Mine');
    });
    act(() => useMaps.getState().seedIfEmpty());
    expect(useMaps.getState().order).toHaveLength(1);
  });

  it('saves maps but not undo history to storage', async () => {
    let id = '';
    act(() => {
      id = useMaps.getState().createMap('Saved');
    });
    act(() =>
      useMaps.getState().apply(id, (m) => addRoot(m, { label: 'R', color: '#1f56e0' }, { x: 0, y: 0 }).map),
    );
    // zustand persist writes asynchronously
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const saved = JSON.parse(raw!);
    expect(saved.version).toBe(2);
    expect(saved.state.maps[id].title).toBe('Saved');
    expect(saved.state.themeId).toBe('mondrian');
    expect(saved.state.histories).toBeUndefined();
    expect(saved.state.hydrated).toBeUndefined();
  });

  it('remembers the chosen theme and ignores unknown ones', () => {
    act(() => useMaps.getState().setTheme('chalkboard'));
    expect(useMaps.getState().themeId).toBe('chalkboard');
    act(() => useMaps.getState().setTheme('neon' as never));
    expect(useMaps.getState().themeId).toBe('mondrian');
  });

  it('keeps maps saved before themes existed and starts them on Mondrian', async () => {
    const old = {
      version: 1,
      state: {
        maps: { m1: { id: 'm1', title: 'Old map', nodes: {}, createdAt: 1, updatedAt: 1 } },
        order: ['m1'],
        seeded: true,
      },
    };
    // Changing state writes to storage, so do it before putting the old save in place.
    act(() => useMaps.setState({ themeId: 'sorbet' }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(old));
    await act(async () => {
      await useMaps.persist.rehydrate();
    });
    expect(useMaps.getState().maps.m1.title).toBe('Old map');
    expect(useMaps.getState().themeId).toBe('mondrian');
  });
});
