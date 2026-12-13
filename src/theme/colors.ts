import { createContext, useContext } from 'react';

export const themeColors = {
  light: {
    scheme: 'light',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceAlt: '#E2E8F0',
    inputBackground: '#FFFFFF',
    border: '#CBD5E1',
    text: '#0F172A',
    textMuted: '#475569',
    danger: '#991B1B',
    accent: '#5A2A86',
    onAccent: '#FFFFFF',
  },
  dark: {
    scheme: 'dark',
    background: '#0F172A',
    surface: '#1E293B',
    surfaceAlt: '#334155',
    inputBackground: '#1E293B',
    border: '#475569',
    text: '#F1F5F9',
    textMuted: '#CBD5E1',
    danger: '#FECACA',
    accent: '#C8A5E8',
    onAccent: '#0F172A',
  },
} as const;

export const photoOverlayColors = {
  background: 'rgba(15, 23, 42, 0.82)',
  text: '#FFFFFF',
} as const;

export const ThemeColorsContext = createContext<(typeof themeColors)[keyof typeof themeColors]>(
  themeColors.light,
);

export function useThemeColors() {
  return useContext(ThemeColorsContext);
}
