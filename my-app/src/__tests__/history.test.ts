import { canRedo, canUndo, createHistory, push, redo, undo } from '../model/history';

describe('undo history', () => {
  it('starts empty and records changes', () => {
    let h = createHistory(1);
    expect(canUndo(h)).toBe(false);
    h = push(h, 2);
    h = push(h, 3);
    expect(h.present).toBe(3);
    expect(h.past).toEqual([1, 2]);
  });

  it('can undo the very first change (the old app could not)', () => {
    const h = undo(push(createHistory('empty'), 'one node'));
    expect(h.present).toBe('empty');
  });

  it('undoes and redoes in order, and a new change clears redo', () => {
    let h = push(push(createHistory('a'), 'b'), 'c');
    h = undo(undo(h));
    expect(h.present).toBe('a');
    expect(canRedo(h)).toBe(true);
    h = redo(h);
    expect(h.present).toBe('b');
    h = push(h, 'x');
    expect(canRedo(h)).toBe(false);
    expect(h.past).toEqual(['a', 'b']);
  });

  it('ignores no-op pushes and empty undo/redo', () => {
    const h = createHistory({ v: 1 });
    expect(push(h, h.present)).toBe(h);
    expect(undo(h)).toBe(h);
    expect(redo(h)).toBe(h);
  });

  it('caps the stack', () => {
    let h = createHistory(0);
    for (let i = 1; i <= 10; i++) h = push(h, i, 4);
    expect(h.past).toEqual([6, 7, 8, 9]);
  });
});
