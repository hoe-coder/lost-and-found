import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { currentUser } from './currentUser';
import { useStorageLoad, type StorageLoadStatus } from './useStorageLoad';

type LocalMessage = {
  id: string;
  body: string;
  createdAt: string;
};

type Activity = {
  favorite?: boolean;
  reported?: boolean;
  returnRequest?: LocalMessage;
  replies?: LocalMessage[];
};

type ItemActivityContextValue = {
  activity: ReadonlyMap<string, Activity>;
  loadStatus: StorageLoadStatus;
  retryLoad: () => void;
  update: (id: string, changes: (current: Activity) => Partial<Activity>) => Promise<void>;
};

const storagePrefix = `campus-lost-and-found:activity:${currentUser.id}:`;
const pendingWrites = new Map<string, Promise<void>>();
const returnRequestId = 'return-request';
const ItemActivityContext = createContext<ItemActivityContextValue | null>(null);

function isMessage(value: unknown): value is LocalMessage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { id, body, createdAt } = value as Record<string, unknown>;
  return typeof id === 'string' && id.length > 0 && typeof body === 'string' && body.trim().length > 0 &&
    typeof createdAt === 'string' && Number.isFinite(Date.parse(createdAt));
}

function parseActivity(key: string, value: string): Activity | undefined {
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const { favorite, reported, returnRequest, replies } = parsed as Record<string, unknown>;
      if (
        (favorite === undefined || typeof favorite === 'boolean') &&
        (reported === undefined || typeof reported === 'boolean') &&
        (returnRequest === undefined || (isMessage(returnRequest) && returnRequest.id === returnRequestId)) &&
        (replies === undefined || (Array.isArray(replies) && replies.every(isMessage)))
      ) {
        return { favorite, reported, returnRequest, replies };
      }
    }
  } catch {
    // Let other items load if one entry cannot be parsed.
  }

  console.warn('Skipping invalid saved item activity.', key);
}

async function loadActivity() {
  // A previous provider can still be finishing a save when the app layout remounts.
  await Promise.allSettled(pendingWrites.values());
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(storagePrefix));
  const activity = new Map<string, Activity>();
  if (!keys.length) return activity;

  for (const [key, value] of await AsyncStorage.multiGet(keys)) {
    const id = key.slice(storagePrefix.length);
    if (!id || value === null) continue;
    const item = parseActivity(key, value);
    if (item) activity.set(id, item);
  }
  return activity;
}

export function ItemActivityProvider({ children }: { children: ReactNode }) {
  const { value: activity, setValue: setActivity, loadStatus, retryLoad } =
    useStorageLoad(new Map<string, Activity>(), loadActivity, 'Could not load saved item activity.');

  const update: ItemActivityContextValue['update'] = async (id, changes) => {
    if (!id || loadStatus !== 'ready') throw new Error('Item activity is unavailable.');
    const key = storagePrefix + id;

    // Serialize writes for an item so each change is applied to its latest saved state.
    const previousWrite = pendingWrites.get(key) ?? Promise.resolve();
    const write = previousWrite.catch(() => {}).then(async () => {
      const saved = await AsyncStorage.getItem(key);
      const current = saved === null ? {} : parseActivity(key, saved) ?? {};
      const item = { ...current, ...changes(current) };
      await AsyncStorage.setItem(key, JSON.stringify(item));
      setActivity((items) => new Map(items).set(id, item));
    });
    pendingWrites.set(key, write);

    try {
      await write;
    } finally {
      if (pendingWrites.get(key) === write) pendingWrites.delete(key);
    }
  };

  return (
    <ItemActivityContext.Provider value={{ activity, loadStatus, retryLoad, update }}>
      {children}
    </ItemActivityContext.Provider>
  );
}

function getMessages(activity: Activity): LocalMessage[] {
  const replies = activity.replies ?? [];
  return activity.returnRequest ? [activity.returnRequest, ...replies] : replies;
}

function useActivityContext() {
  const context = useContext(ItemActivityContext);
  if (!context) throw new Error('ItemActivityProvider is required.');

  return context;
}

export function useInboxThreads() {
  const { activity, loadStatus, retryLoad } = useActivityContext();

  const threads = useMemo(() => Array.from(activity).flatMap(([itemId, item]) => {
    const latest = getMessages(item).at(-1);
    return latest ? [{ itemId, latest }] : [];
  }).sort((first, second) => second.latest.createdAt.localeCompare(first.latest.createdAt)), [activity]);
  return { threads, loadStatus, retryLoad };
}

export function useReturnMessageActivity() {
  const { activity, loadStatus, retryLoad } = useActivityContext();

  const messages = useMemo(() => Array.from(activity).flatMap(([itemId, item]) =>
    getMessages(item).map((message) => ({ itemId, message })),
  ), [activity]);
  return { messages, loadStatus, retryLoad };
}

export function useItemActivity(id: string) {
  const context = useActivityContext();
  const activity = context.activity.get(id) ?? {};

  return {
    activity,
    messages: getMessages(activity),
    loadStatus: context.loadStatus,
    retryLoad: context.retryLoad,
    toggleFavorite: () => context.update(id, (item) => ({ favorite: !item.favorite })),
    markReported: () => context.update(id, () => ({ reported: true })),
    saveClaim: async (body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;

      await context.update(id, (item) => ({
        returnRequest: { id: returnRequestId, body: trimmed, createdAt: item.returnRequest?.createdAt ?? new Date().toISOString() },
      }));
    },
    addMessage: async (body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;

      const message = { id: randomUUID(), body: trimmed, createdAt: new Date().toISOString() };
      await context.update(id, (item) => ({ replies: [...(item.replies ?? []), message] }));
    },
  };
}
