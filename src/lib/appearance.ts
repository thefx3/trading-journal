export const THEMES = ["light", "dark", "system"] as const;
export const COLOR_PALETTES = ["blue", "sage", "amber"] as const;

export type Theme = (typeof THEMES)[number];
export type ColorPalette = (typeof COLOR_PALETTES)[number];

export function normalizeTheme(value: unknown): Theme {
  return THEMES.includes(value as Theme) ? (value as Theme) : "dark";
}

export function normalizeColorPalette(value: unknown): ColorPalette {
  return COLOR_PALETTES.includes(value as ColorPalette)
    ? (value as ColorPalette)
    : "blue";
}
