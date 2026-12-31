import { freshTrail, pushTrailPoint, TRAIL_POINTS, trailFalloff } from '../components/CometTrail';
import { getTheme, THEMES } from '../theme';

describe('comet trail', () => {
  it('starts with no length, all points on the node', () => {
    const h = freshTrail(5, -3, 4);
    expect(h).toEqual([5, -3, 5, -3, 5, -3, 5, -3]);
  });

  it('pushes the newest position to the front and drops the oldest', () => {
    let h = freshTrail(0, 0, 3);
    h = pushTrailPoint(h, 10, 0, 3);
    h = pushTrailPoint(h, 20, 5, 3);
    expect(h).toEqual([20, 5, 10, 0, 0, 0]);
    h = pushTrailPoint(h, 30, 5, 3);
    expect(h).toEqual([30, 5, 20, 5, 10, 0]);
  });

  it('fades and shrinks towards the end of the tail', () => {
    const head = trailFalloff(0);
    const mid = trailFalloff(Math.floor(TRAIL_POINTS / 2));
    const tail = trailFalloff(TRAIL_POINTS - 1);
    expect(head.opacity).toBe(1);
    expect(mid.opacity).toBeLessThan(head.opacity);
    expect(tail.opacity).toBe(0);
    expect(mid.scale).toBeLessThan(head.scale);
    expect(tail.scale).toBeGreaterThan(0);
  });

  it('is only on in the Night theme, which has a plain background', () => {
    expect(THEMES.filter((t) => t.effects?.comet).map((t) => t.id)).toEqual(['night']);
    expect(getTheme('night').ground.kind).toBe('plain');
  });
});
