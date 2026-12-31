import { contrastRatio } from '../model/color';
import { DEFAULT_THEME_ID, THEMES, getTheme, nextClusterColor, nodeLook, resolveColor } from '../theme';

describe('themes', () => {
  it('offers six themes, Mondrian first and by default', () => {
    expect(THEMES).toHaveLength(6);
    expect(THEMES.map((t) => t.id)).toEqual([
      'mondrian',
      'bauhaus',
      'blueprint',
      'sorbet',
      'chalkboard',
      'night',
    ]);
    expect(DEFAULT_THEME_ID).toBe('mondrian');
    expect(getTheme('nope').id).toBe('mondrian');
    expect(getTheme(undefined).id).toBe('mondrian');
  });

  it('gives every theme 12 distinct colours', () => {
    for (const t of THEMES) {
      expect(t.palette).toHaveLength(12);
      expect(new Set(t.palette.map((s) => s.hex)).size).toBe(12);
    }
  });

  it('keeps the themes clearly different from each other', () => {
    const looks = THEMES.map(
      (t) => `${t.node.shape}/${t.node.fill}/${t.link.style}/${t.colors.bg}/${t.fonts.display}`,
    );
    expect(new Set(looks).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.colors.bg)).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.node.shape)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(THEMES.map((t) => t.link.style)).size).toBe(3);
    expect(THEMES.filter((t) => t.dark).length).toBe(3);
  });

  it('brings back the round, primary-colour look from before Mondrian', () => {
    const b = getTheme('bauhaus');
    expect(b.node.shape).toBe('circle');
    expect(b.link.style).toBe('arc');
    expect(b.ground.kind).toBe('dots');
    expect(b.palette.slice(0, 3).map((s) => s.hex)).toEqual(['#d92d26', '#ffc800', '#1f56e0']);
    expect(b.chrome.shadow(4)).toBe('4px 4px 0 #141414');
  });

  it('moves a node colour to the same place in another theme', () => {
    const mondrian = getTheme('mondrian');
    const blueprint = getTheme('blueprint');
    for (let i = 0; i < 12; i++) {
      expect(resolveColor(mondrian.palette[i].hex, blueprint)).toBe(blueprint.palette[i].hex);
      expect(resolveColor(blueprint.palette[i].hex, mondrian)).toBe(mondrian.palette[i].hex);
    }
  });

  it('maps an unknown colour to the nearest one in the theme', () => {
    const m = getTheme('mondrian');
    expect(resolveColor('#e00000', m)).toBe('#d42a23');
    expect(resolveColor('not a colour', m)).toBe(m.palette[0].hex);
  });

  it('cycles new clusters through the lead colours and their shades', () => {
    const s = getTheme('sorbet');
    expect(nextClusterColor(s, 0)).toBe(s.palette[0].hex);
    expect(nextClusterColor(s, 9)).toBe(s.palette[0].hex);
  });

  it('keeps every node label readable in every theme', () => {
    for (const t of THEMES) {
      for (const { hex } of t.palette) {
        for (const depth of [0, 2]) {
          const look = nodeLook(t, hex, depth);
          expect([t.id, hex, contrastRatio(look.fill, look.label) >= 4.5]).toEqual([t.id, hex, true]);
        }
      }
    }
  });

  it('keeps body text readable on every background', () => {
    for (const t of THEMES) {
      expect(contrastRatio(t.colors.bg, t.colors.text)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(t.colors.surface, t.colors.textDim)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.colors.toast, t.colors.toastText)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('draws nodes in each theme’s own shape', () => {
    expect(nodeLook(getTheme('mondrian'), '#d42a23', 0).corner(50)).toBe(0);
    expect(nodeLook(getTheme('bauhaus'), '#d92d26', 0).corner(50)).toBe(50);
    expect(nodeLook(getTheme('sorbet'), '#ffb3c1', 0).borderWidth).toBe(0);
    expect(nodeLook(getTheme('chalkboard'), '#f3f1e6', 1).borderStyle).toBe('dashed');
    // Tinted themes fill with a soft wash and outline in the node colour.
    const bp = nodeLook(getTheme('blueprint'), '#ffd25a', 1);
    expect(bp.fill).not.toBe('#ffd25a');
    expect(bp.borderColor).toBe('#ffd25a');
  });

  it('offers a grayscale night theme with no colour at all', () => {
    const n = getTheme('night');
    expect(n.dark).toBe(true);
    const grey = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);
    for (const s of n.palette) expect(grey(s.hex)).toBe(true);
    for (const c of [n.colors.bg, n.colors.surface, n.colors.text, n.colors.accent, n.colors.danger]) {
      expect(grey(c)).toBe(true);
    }
    // Mondrian red is drawn in the night theme's first grey.
    expect(resolveColor('#d42a23', n)).toBe('#e8e8e8');
  });
});
