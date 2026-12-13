import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import { useStorageLoad, type StorageLoadStatus } from '../state/useStorageLoad';
import { themeColors, ThemeColorsContext } from './colors';

export type ThemePreference = 'system' | 'light' | 'dark';

type ThemePreferenceContextValue = {
  preference: ThemePreference;
  loadStatus: StorageLoadStatus;
  restoring: boolean;
  retryLoad: () => void;
  saving: boolean;
  savePreference: (preference: ThemePreference) => Promise<void>;
};

const storageKey = 'campus-lost-and-found:appearance';
const ThemePreferenceContext = createContext<ThemePreferenceContextValue | null>(null);

async function loadPreference(): Promise<ThemePreference> {
  const saved = await AsyncStorage.getItem(storageKey);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const {
    value: preference,
    setValue: setPreference,
    loadStatus,
    retryLoad,
    initialLoading: restoring,
  } = useStorageLoad('system', loadPreference, 'Could not load the appearance preference.');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const deviceScheme = useColorScheme();
  const scheme =
    preference === 'system' ? (deviceScheme === 'dark' ? 'dark' : 'light') : preference;

  useEffect(() => {
    if (Platform.OS !== 'web' && loadStatus !== 'loading') {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  }, [loadStatus, preference]);

  async function savePreference(next: ThemePreference) {
    if (loadStatus !== 'ready' || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(storageKey, next);
      setPreference(next);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <ThemePreferenceContext.Provider
      value={{ preference, loadStatus, restoring, retryLoad, saving, savePreference }}
    >
      <ThemeColorsContext.Provider value={themeColors[scheme]}>
        {children}
      </ThemeColorsContext.Provider>
    </ThemePreferenceContext.Provider>
  );
}

export function useThemePreference() {
  const context = useContext(ThemePreferenceContext);
  if (!context) throw new Error('AppThemeProvider is required.');
  return context;
}
