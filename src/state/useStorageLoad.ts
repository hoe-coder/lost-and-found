import { useEffect, useState } from 'react';

export type StorageLoadStatus = 'loading' | 'ready' | 'error';

export function useStorageLoad<T>(initialValue: T, load: () => Promise<T>, warning: string) {
  const [value, setValue] = useState(initialValue);
  const [loadStatus, setLoadStatus] = useState<StorageLoadStatus>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    void load().then(
      (loaded) => {
        if (!active) return;
        setValue(loaded);
        setLoadStatus('ready');
      },
      (error: unknown) => {
        if (!active) return;
        console.warn(warning, error);
        setLoadStatus('error');
      },
    );

    return () => { active = false; };
  }, [attempt, load, warning]);

  function retryLoad() {
    if (loadStatus !== 'error') return;
    setLoadStatus('loading');
    setAttempt((current) => current + 1);
  }

  return {
    value, setValue, loadStatus, retryLoad,
    initialLoading: attempt === 0 && loadStatus === 'loading',
  };
}
