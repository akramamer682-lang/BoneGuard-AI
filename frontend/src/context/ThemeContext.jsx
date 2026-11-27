import { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_THEME_ID,
  THEMES,
  THEME_STORAGE_KEY,
  getThemeById,
  isValidThemeId,
} from '../config/themes';

const ThemeContext = createContext(null);

function readInitialTheme() {
  try {
    const saved = window.localStorage?.getItem(THEME_STORAGE_KEY);
    if (saved && isValidThemeId(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return DEFAULT_THEME_ID;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme);

  useEffect(() => {
    const resolved = isValidThemeId(theme) ? theme : DEFAULT_THEME_ID;
    document.documentElement.setAttribute('data-theme', resolved);
    try {
      window.localStorage?.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const setTheme = (nextTheme) => {
    if (isValidThemeId(nextTheme)) {
      setThemeState(nextTheme);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        themes: THEMES,
        activeTheme: getThemeById(theme),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
