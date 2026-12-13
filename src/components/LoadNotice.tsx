import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { StorageLoadStatus } from '../state/useStorageLoad';
import { useThemeColors } from '../theme/colors';

type RetryNoticeProps = {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
};

export function RetryNotice({ message, onRetry, retryLabel }: RetryNoticeProps) {
  const { accent, border, danger, surface } = useThemeColors();

  return (
    <View style={[styles.notice, { backgroundColor: surface, borderColor: border }]}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.message, { color: danger }]}>
        {message}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={retryLabel} onPress={onRetry} style={styles.retry}>
        <Text style={{ color: accent, fontWeight: '700' }}>Retry</Text>
      </Pressable>
    </View>
  );
}

type LoadNoticeProps = {
  resource: 'saved activity' | 'saved reports' | 'your profile' | 'your appearance preference';
  status: StorageLoadStatus;
  onRetry: () => void;
};

export function LoadNotice({ resource, status, onRetry }: LoadNoticeProps) {
  const { textMuted } = useThemeColors();

  if (status === 'ready') return null;
  if (status === 'error') {
    return <RetryNotice message={`Could not load ${resource}.`} onRetry={onRetry} retryLabel={`Retry loading ${resource}`} />;
  }

  return (
    <Text accessibilityLiveRegion="polite" style={{ color: textMuted }}>
      {`Loading ${resource}…`}
    </Text>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  message: { flex: 1, fontSize: 15 },
  retry: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
});
