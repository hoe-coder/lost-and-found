import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, type ReactNode } from 'react';
import { currentUser } from './currentUser';
import { useStorageLoad, type StorageLoadStatus } from './useStorageLoad';

type UserProfile = {
  displayName: string;
  loadStatus: StorageLoadStatus;
  retryLoad: () => void;
  saveDisplayName: (name: string) => Promise<void>;
};

const storageKey = 'campus-lost-and-found:profile:' + currentUser.id;
const UserProfileContext = createContext<UserProfile | null>(null);

async function loadDisplayName() {
  const saved = await AsyncStorage.getItem(storageKey);
  return saved?.trim() ? saved : currentUser.firstName;
}

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { value: displayName, setValue: setDisplayName, loadStatus, retryLoad } =
    useStorageLoad(currentUser.firstName, loadDisplayName, 'Could not load the local profile.');

  async function saveDisplayName(name: string) {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 60) throw new Error('Invalid display name.');
    await AsyncStorage.setItem(storageKey, trimmed);
    setDisplayName(trimmed);
  }

  return (
    <UserProfileContext.Provider value={{ displayName, loadStatus, retryLoad, saveDisplayName }}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const profile = useContext(UserProfileContext);
  if (!profile) throw new Error('UserProfileProvider is required.');
  return profile;
}
