import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import type { ReactNode } from 'react';
import { Appearance, Text, useColorScheme, type ViewStyle } from 'react-native';
import ProfilePage from '../src/app/(tabs)/profile';
import RootLayout from '../src/app/_layout';
import { AppThemeProvider } from '../src/theme/AppThemeProvider';
import { themeColors, useThemeColors } from '../src/theme/colors';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-vector-icons/ionicons', () => () => null);
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  ThemeProvider: ({ children }: { children: ReactNode }) => children,
  Stack: ({ screenOptions }: { screenOptions: { contentStyle: ViewStyle } }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    return <View testID="root-stack" style={screenOptions.contentStyle} />;
  },
  useSegments: () => ['items'],
}));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(), hide: jest.fn() }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
  SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../src/state/UserProfile', () => ({
  useUserProfile: () => ({ displayName: 'Sam', loadStatus: 'ready' }),
  UserProfileProvider: ({ children }: { children: ReactNode }) => children,
}));

const storageKey = 'campus-lost-and-found:appearance';

function ActiveTheme() {
  const { scheme } = useThemeColors();
  return <Text>{`Active theme: ${scheme}`}</Text>;
}

function App() {
  return (
    <AppThemeProvider>
      <ProfilePage />
      <ActiveTheme />
    </AppThemeProvider>
  );
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(SplashScreen.hide).mockClear();
  jest.mocked(useColorScheme).mockReturnValue('light');
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('the first navigator renders in the restored theme before the splash screen hides', async () => {
  const { promise, resolve } = Promise.withResolvers<string | null>();
  jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce('done').mockReturnValueOnce(promise);

  await render(<RootLayout />);

  expect(screen.queryByTestId('root-stack')).toBeNull();
  expect(SplashScreen.hide).not.toHaveBeenCalled();

  await act(() => resolve('dark'));

  expect(screen.getByTestId('root-stack')).toHaveStyle({
    backgroundColor: themeColors.dark.background,
  });
  expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
});

test('Dark is saved and restored on the next launch with a light device appearance', async () => {
  const { unmount } = await render(<App />);
  expect(screen.getByRole('radio', { name: 'System', checked: true })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));

  expect(screen.getByRole('radio', { name: 'Dark', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();
  expect(await AsyncStorage.getItem(storageKey)).toBe('dark');
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark');

  await unmount();
  await render(<App />);

  expect(screen.getByRole('radio', { name: 'Dark', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();
});

test('Light overrides the device and System resumes following its appearance', async () => {
  jest.mocked(useColorScheme).mockReturnValue('dark');
  const { rerender } = await render(<App />);
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('radio', { name: 'Light' }));
  expect(screen.getByRole('radio', { name: 'Light', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: light')).toBeOnTheScreen();
  expect(await AsyncStorage.getItem(storageKey)).toBe('light');

  await fireEvent.press(screen.getByRole('radio', { name: 'System' }));
  expect(screen.getByRole('radio', { name: 'System', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();
  expect(await AsyncStorage.getItem(storageKey)).toBe('system');
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('auto');

  jest.mocked(useColorScheme).mockReturnValue('light');
  await rerender(<App />);
  expect(screen.getByText('Active theme: light')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'System', checked: true })).toBeOnTheScreen();
});

test('an unrecognized saved value falls back to System', async () => {
  await AsyncStorage.setItem(storageKey, 'invalid');
  jest.mocked(useColorScheme).mockReturnValue('dark');

  await render(<App />);

  expect(screen.getByRole('radio', { name: 'System', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();
});

test('a failed save keeps the previous theme and lets the user try again', async () => {
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Storage unavailable'));
  await render(<App />);

  await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Could not save your appearance preference. Try again.',
  );
  expect(screen.getByRole('radio', { name: 'System', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: light')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('radio', { name: 'Dark' }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(await AsyncStorage.getItem(storageKey)).toBe('dark');
});

test('a failed load leaves System active and Retry restores the saved preference', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await AsyncStorage.setItem(storageKey, 'dark');
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('Storage unavailable'));
  await render(<App />);

  expect(screen.getByText('Active theme: light')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Dark', disabled: true })).toBeOnTheScreen();

  await fireEvent.press(
    screen.getByRole('button', { name: 'Retry loading your appearance preference' }),
  );
  expect(screen.getByRole('radio', { name: 'Dark', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('Active theme: dark')).toBeOnTheScreen();
});

test.each(['Skip', 'Start using Campus Lost & Found'])('%s dismisses onboarding across launches', async action => {
  const { unmount } = await render(<RootLayout />);
  expect(screen.getByText('Lost something? We’ll help you find it.')).toBeTruthy();
  expect(screen.queryByTestId('root-stack')).toBeNull();

  const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
  if (action === 'Start using Campus Lost & Found') {
    await press('Next');
    expect(screen.getByText('Found something? Pass it on.')).toBeTruthy();
    await press('Next');
    expect(screen.getByText('Get it back')).toBeTruthy();
  }
  await press(action);
  expect(screen.getByTestId('root-stack')).toBeTruthy();
  await unmount();
  await render(<RootLayout />);
  expect(screen.getByTestId('root-stack')).toBeTruthy();
});

test.each(['light', 'dark'] as const)('onboarding uses the saved %s palette', async scheme => {
  await AsyncStorage.setItem(storageKey, scheme);
  await render(<RootLayout />);
  const colors = themeColors[scheme];
  expect(screen.getByRole('header')).toHaveStyle({ color: colors.text });
  expect(screen.getByText('Skip')).toHaveStyle({ color: colors.textMuted });
  expect(screen.getByRole('button', { name: 'Next' })).toHaveStyle({ backgroundColor: colors.accent });
  expect(screen.getByText('Next')).toHaveStyle({ color: colors.onAccent });
});
