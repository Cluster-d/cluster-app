/**
 * "Primary" design tokens, after the Bauhaus and De Stijl painters: warm white
 * paper, black ink outlines, and flat planes of red, yellow and blue.
 */
export const colors = {
  bg: '#f6f2e9',
  bgDeep: '#ece6d8',
  surface: '#ffffff',
  surfaceSolid: '#ffffff',
  surfaceRaised: '#efe9dc',
  border: 'rgba(20, 20, 20, 0.14)',
  borderStrong: '#141414',
  ink: '#141414',
  text: '#141414',
  textDim: '#4a463f',
  textMuted: '#857f73',
  accent: '#ffc800',
  accentInk: '#141414',
  /** Text links and small actions on white, where yellow would not read. */
  link: '#1f56e0',
  danger: '#d92d26',
  grid: 'rgba(20, 20, 20, 0.16)',
} as const;

/** A hard, offset shadow in ink, like a print block. */
export const hardShadow = (offset = 4) => `${offset}px ${offset}px 0 ${colors.ink}`;

/** Node colours: shades of the three primaries, plus green and ink. */
export const palette = [
  { name: 'Signal red', hex: '#d92d26' },
  { name: 'Primary yellow', hex: '#ffc800' },
  { name: 'Primary blue', hex: '#1f56e0' },
  { name: 'Coral red', hex: '#ff6b5e' },
  { name: 'Lemon', hex: '#ffe45c' },
  { name: 'Sky blue', hex: '#5b9bff' },
  { name: 'Brick red', hex: '#a8231e' },
  { name: 'Mustard', hex: '#e8a200' },
  { name: 'Navy', hex: '#12307f' },
  { name: 'Green', hex: '#1e9e4a' },
  { name: 'Ink', hex: '#141414' },
] as const;

export const DEFAULT_NODE_COLOR = palette[0].hex;

/** Cycle through the palette so each new cluster gets its own colour. */
export function nextClusterColor(usedCount: number): string {
  return palette[usedCount % palette.length].hex;
}

export const fonts = {
  display: 'Outfit_700Bold',
  displayHeavy: 'Outfit_800ExtraBold',
  body: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const space = (n: number) => n * 4;
