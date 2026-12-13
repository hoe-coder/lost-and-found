import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ItemReportsProvider, useItemReports } from '../src/state/ItemReports';
import { currentUser } from '../src/state/currentUser';
import { filterItems } from '../src/utils';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-report' }));

const mockFiles = new Set<string>();
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///documents' },
  Directory: class {
    uri: string;

    constructor(parent: string, name: string) {
      this.uri = parent + '/' + name;
    }

    create() {}
  },
  File: class {
    uri: string;

    constructor(source: string | { uri: string }, name?: string) {
      this.uri = typeof source === 'string' ? source : source.uri + '/' + name;
    }

    get extension() {
      return this.uri.slice(this.uri.lastIndexOf('.'));
    }

    get exists() {
      return mockFiles.has(this.uri);
    }

    async copy(destination: { uri: string }) {
      if (!this.exists) throw new Error('Photo file missing');
      mockFiles.add(destination.uri);
    }

    delete() {
      mockFiles.delete(this.uri);
    }
  },
}));

const storagePrefix = 'campus-lost-and-found:report:';
const reportId = 'found-test-report';
const sourceUri = 'file:///cache/photo.jpg';
const savedPhotoUri = 'file:///documents/report-photos/' + reportId + '.jpg';
const input = {
  status: 'Found',
  title: 'Winter gloves',
  category: 'Clothing',
  description: 'Blue wool pair',
  location: 'Library',
  locationDetail: 'Near the printers',
  postedBy: 'Sam',
} as const;

function renderReports() {
  return renderHook(useItemReports, { wrapper: ItemReportsProvider });
}

describe('saved reports', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockFiles.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('saves a versioned report and restores its photo after a provider remount', async () => {
    mockFiles.add(sourceUri);
    const { result, unmount } = await renderReports();
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    const saved = await act(() => result.current.saveReport(input, { uri: sourceUri }));

    expect(saved).toMatchObject({
      ...input,
      id: reportId,
      userId: currentUser.id,
      image: savedPhotoUri,
    });
    expect(mockFiles).toContain(savedPhotoUri);
    const raw = await AsyncStorage.getItem(storagePrefix + reportId);
    expect(JSON.parse(raw ?? 'null')).toEqual({
      ...input,
      id: reportId,
      userId: currentUser.id,
      createdAt: saved.createdAt,
      photo: reportId + '.jpg',
      schemaVersion: 1,
    });
    await unmount();

    const restored = await renderReports();
    await waitFor(() => expect(restored.result.current.loadStatus).toBe('ready'));
    expect(restored.result.current.reports).toEqual([saved]);
  });

  test('loads legacy reports with defaults and skips invalid persisted records', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const legacy = {
      ...input,
      id: 'legacy',
      createdAt: '2026-12-10T00:00:00.000Z',
      locationDetail: undefined,
    };
    await AsyncStorage.multiSet([
      [storagePrefix + 'legacy', JSON.stringify(legacy)],
      [storagePrefix + 'malformed', '{'],
      [
        storagePrefix + 'invalid-date',
        JSON.stringify({ ...legacy, id: 'invalid-date', createdAt: '2026-02-30T00:00:00.000Z' }),
      ],
      [
        storagePrefix + 'invalid-title',
        JSON.stringify({ ...legacy, id: 'invalid-title', title: [] }),
      ],
      [
        storagePrefix + 'future-version',
        JSON.stringify({ ...legacy, id: 'future-version', schemaVersion: 2 }),
      ],
      [storagePrefix + 'mismatched-id', JSON.stringify(legacy)],
      ['different-storage-key', JSON.stringify(legacy)],
    ]);

    const { result } = await renderReports();
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
    expect(result.current.reports).toEqual([
      { ...legacy, locationDetail: '', userId: currentUser.id, image: '' },
    ]);
    expect(filterItems(result.current.reports, { query: 'nothing' })).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(5);
  });

  test('keeps a native report when its saved photo file is missing', async () => {
    const stored = {
      ...input,
      id: reportId,
      createdAt: '2026-12-10T00:00:00.000Z',
      photo: reportId + '.jpg',
    };
    const key = storagePrefix + reportId;
    await AsyncStorage.setItem(key, JSON.stringify(stored));

    const { result } = await renderReports();
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));
    expect(result.current.reports).toEqual([
      { ...input, id: reportId, createdAt: stored.createdAt, userId: currentUser.id, image: '' },
    ]);
    expect(await AsyncStorage.getItem(key)).toBe(JSON.stringify(stored));
  });

  test('removes a copied photo when writing the report fails', async () => {
    mockFiles.add(sourceUri);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Storage unavailable'));
    const { result } = await renderReports();
    await waitFor(() => expect(result.current.loadStatus).toBe('ready'));

    await act(async () => {
      await expect(result.current.saveReport(input, { uri: sourceUri })).rejects.toThrow(
        'Storage unavailable',
      );
    });

    expect(mockFiles).toEqual(new Set([sourceUri]));
    expect(await AsyncStorage.getItem(storagePrefix + reportId)).toBeNull();
    expect(result.current.reports).toEqual([]);
  });

  test('retries a storage read failure and distinguishes it from an empty result', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(AsyncStorage.getAllKeys).mockRejectedValueOnce(new Error('Storage unavailable'));
    const { result } = await renderReports();
    await waitFor(() => expect(result.current.loadStatus).toBe('error'));

    await act(() => result.current.retryLoad());

    expect(result.current.loadStatus).toBe('ready');
    expect(result.current.reports).toEqual([]);
  });
});
