import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { launchImageLibraryAsync, type ImagePickerResult } from 'expo-image-picker';
import type { ReactNode } from 'react';
import CreateItemPage from '../src/app/items/create';

jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../src/state/ItemReports', () => ({
  useItemReports: () => ({ loadStatus: 'ready' }),
}));
jest.mock('../src/state/UserProfile', () => ({
  useUserProfile: () => ({ displayName: 'Sam', loadStatus: 'ready' }),
}));

const picker = jest.mocked(launchImageLibraryAsync);
const emptyResult = { canceled: false, assets: [] } satisfies ImagePickerResult;

test('an empty picker result leaves the optional photo unset', async () => {
  picker.mockResolvedValueOnce(emptyResult);
  await render(<CreateItemPage />);

  await fireEvent.press(screen.getByRole('button', { name: 'Choose photo' }));

  expect(screen.queryByLabelText('Selected item photo')).toBeNull();
  expect(screen.getByRole('button', { name: 'Choose photo' })).toBeOnTheScreen();
});

test('an empty picker result preserves the photo selected earlier', async () => {
  picker
    .mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/selected.jpg', width: 800, height: 600 }],
    })
    .mockResolvedValueOnce(emptyResult);
  await render(<CreateItemPage />);

  await fireEvent.press(screen.getByRole('button', { name: 'Choose photo' }));
  const photo = screen.getByLabelText('Selected item photo');

  await fireEvent.press(screen.getByRole('button', { name: 'Change photo' }));

  expect(screen.getByLabelText('Selected item photo')).toBe(photo);
  expect(screen.getByRole('button', { name: 'Remove photo' })).toBeOnTheScreen();
});
