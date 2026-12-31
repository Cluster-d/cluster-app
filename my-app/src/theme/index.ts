/**
 * "Mondrian" design tokens, after Piet Mondrian's De Stijl paintings such as
 * Composition with Red, Blue and Yellow (1930): an off-white ground, thick
 * black lines, square corners, and flat blocks of red, yellow and blue.
 * No rounded corners, no shadows, no gradients.
 */
export const colors = {
  bg: '#f4f1ea',
  bgDeep: '#e9e5dc',
  surface: '#fbfaf6',
  surfaceSolid: '#fbfaf6',
  surfaceRaised: '#e9e5dc',
  border: 'rgba(17, 17, 17, 0.14)',
  borderStrong: '#111111',
  ink: '#111111',
  text: '#111111',
  textDim: '#47443e',
  textMuted: '#837e74',
  accent: '#f5c518',
  accentInk: '#111111',
  /** Text links and small actions, where yellow would not read. */
  link: '#1d3f9e',
  danger: '#d42a23',
  grid: 'rgba(17, 17, 17, 0.16)',
  red: '#d42a23',
  yellow: '#f5c518',
  blue: '#1d3f9e',
} as const;

/** Width of the black lines that divide everything, in points. */
export const LINE = 3;

/** Node colours: shades of Mondrian's three primaries, plus his white, grey and black. */
export const palette = [
  { name: 'Mondrian red', hex: '#d42a23' },
  { name: 'Mondrian yellow', hex: '#f5c518' },
  { name: 'Mondrian blue', hex: '#1d3f9e' },
  { name: 'Vermilion', hex: '#ef5a2f' },
  { name: 'Lemon', hex: '#fbe158' },
  { name: 'Cobalt', hex: '#3a6fd8' },
  { name: 'Crimson', hex: '#9c1f1a' },
  { name: 'Ochre', hex: '#d99a0b' },
  { name: 'Navy', hex: '#14285e' },
  { name: 'White', hex: '#fbfaf6' },
  { name: 'Grey', hex: '#c9c5bc' },
  { name: 'Black', hex: '#111111' },
] as const;

export const DEFAULT_NODE_COLOR = palette[0].hex;

/** Cycle through the three primaries first, so each new cluster gets its own colour. */
export function nextClusterColor(usedCount: number): string {
  return palette[usedCount % 9].hex;
}

export const fonts = {
  display: 'Outfit_700Bold',
  displayHeavy: 'Outfit_800ExtraBold',
  body: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

/** Mondrian has no curves: every corner is square. */
export const radius = { sm: 0, md: 0, lg: 0, pill: 0 } as const;
export const space = (n: number) => n * 4;
