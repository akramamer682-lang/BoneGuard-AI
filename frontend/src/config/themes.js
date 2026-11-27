export const THEME_STORAGE_KEY = 'boneguard_theme';
export const DEFAULT_THEME_ID = 'original';

/**
 * Centralized theme registry.
 * Add new themes here and mirror their CSS custom properties in src/styles/index.css.
 */
export const THEMES = [
  {
    id: 'original',
    name: 'Original Navy',
    description: 'Deep Navy & Clinical Blue',
    swatches: ['#021024', '#052659', '#5483B3', '#C1E8FF'],
  },
  {
    id: 'holst',
    name: 'Holst',
    description: 'Forest Green & Mint Botanical',
    swatches: ['#688F4D', '#88B06D', '#C6E6B3', '#F8FFF5'],
    paletteHex: {
      forestGreen: '#688F4D',
      sageGreen: '#88B06D',
      softGreen: '#A6CC8F',
      lightGreen: '#C6E6B3',
      paleGreen: '#DBF2CE',
      mintCream: '#EBFAE3',
      offWhite: '#F8FFF5',
    },
  },
];

export function isValidThemeId(id) {
  return THEMES.some((t) => t.id === id);
}

export function getThemeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}
