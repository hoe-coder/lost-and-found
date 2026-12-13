import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { createContext, useContext, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { ItemReport } from '../utils';
import { currentUser } from './currentUser';
import { useStorageLoad, type StorageLoadStatus } from './useStorageLoad';

type ReportInput = Omit<ItemReport, 'id' | 'createdAt' | 'image' | 'userId'>;
type ReportPhoto = { uri: string };
type StoredReport = Omit<ItemReport, 'image' | 'userId'> & {
  photo: string | null;
  userId?: ItemReport['userId'];
};

type ItemReportsContextValue = {
  reports: ItemReport[];
  loadStatus: StorageLoadStatus;
  retryLoad: () => void;
  saveReport: (input: ReportInput, photo: ReportPhoto | null) => Promise<ItemReport>;
};

const storagePrefix = 'campus-lost-and-found:report:';
const reportSchemaVersion = 1;
const webPhotoMaxSide = 1024;
const webPhotoMaxBytes = 150 * 1024;
const ItemReportsContext = createContext<ItemReportsContextValue | null>(null);

export class ReportPhotoError extends Error {}

function photoDirectory() {
  return new Directory(Paths.document, 'report-photos');
}

async function encodeWebPhoto(uri: string): Promise<string> {
  try {
    const image = new Image();
    image.src = uri;
    await image.decode();

    const scale = Math.min(1, webPhotoMaxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable.');

    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.75, 0.55]) {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!jpeg || jpeg.type !== 'image/jpeg' || !jpeg.size) throw new Error('JPEG encoding failed.');
      if (jpeg.size > webPhotoMaxBytes) continue;

      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('Invalid photo data.'));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(jpeg);
      });
    }
  } catch {
    throw new ReportPhotoError('This photo could not be prepared. Choose another photo or remove it to save.');
  }

  throw new ReportPhotoError('This photo is still too large after compression. Choose a smaller photo or remove it to save.');
}

function toItemReport({ photo, ...report }: StoredReport): ItemReport {
  let image = photo ?? '';
  if (photo && Platform.OS !== 'web') {
    const file = new File(photoDirectory(), photo);
    image = file.exists ? file.uri : '';
  }

  return {
    ...report,
    // Older local reports were all created under the single demo profile.
    userId: report.userId ?? currentUser.id,
    image,
  };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseStoredReport(value: string): StoredReport | null {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

  const { schemaVersion, id, createdAt, status, title, category, description, location, locationDetail, postedBy, photo, userId } =
    parsed as Record<string, unknown>;

  // Unversioned reports use the same fields as version 1, with optional legacy fields.
  if (schemaVersion !== undefined && schemaVersion !== reportSchemaVersion) return null;

  if (
    !isNonEmptyString(id) ||
    typeof createdAt !== 'string' ||
    (status !== 'Lost' && status !== 'Found') ||
    !isNonEmptyString(title) ||
    !isNonEmptyString(category) ||
    !isNonEmptyString(description) ||
    !isNonEmptyString(location) ||
    !isNonEmptyString(postedBy) ||
    (locationDetail != null && typeof locationDetail !== 'string') ||
    (photo != null && typeof photo !== 'string') ||
    (userId != null && !isNonEmptyString(userId))
  ) return null;

  // Saved reports use canonical UTC timestamps, which the date filters compare by prefix.
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== createdAt) return null;

  return {
    id, createdAt, status, title, category, description, location, postedBy,
    locationDetail: locationDetail ?? '',
    photo: photo ?? null,
    userId: userId ?? undefined,
  };
}

async function loadReports(): Promise<ItemReport[]> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(storagePrefix));
  if (!keys.length) return [];

  const records = await AsyncStorage.multiGet(keys);
  return records.flatMap(([key, value]) => {
    if (value === null) return [];

    try {
      const stored = parseStoredReport(value);
      if (stored && key === storagePrefix + stored.id) return [toItemReport(stored)];
      console.warn('Skipping invalid local report.', key);
    } catch {
      console.warn('Skipping unreadable local report.', key);
    }
    return [];
  }).sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export function ItemReportsProvider({ children }: { children: ReactNode }) {
  const { value: reports, setValue: setReports, loadStatus, retryLoad } =
    useStorageLoad([], loadReports, 'Could not load local reports.');

  async function saveReport(input: ReportInput, photo: ReportPhoto | null): Promise<ItemReport> {
    const id = input.status.toLowerCase() + '-' + randomUUID();
    let photoFile: File | undefined;
    const record: StoredReport = {
      ...input,
      id,
      userId: currentUser.id,
      createdAt: new Date().toISOString(),
      photo: null,
    };

    try {
      if (photo && Platform.OS === 'web') {
        record.photo = await encodeWebPhoto(photo.uri);
      } else if (photo) {
        const source = new File(photo.uri);
        const directory = photoDirectory();
        directory.create({ intermediates: true, idempotent: true });
        record.photo = id + (source.extension || '.jpg');
        photoFile = new File(directory, record.photo);
        await source.copy(photoFile);
      }

      const report = toItemReport(record);
      await AsyncStorage.setItem(storagePrefix + id, JSON.stringify({ ...record, schemaVersion: reportSchemaVersion }));
      setReports((current) => [report, ...current]);
      return report;
    } catch (error) {
      if (photo && Platform.OS === 'web' && error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new ReportPhotoError('There is not enough browser storage for this photo. Remove it or free up space and try again.');
      }
      try {
        if (photoFile?.exists) photoFile.delete();
      } catch (cleanupError) {
        console.warn('Could not clean up the unsaved photo.', cleanupError);
      }
      throw error;
    }
  }

  return (
    <ItemReportsContext.Provider value={{ reports, loadStatus, retryLoad, saveReport }}>
      {children}
    </ItemReportsContext.Provider>
  );
}

export function useItemReports() {
  const context = useContext(ItemReportsContext);
  if (!context) throw new Error('ItemReportsProvider is required.');
  return context;
}
