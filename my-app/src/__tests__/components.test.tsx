import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { arcPath, curvePath, elbowPath } from '../components/LinkLayer';
import MapCard from '../components/MapCard';
import NodeSheet from '../components/NodeSheet';
import { labelFontSize } from '../components/NodeOrb';
import Outline from '../components/Outline';
import Toast from '../components/Toast';
import { addChild, addRoot, createMap, sampleMap, toggleCollapsed } from '../model/graph';
import type { ClusterMap } from '../model/types';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const wrap = async (ui: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>);

function smallMap(): ClusterMap {
  let m = createMap('Small', 0, 'm');
  m = addRoot(m, { label: 'Root', color: '#1f56e0' }, { x: 0, y: 0 }, 'r').map;
  m = addChild(m, 'r', { label: 'Child', note: 'A note' }, 'c').map;
  m = addChild(m, 'c', { label: 'Grandchild' }, 'g').map;
  return m;
}

describe('NodeSheet', () => {
  it('keeps Add disabled until there is a label, then submits the values', async () => {
    const onSubmit = jest.fn();
    await wrap(
      <NodeSheet
        mode={{ kind: 'child', parentId: 'r' }}
        map={smallMap()}
        onSubmit={onSubmit}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByText('New idea')).toBeTruthy();
    expect(screen.getByText('Branching from “Root”')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('node-save'));
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId('node-label-input'), '  Picnic  ');
    await fireEvent.press(screen.getByTestId('swatch-#ef5a2f'));
    await fireEvent.press(screen.getByTestId('node-save'));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ label: '  Picnic  ', color: '#ef5a2f' }));
  });

  it('defaults a new child to "match branch" (no colour)', async () => {
    const onSubmit = jest.fn();
    await wrap(
      <NodeSheet
        mode={{ kind: 'child', parentId: 'r' }}
        map={smallMap()}
        onSubmit={onSubmit}
        onClose={jest.fn()}
      />,
    );
    await fireEvent.changeText(screen.getByTestId('node-label-input'), 'X');
    await fireEvent(screen.getByTestId('node-label-input'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ color: null }));
  });

  it('edits an existing node and offers to recolour its branch', async () => {
    const onSubmit = jest.fn();
    const onDelete = jest.fn();
    await wrap(
      <NodeSheet
        mode={{ kind: 'edit', id: 'c' }}
        map={smallMap()}
        onSubmit={onSubmit}
        onClose={jest.fn()}
        onDelete={onDelete}
      />,
    );
    expect(screen.getByDisplayValue('Child')).toBeTruthy();
    expect(screen.getByDisplayValue('A note')).toBeTruthy();
    expect(screen.queryByTestId('apply-branch-switch')).toBeNull();
    await fireEvent.press(screen.getByTestId('swatch-#3a6fd8'));
    await fireEvent(screen.getByTestId('apply-branch-switch'), 'valueChange', true);
    await fireEvent.press(screen.getByTestId('node-save'));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Child', color: '#3a6fd8', applyToBranch: true }),
    );
    await fireEvent.press(screen.getByTestId('node-delete'));
    expect(onDelete).toHaveBeenCalledWith('c');
  });

  it('renders nothing without a mode', async () => {
    await wrap(<NodeSheet mode={null} map={smallMap()} onSubmit={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId('node-sheet')).toBeNull();
  });
});

describe('Outline', () => {
  it('lists nodes with notes, and folds and opens them', async () => {
    const onToggle = jest.fn();
    const onOpen = jest.fn();
    await wrap(
      <Outline map={smallMap()} topInset={0} bottomInset={0} onToggle={onToggle} onOpenNode={onOpen} />,
    );
    expect(screen.getByText('Root')).toBeTruthy();
    expect(screen.getByText('Grandchild')).toBeTruthy();
    expect(screen.getByText('A note')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Fold Child'));
    expect(onToggle).toHaveBeenCalledWith('c');
    await fireEvent.press(screen.getByText('Grandchild'));
    expect(onOpen).toHaveBeenCalledWith('g');
  });

  it('hides folded children and shows how many', async () => {
    const m = toggleCollapsed(smallMap(), 'c');
    await wrap(<Outline map={m} topInset={0} bottomInset={0} onToggle={jest.fn()} onOpenNode={jest.fn()} />);
    expect(screen.queryByText('Grandchild')).toBeNull();
    expect(screen.getByLabelText('Unfold Child')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('explains an empty map', async () => {
    await wrap(
      <Outline
        map={createMap('E')}
        topInset={0}
        bottomInset={0}
        onToggle={jest.fn()}
        onOpenNode={jest.fn()}
      />,
    );
    expect(screen.getByText(/Nothing here yet/)).toBeTruthy();
  });
});

describe('Toast', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs its action and dismisses', async () => {
    const onAction = jest.fn();
    const onDismiss = jest.fn();
    await wrap(
      <Toast toast={{ id: 1, text: 'Deleted', actionLabel: 'Undo', onAction }} onDismiss={onDismiss} />,
    );
    await fireEvent.press(screen.getByTestId('toast-action'));
    expect(onAction).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
  });

  it('dismisses itself after a while', async () => {
    const onDismiss = jest.fn();
    await wrap(<Toast toast={{ id: 2, text: 'Saved' }} onDismiss={onDismiss} duration={1000} />);
    await act(async () => void jest.advanceTimersByTime(1100));
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('MapCard', () => {
  it('shows the title and idea count, and opens or shows options', async () => {
    const onOpen = jest.fn();
    const onMore = jest.fn();
    const m = sampleMap(Date.now());
    await wrap(<MapCard map={m} width={180} onOpen={onOpen} onMore={onMore} />);
    expect(screen.getByText('Weekend plans')).toBeTruthy();
    expect(screen.getByText(/9 ideas/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('map-card-m_sample'));
    expect(onOpen).toHaveBeenCalled();
    await fireEvent(screen.getByTestId('map-card-m_sample'), 'longPress');
    expect(onMore).toHaveBeenCalled();
  });
});

describe('drawing helpers', () => {
  it('fits long labels by shrinking the font, with a floor', async () => {
    const short = labelFontSize('Hi', 44, 1);
    const long = labelFontSize('A much longer label than usual', 44, 1);
    expect(long).toBeLessThan(short);
    expect(labelFontSize('Supercalifragilisticexpialidocious', 31, 3)).toBe(9);
  });

  it('draws links as straight horizontal and vertical runs, like a Mondrian grid', async () => {
    expect(elbowPath(0, 0, 100, 40)).toBe('M 0 0 H 50 V 40 H 100');
    expect(elbowPath(0, 0, 30, -90)).toBe('M 0 0 V -45 H 30 V -90');
    expect(elbowPath(0, 0, 0, 0)).toBe('M 0 0 H 0');
    // Blocks that line up closely get one straight line, with no little step.
    expect(elbowPath(0, 0, 200, 10, 40, 30)).toBe('M 0 5 H 200');
    expect(elbowPath(0, 0, -12, 160, 40, 30)).toBe('M -6 0 V 160');
  });

  it('draws arcs and soft curves for the other themes', () => {
    // An arc bows to one side of the straight line.
    expect(arcPath(0, 0, 100, 0)).toBe('M 0 0 Q 50 14 100 0');
    // A curve leaves and arrives along the longer direction.
    expect(curvePath(0, 0, 100, 40)).toBe('M 0 0 C 50 0 50 40 100 40');
    expect(curvePath(0, 0, 20, 100)).toBe('M 0 0 C 0 50 20 50 20 100');
  });
});
