import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Home from '../../app/index';
import MapScreen from '../../app/map/[id]';
import { sampleMap } from '../model/graph';
import { useMaps } from '../store/useMaps';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: { id?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => mockParams,
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const renderWith = (ui: React.ReactElement) =>
  render(
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>
    </GestureHandlerRootView>,
  );
const state = () => useMaps.getState();

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  useMaps.setState({ maps: {}, order: [], seeded: false, histories: {}, hydrated: true });
});

describe('Home', () => {
  it('offers the sample map on first launch', async () => {
    await renderWith(<Home />);
    expect(screen.getByText('Weekend plans')).toBeTruthy();
    expect(state().seeded).toBe(true);
  });

  it('creates a map and opens it', async () => {
    useMaps.setState({ seeded: true });
    await renderWith(<Home />);
    expect(screen.getByTestId('home-empty')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('new-map'));
    await fireEvent.changeText(screen.getByTestId('prompt-input'), 'Garden ideas');
    await fireEvent.press(screen.getByTestId('prompt-save'));
    const [id] = state().order;
    expect(state().maps[id].title).toBe('Garden ideas');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/map/[id]', params: { id } });
  });

  it('asks before deleting a map', async () => {
    await renderWith(<Home />);
    await fireEvent.press(screen.getByLabelText('More for Weekend plans'));
    await fireEvent.press(screen.getByTestId('delete-map'));
    expect(screen.getByText('Delete “Weekend plans”?')).toBeTruthy();
    expect(state().order).toHaveLength(1);
    await fireEvent.press(screen.getByTestId('confirm-delete-map'));
    expect(state().order).toHaveLength(0);
  });
});

describe('Map screen', () => {
  beforeEach(() => {
    const m = sampleMap(Date.now());
    useMaps.setState({ maps: { [m.id]: m }, order: [m.id], seeded: true });
    mockParams = { id: m.id };
  });

  it('draws every node of the map', async () => {
    await renderWith(<MapScreen />);
    expect(screen.getByTestId('node-n_root')).toBeTruthy();
    expect(screen.getByTestId('node-n_hike')).toBeTruthy();
    expect(screen.getByText('9 ideas')).toBeTruthy();
  });

  it('adds a new cluster, and undo takes it away again', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('new-cluster'));
    expect(screen.getByText('A new centre for related ideas')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('node-label-input'), 'Holidays');
    await fireEvent.press(screen.getByTestId('node-save'));
    // On the canvas, and selected in the action dock.
    expect(screen.getAllByText('Holidays')).toHaveLength(2);
    expect(screen.getByText('10 ideas')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('undo'));
    expect(screen.queryAllByText('Holidays')).toHaveLength(0);
    await fireEvent.press(screen.getByTestId('redo'));
    expect(screen.getAllByText('Holidays').length).toBeGreaterThan(0);
  });

  it('switches to the outline and back to a node on the map', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('view-outline'));
    expect(screen.getByTestId('outline')).toBeTruthy();
    await fireEvent.press(screen.getByText('Brunch'));
    // Back on the map, with Brunch selected in the action dock.
    expect(screen.getByTestId('canvas')).toBeTruthy();
    expect(screen.getByTestId('action-dock')).toBeTruthy();
  });

  it('deletes a branch with an undo offer', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('view-outline'));
    await fireEvent.press(screen.getByText('Saturday'));
    await fireEvent.press(screen.getByTestId('dock-delete'));
    expect(screen.queryByTestId('node-n_sat')).toBeNull();
    expect(screen.queryByTestId('node-n_hike')).toBeNull();
    expect(screen.getByText('Deleted “Saturday” and 2 ideas')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('toast-action'));
    expect(screen.getByTestId('node-n_hike')).toBeTruthy();
  });

  it('adds an idea under the selected node with its colour family', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('view-outline'));
    await fireEvent.press(screen.getByText('Sunday'));
    await fireEvent.press(screen.getByTestId('dock-add'));
    expect(screen.getByText('Branching from “Sunday”')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('node-label-input'), 'Movie night');
    await fireEvent.press(screen.getByTestId('node-save'));
    const m = state().maps.m_sample;
    const added = Object.values(m.nodes).find((n) => n.label === 'Movie night')!;
    expect(added.parentId).toBe('n_sun');
    expect(added.color).not.toBe(m.nodes.n_root.color);
  });

  it('folds everything from the options sheet', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('more'));
    await fireEvent.press(screen.getByText('Fold everything'));
    expect(screen.queryByTestId('node-n_sat')).toBeNull();
    expect(screen.getByTestId('node-n_root')).toBeTruthy();
  });

  it('renames the map from its title', async () => {
    await renderWith(<MapScreen />);
    await fireEvent.press(screen.getByTestId('map-title'));
    await fireEvent.changeText(screen.getByTestId('prompt-input'), 'Big weekend');
    await fireEvent.press(screen.getByTestId('prompt-save'));
    expect(screen.getByText('Big weekend')).toBeTruthy();
  });

  it('explains when a map is gone', async () => {
    mockParams = { id: 'nope' };
    await renderWith(<MapScreen />);
    expect(screen.getByText('This map no longer exists.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Back to maps'));
    expect(mockBack).toHaveBeenCalled();
  });
});
