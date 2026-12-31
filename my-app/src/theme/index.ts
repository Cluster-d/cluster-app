import { useMemo } from 'react';

import { useMaps } from '../store/useMaps';
import { getTheme, type Theme } from './themes';

export * from './themes';

/** The current theme, chosen in the theme picker and saved with the maps. */
export function useTheme(): Theme {
  const id = useMaps((s) => s.themeId);
  return getTheme(id);
}

/** Build a component's styles for the current theme, rebuilt only when the theme changes. */
export function useStyles<T>(factory: (t: Theme) => T): T {
  const t = useTheme();
  return useMemo(() => factory(t), [factory, t]);
}

export const space = (n: number) => n * 4;
export * from './look';
