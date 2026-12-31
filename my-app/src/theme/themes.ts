import { hexToRgb, isHexColor, normalizeHex, withAlpha } from '../model/color';

/**
 * A theme changes the whole look of the app: colours, type, the shape of the
 * idea blocks, how links are drawn, corners, lines and shadows.
 *
 * Every palette has the same 12 slots, so a node keeps its place when the theme
 * changes: slot 0 stays the theme's "first" colour, slot 2 its "third", and so on.
 */
export type ThemeId = 'mondrian' | 'bauhaus' | 'blueprint' | 'sorbet' | 'chalkboard' | 'night';

export interface Swatch {
  name: string;
  hex: string;
}

export interface Theme {
  id: ThemeId;
  name: string;
  description: string;
  dark: boolean;
  colors: {
    bg: string;
    bgDeep: string;
    surface: string;
    surfaceRaised: string;
    border: string;
    ink: string;
    text: string;
    textDim: string;
    textMuted: string;
    accent: string;
    accentInk: string;
    link: string;
    danger: string;
    dangerInk: string;
    /** Background of the outline's count badge and similar chips. */
    chip: string;
    /** Toasts. */
    toast: string;
    toastText: string;
    toastAction: string;
    backdrop: string;
  };
  /** 12 colours: 0-2 lead colours, 3-8 their shades, 9-11 neutrals. */
  palette: readonly Swatch[];
  fonts: { display: string; displayHeavy: string; body: string; bodySemi: string; bodyBold: string };
  chrome: {
    radius: { sm: number; md: number; lg: number; pill: number };
    /** Border width of buttons, cards, sheets and the dock. */
    line: number;
    /** Shadow for raised controls, or undefined for none. */
    shadow: (size: number) => string | undefined;
    sheetTop: 'stripe' | 'grabber';
    header: 'mondrian' | 'logo';
    borderStyle: 'solid' | 'dashed';
  };
  ground: { kind: 'plain' | 'dots' | 'grid'; color: string; cell: number };
  node: {
    shape: 'circle' | 'square' | 'squircle' | 'rounded';
    fill: 'solid' | 'tint';
    border: 'ink' | 'node' | 'none';
    borderWidth: (depth: number) => number;
    borderStyle: 'solid' | 'dashed';
    shadow: (color: string, depth: number) => string | undefined;
    /** 'auto' picks dark or light text by contrast with the fill. */
    label: 'auto' | string;
    labelFont: 'display' | 'body';
    ring: string;
    ringStyle: 'solid' | 'dashed';
  };
  /** Extra motion: a comet trail behind a node while it is dragged. */
  effects?: { comet?: boolean };
  link: {
    style: 'arc' | 'elbow' | 'curve';
    color: 'ink' | 'node';
    width: number;
    dash?: string;
    opacity: number;
  };
}

const MONDRIAN: Theme = {
  id: 'mondrian',
  name: 'Mondrian',
  description: 'Square blocks of red, yellow and blue held by thick black lines.',
  dark: false,
  colors: {
    bg: '#f4f1ea',
    bgDeep: '#e9e5dc',
    surface: '#fbfaf6',
    surfaceRaised: '#e9e5dc',
    border: 'rgba(17, 17, 17, 0.14)',
    ink: '#111111',
    text: '#111111',
    textDim: '#47443e',
    textMuted: '#837e74',
    accent: '#f5c518',
    accentInk: '#111111',
    link: '#1d3f9e',
    danger: '#d42a23',
    dangerInk: '#fbfaf6',
    chip: '#e9e5dc',
    toast: '#111111',
    toastText: '#fbfaf6',
    toastAction: '#f5c518',
    backdrop: 'rgba(17, 17, 17, 0.35)',
  },
  palette: [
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
  ],
  fonts: {
    display: 'Outfit_700Bold',
    displayHeavy: 'Outfit_800ExtraBold',
    body: 'Manrope_500Medium',
    bodySemi: 'Manrope_600SemiBold',
    bodyBold: 'Manrope_700Bold',
  },
  chrome: {
    radius: { sm: 0, md: 0, lg: 0, pill: 0 },
    line: 3,
    shadow: () => undefined,
    sheetTop: 'stripe',
    header: 'mondrian',
    borderStyle: 'solid',
  },
  ground: { kind: 'plain', color: 'transparent', cell: 28 },
  node: {
    shape: 'square',
    fill: 'solid',
    border: 'ink',
    borderWidth: (d) => (d === 0 ? 5 : d === 1 ? 4 : 3),
    borderStyle: 'solid',
    shadow: () => undefined,
    label: 'auto',
    labelFont: 'body',
    ring: '#111111',
    ringStyle: 'solid',
  },
  link: { style: 'elbow', color: 'ink', width: 4, opacity: 1 },
};

const BAUHAUS: Theme = {
  id: 'bauhaus',
  name: 'Bauhaus Pop',
  description: 'Round, bold primaries with ink outlines and print-block shadows.',
  dark: false,
  colors: {
    bg: '#f6f2e9',
    bgDeep: '#ece6d8',
    surface: '#ffffff',
    surfaceRaised: '#efe9dc',
    border: 'rgba(20, 20, 20, 0.14)',
    ink: '#141414',
    text: '#141414',
    textDim: '#4a463f',
    textMuted: '#857f73',
    accent: '#ffc800',
    accentInk: '#141414',
    link: '#1f56e0',
    danger: '#d92d26',
    dangerInk: '#d92d26',
    chip: '#efe9dc',
    toast: '#141414',
    toastText: '#ffffff',
    toastAction: '#ffc800',
    backdrop: 'rgba(20, 20, 20, 0.35)',
  },
  palette: [
    { name: 'Signal red', hex: '#d92d26' },
    { name: 'Primary yellow', hex: '#ffc800' },
    { name: 'Primary blue', hex: '#1f56e0' },
    { name: 'Coral red', hex: '#ff6b5e' },
    { name: 'Lemon', hex: '#ffe45c' },
    { name: 'Sky blue', hex: '#5b9bff' },
    { name: 'Brick red', hex: '#a8231e' },
    { name: 'Mustard', hex: '#e8a200' },
    { name: 'Navy', hex: '#12307f' },
    { name: 'White', hex: '#ffffff' },
    { name: 'Green', hex: '#1e9e4a' },
    { name: 'Ink', hex: '#141414' },
  ],
  fonts: {
    display: 'Outfit_700Bold',
    displayHeavy: 'Outfit_800ExtraBold',
    body: 'Manrope_500Medium',
    bodySemi: 'Manrope_600SemiBold',
    bodyBold: 'Manrope_700Bold',
  },
  chrome: {
    radius: { sm: 10, md: 14, lg: 20, pill: 999 },
    line: 2,
    shadow: (n) => `${n}px ${n}px 0 #141414`,
    sheetTop: 'grabber',
    header: 'logo',
    borderStyle: 'solid',
  },
  ground: { kind: 'dots', color: 'rgba(20, 20, 20, 0.16)', cell: 28 },
  node: {
    shape: 'circle',
    fill: 'solid',
    border: 'ink',
    borderWidth: (d) => (d === 0 ? 3 : 2.5),
    borderStyle: 'solid',
    shadow: (_c, d) => {
      const n = d === 0 ? 5 : d === 1 ? 4 : 3;
      return `${n}px ${n}px 0 #141414`;
    },
    label: 'auto',
    labelFont: 'body',
    ring: '#141414',
    ringStyle: 'dashed',
  },
  link: { style: 'arc', color: 'ink', width: 2.5, opacity: 1 },
};

const BLUEPRINT: Theme = {
  id: 'blueprint',
  name: 'Blueprint',
  description: 'White technical lines and mono type on deep drafting blue.',
  dark: true,
  colors: {
    bg: '#123a7a',
    bgDeep: '#0d2c5e',
    surface: '#0f3168',
    surfaceRaised: '#184589',
    border: 'rgba(220, 235, 255, 0.25)',
    ink: '#e8f1ff',
    text: '#f2f7ff',
    textDim: '#b7cdf0',
    textMuted: '#87a5d6',
    accent: '#ffd25a',
    accentInk: '#0d2c5e',
    link: '#ffd25a',
    danger: '#ff8a7a',
    dangerInk: '#ff8a7a',
    chip: '#184589',
    toast: '#e8f1ff',
    toastText: '#0d2c5e',
    toastAction: '#1d58b8',
    backdrop: 'rgba(5, 20, 50, 0.55)',
  },
  palette: [
    { name: 'Draft white', hex: '#f2f7ff' },
    { name: 'Pencil yellow', hex: '#ffd25a' },
    { name: 'Cyan', hex: '#6fe3ff' },
    { name: 'Rose', hex: '#ff9fb5' },
    { name: 'Butter', hex: '#fff1a8' },
    { name: 'Ice', hex: '#b9f1ff' },
    { name: 'Coral', hex: '#ff8a7a' },
    { name: 'Amber', hex: '#ffb347' },
    { name: 'Teal', hex: '#4fd1c5' },
    { name: 'Mint', hex: '#a8f0c6' },
    { name: 'Lilac', hex: '#c9b6ff' },
    { name: 'Steel', hex: '#9fb8de' },
  ],
  fonts: {
    display: 'IBMPlexMono_700Bold',
    displayHeavy: 'IBMPlexMono_700Bold',
    body: 'IBMPlexMono_400Regular',
    bodySemi: 'IBMPlexMono_500Medium',
    bodyBold: 'IBMPlexMono_600SemiBold',
  },
  chrome: {
    radius: { sm: 2, md: 3, lg: 4, pill: 4 },
    line: 1.5,
    shadow: () => undefined,
    sheetTop: 'grabber',
    header: 'logo',
    borderStyle: 'solid',
  },
  ground: { kind: 'grid', color: 'rgba(220, 235, 255, 0.14)', cell: 24 },
  node: {
    shape: 'rounded',
    fill: 'tint',
    border: 'node',
    borderWidth: (d) => (d === 0 ? 2.5 : 1.5),
    borderStyle: 'solid',
    shadow: () => undefined,
    label: '#f2f7ff',
    labelFont: 'body',
    ring: '#ffd25a',
    ringStyle: 'dashed',
  },
  link: { style: 'elbow', color: 'node', width: 1.5, opacity: 0.9 },
};

const SORBET: Theme = {
  id: 'sorbet',
  name: 'Sorbet',
  description: 'Soft pastel pebbles, rounded type and gentle curved stems.',
  dark: false,
  colors: {
    bg: '#fff6ef',
    bgDeep: '#fde9de',
    surface: '#ffffff',
    surfaceRaised: '#fbeee6',
    border: 'rgba(122, 82, 96, 0.14)',
    ink: '#5b3a46',
    text: '#4a2f39',
    textDim: '#7d5d68',
    textMuted: '#a98d96',
    accent: '#ff8fa3',
    accentInk: '#4a2f39',
    link: '#d4587a',
    danger: '#e0566c',
    dangerInk: '#e0566c',
    chip: '#fde9de',
    toast: '#4a2f39',
    toastText: '#fff6ef',
    toastAction: '#ffb3c1',
    backdrop: 'rgba(74, 47, 57, 0.3)',
  },
  palette: [
    { name: 'Strawberry', hex: '#ffb3c1' },
    { name: 'Lemon sorbet', hex: '#ffe8a3' },
    { name: 'Blueberry', hex: '#b9cdfb' },
    { name: 'Peach', hex: '#ffc9a8' },
    { name: 'Pistachio', hex: '#cdeac0' },
    { name: 'Lavender', hex: '#d9c8f5' },
    { name: 'Raspberry', hex: '#f28ba0' },
    { name: 'Apricot', hex: '#ffb77d' },
    { name: 'Periwinkle', hex: '#97b3f5' },
    { name: 'Vanilla', hex: '#fffaf2' },
    { name: 'Mint', hex: '#b8ecdc' },
    { name: 'Cocoa', hex: '#8c6a5c' },
  ],
  fonts: {
    display: 'Nunito_800ExtraBold',
    displayHeavy: 'Nunito_900Black',
    body: 'Nunito_600SemiBold',
    bodySemi: 'Nunito_700Bold',
    bodyBold: 'Nunito_800ExtraBold',
  },
  chrome: {
    radius: { sm: 14, md: 20, lg: 28, pill: 999 },
    line: 0,
    shadow: (n) => `0 ${n + 2}px ${n * 4}px rgba(122, 82, 96, 0.16)`,
    sheetTop: 'grabber',
    header: 'logo',
    borderStyle: 'solid',
  },
  ground: { kind: 'plain', color: 'transparent', cell: 28 },
  node: {
    shape: 'squircle',
    fill: 'solid',
    border: 'none',
    borderWidth: () => 0,
    borderStyle: 'solid',
    shadow: (c, d) => `0 ${d === 0 ? 10 : 6}px ${d === 0 ? 24 : 16}px ${withAlpha(darkenHex(c), 0.35)}`,
    label: 'auto',
    labelFont: 'body',
    ring: '#d4587a',
    ringStyle: 'solid',
  },
  link: { style: 'curve', color: 'node', width: 4, opacity: 0.9 },
};

const CHALKBOARD: Theme = {
  id: 'chalkboard',
  name: 'Chalkboard',
  description: 'Hand-written chalk outlines on a dark green slate.',
  dark: true,
  colors: {
    bg: '#22362c',
    bgDeep: '#1a2b22',
    surface: '#2a4135',
    surfaceRaised: '#33503f',
    border: 'rgba(240, 238, 226, 0.22)',
    ink: '#f0eee2',
    text: '#f3f1e6',
    textDim: '#c9cdbd',
    textMuted: '#97a294',
    accent: '#f4e38c',
    accentInk: '#22362c',
    link: '#f4e38c',
    danger: '#f2a7b8',
    dangerInk: '#f2a7b8',
    chip: '#33503f',
    toast: '#f0eee2',
    toastText: '#22362c',
    toastAction: '#a1532f',
    backdrop: 'rgba(10, 20, 15, 0.5)',
  },
  palette: [
    { name: 'Chalk white', hex: '#f3f1e6' },
    { name: 'Chalk yellow', hex: '#f4e38c' },
    { name: 'Chalk blue', hex: '#9fd3f0' },
    { name: 'Chalk pink', hex: '#f2a7b8' },
    { name: 'Chalk lime', hex: '#d6ec8f' },
    { name: 'Chalk sky', hex: '#c2e6f7' },
    { name: 'Chalk red', hex: '#ee8f86' },
    { name: 'Chalk orange', hex: '#f6b886' },
    { name: 'Chalk lilac', hex: '#c9b4ea' },
    { name: 'Chalk green', hex: '#b8e0a0' },
    { name: 'Chalk peach', hex: '#f7cfb4' },
    { name: 'Chalk grey', hex: '#bcc4b8' },
  ],
  fonts: {
    display: 'Caveat_700Bold',
    displayHeavy: 'Caveat_700Bold',
    body: 'Nunito_600SemiBold',
    bodySemi: 'Nunito_700Bold',
    bodyBold: 'Nunito_800ExtraBold',
  },
  chrome: {
    radius: { sm: 8, md: 12, lg: 16, pill: 999 },
    line: 2,
    shadow: () => undefined,
    sheetTop: 'grabber',
    header: 'logo',
    borderStyle: 'dashed',
  },
  ground: { kind: 'plain', color: 'transparent', cell: 28 },
  node: {
    shape: 'circle',
    fill: 'tint',
    border: 'node',
    borderWidth: (d) => (d === 0 ? 3.5 : 2.5),
    borderStyle: 'dashed',
    shadow: () => undefined,
    label: '#f3f1e6',
    labelFont: 'display',
    ring: '#f4e38c',
    ringStyle: 'solid',
  },
  link: { style: 'arc', color: 'node', width: 2.5, dash: '7 6', opacity: 0.9 },
};

const NIGHT: Theme = {
  id: 'night',
  name: 'Night',
  description: 'Soft greys on near-black, with comet trails as you drag.',
  dark: true,
  colors: {
    bg: '#121212',
    bgDeep: '#0b0b0b',
    surface: '#1c1c1c',
    surfaceRaised: '#262626',
    border: 'rgba(255, 255, 255, 0.12)',
    ink: '#e6e6e6',
    text: '#ededed',
    textDim: '#b0b0b0',
    textMuted: '#7a7a7a',
    accent: '#e6e6e6',
    accentInk: '#121212',
    link: '#d0d0d0',
    danger: '#d9d9d9',
    dangerInk: '#d9d9d9',
    chip: '#262626',
    toast: '#e6e6e6',
    toastText: '#121212',
    toastAction: '#444444',
    backdrop: 'rgba(0, 0, 0, 0.6)',
  },
  palette: [
    { name: 'Chalk', hex: '#e8e8e8' },
    { name: 'Silver', hex: '#bdbdbd' },
    { name: 'Pewter', hex: '#8a8a8a' },
    { name: 'Snow', hex: '#f7f7f7' },
    { name: 'Ash', hex: '#a3a3a3' },
    { name: 'Steel', hex: '#6b6b6b' },
    { name: 'Mist', hex: '#d6d6d6' },
    { name: 'Stone', hex: '#969696' },
    { name: 'Graphite', hex: '#575757' },
    { name: 'Fog', hex: '#cfcfcf' },
    { name: 'Slate', hex: '#858585' },
    { name: 'Charcoal', hex: '#3d3d3d' },
  ],
  fonts: {
    display: 'Outfit_700Bold',
    displayHeavy: 'Outfit_800ExtraBold',
    body: 'Manrope_500Medium',
    bodySemi: 'Manrope_600SemiBold',
    bodyBold: 'Manrope_700Bold',
  },
  chrome: {
    radius: { sm: 10, md: 14, lg: 20, pill: 999 },
    line: 1,
    shadow: () => undefined,
    sheetTop: 'grabber',
    header: 'logo',
    borderStyle: 'solid',
  },
  ground: { kind: 'plain', color: 'transparent', cell: 28 },
  effects: { comet: true },
  node: {
    shape: 'circle',
    fill: 'solid',
    border: 'none',
    borderWidth: () => 0,
    borderStyle: 'solid',
    shadow: (_c, d) => (d === 0 ? '0 0 0 6px rgba(255, 255, 255, 0.06)' : undefined),
    label: 'auto',
    labelFont: 'body',
    ring: '#ededed',
    ringStyle: 'solid',
  },
  link: { style: 'curve', color: 'node', width: 2.5, opacity: 0.6 },
};

function darkenHex(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return `#${[r, g, b]
    .map((v) =>
      Math.round(v * 0.6)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

export const THEMES: readonly Theme[] = [MONDRIAN, BAUHAUS, BLUEPRINT, SORBET, CHALKBOARD, NIGHT];
export const DEFAULT_THEME_ID: ThemeId = 'mondrian';

export function getTheme(id: string | undefined | null): Theme {
  return THEMES.find((t) => t.id === id) ?? MONDRIAN;
}

/** Every slot colour of every theme, for mapping a stored colour into another theme. */
const SLOT_OF = new Map<string, number>();
for (const t of THEMES) t.palette.forEach((s, i) => SLOT_OF.has(s.hex) || SLOT_OF.set(s.hex, i));

/**
 * The colour to draw a stored node colour in, under `theme`. A colour from any
 * theme's palette maps to the same slot in this theme; anything else (older
 * maps) maps to the nearest colour in this theme's palette.
 */
export function resolveColor(hex: string, theme: Theme): string {
  if (!isHexColor(hex)) return theme.palette[0].hex;
  const h = normalizeHex(hex);
  const slot = SLOT_OF.get(h);
  if (slot !== undefined) return theme.palette[slot % theme.palette.length].hex;
  const c = hexToRgb(h);
  let best = theme.palette[0].hex;
  let bestD = Infinity;
  for (const s of theme.palette) {
    const p = hexToRgb(s.hex);
    const d = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = s.hex;
    }
  }
  return best;
}

/** Cycle through the first nine colours (the leads and their shades) for new clusters. */
export function nextClusterColor(theme: Theme, usedCount: number): string {
  return theme.palette[usedCount % 9].hex;
}
