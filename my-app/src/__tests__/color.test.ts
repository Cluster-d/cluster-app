import {
  childColor,
  contrastRatio,
  hexToRgb,
  isHexColor,
  lighten,
  mix,
  normalizeHex,
  readableTextColor,
  rgbToHex,
  withAlpha,
} from '../model/color';
import { palette } from '../theme';

describe('color helpers', () => {
  it('parses and normalises hex colours', () => {
    expect(isHexColor('#abc')).toBe(true);
    expect(isHexColor('zzz')).toBe(false);
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(hexToRgb('#ff8000')).toEqual({ r: 255, g: 128, b: 0 });
    expect(rgbToHex({ r: 300, g: -4, b: 15.6 })).toBe('#ff0010');
    expect(() => normalizeHex('nope')).toThrow();
  });

  it('mixes and lightens', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#000000', '#ffffff', 2)).toBe('#ffffff');
    expect(lighten('#000000', 0)).toBe('#000000');
    expect(withAlpha('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
  });

  it('picks readable text for every palette colour', () => {
    for (const { hex } of palette) {
      const text = readableTextColor(hex);
      expect(contrastRatio(hex, text)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('makes child colours lighter than the parent, but never white', () => {
    const parent = '#7c8cff';
    const child = childColor(parent, 0);
    const grandchild = childColor(child, 1);
    const lum = (h: string) => hexToRgb(h).r + hexToRgb(h).g + hexToRgb(h).b;
    expect(lum(child)).toBeGreaterThan(lum(parent));
    expect(lum(grandchild)).toBeGreaterThan(lum(child));
    expect(childColor(parent, 50)).not.toBe('#ffffff');
  });
});
