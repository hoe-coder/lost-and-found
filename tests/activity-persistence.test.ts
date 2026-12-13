import { expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ItemActivityProvider, useItemActivity } from '../src/state/ItemActivity';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => ({ randomUUID: () => 'saved-reply' }));

test('restores concurrent activity updates after remounting', async () => {
  await AsyncStorage.clear();
  const renderActivity = () =>
    renderHook(() => useItemActivity('saved-item'), { wrapper: ItemActivityProvider });
  const { result, unmount } = await renderActivity();
  await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

  await act(async () => {
    await Promise.all([
      result.current.toggleFavorite(),
      result.current.markReported(),
      result.current.saveClaim('I found your item.'),
      result.current.addMessage('I left it at the library.'),
    ]);
  });
  await unmount();

  const restored = await renderActivity();
  await waitFor(() => expect(restored.result.current.loadStatus).toBe('ready'));
  expect(restored.result.current.activity).toMatchObject({ favorite: true, reported: true });
  expect(restored.result.current.messages.map(({ body }) => body)).toEqual([
    'I found your item.',
    'I left it at the library.',
  ]);
});
