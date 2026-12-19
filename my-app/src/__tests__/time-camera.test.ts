import { fitCamera, screenToWorld, zoomAround } from '../lib/camera';
import { plural, timeAgo } from '../lib/time';

describe('timeAgo', () => {
  const now = new Date(2026, 11, 19, 12, 0, 0).getTime();
  it.each([
    [10_000, 'just now'],
    [5 * 60_000, '5m ago'],
    [3 * 3_600_000, '3h ago'],
    [26 * 3_600_000, 'yesterday'],
    [4 * 86_400_000, '4d ago'],
  ])('%i ms ago reads %s', (ago, text) => {
    expect(timeAgo(now - ago, now)).toBe(text);
  });
  it('shows a date for older edits', () => {
    expect(timeAgo(new Date(2026, 2, 3).getTime(), now)).toBe('Mar 3');
    expect(timeAgo(new Date(2025, 2, 3).getTime(), now)).toBe('Mar 3, 2025');
  });
  it('pluralises', () => {
    expect(plural(1, 'idea')).toBe('1 idea');
    expect(plural(3, 'idea')).toBe('3 ideas');
  });
});

describe('camera maths', () => {
  it('fits bounds in the middle of the viewport, inside the insets', () => {
    const cam = fitCamera({ minX: -100, minY: -50, maxX: 100, maxY: 50 }, 400, 800, {
      top: 100,
      bottom: 100,
      left: 0,
      right: 0,
    });
    expect(cam.scale).toBeCloseTo(1.2);
    // The bounds' centre lands at the centre of the free area.
    expect(0 * cam.scale + cam.ox).toBeCloseTo(200);
    expect(0 * cam.scale + cam.oy).toBeCloseTo(400);
  });

  it('centres an empty map at scale 1', () => {
    expect(fitCamera(null, 300, 600)).toEqual({ ox: 150, oy: 300, scale: 1 });
  });

  it('never zooms out past the minimum for huge maps', () => {
    expect(fitCamera({ minX: 0, minY: 0, maxX: 100000, maxY: 10 }, 400, 800).scale).toBe(0.3);
  });

  it('keeps the focal point still when zooming', () => {
    const cam = { ox: 50, oy: 80, scale: 1 };
    const before = screenToWorld(cam, 200, 300);
    const after = zoomAround(cam, 2, 200, 300);
    const p = screenToWorld(after, 200, 300);
    expect(p.x).toBeCloseTo(before.x);
    expect(p.y).toBeCloseTo(before.y);
    expect(zoomAround(cam, 100, 0, 0).scale).toBe(2.5);
  });
});
