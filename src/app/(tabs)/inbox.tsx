import Ionicons from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { memo, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, type ListRenderItemInfo } from 'react-native';
import { LoadNotice } from '../../components/LoadNotice';
import { useInboxThreads } from '../../state/ItemActivity';
import { useItemReports } from '../../state/ItemReports';
import { useThemeColors } from '../../theme/colors';
import { getItemById } from '../../utils';

type InboxRowData = { itemId: string; title: string; preview: string };

const threadKey = (thread: InboxRowData) => thread.itemId;

const InboxRow = memo(function InboxRow({ itemId, title, preview }: InboxRowData) {
  const { accent, text: textColor, textMuted: muted, surface } = useThemeColors();

  return (
    <Link href={{ pathname: '/messages/[id]', params: { id: itemId } }} push asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={'Open conversation about ' + title}
        style={{ ...styles.thread, backgroundColor: surface }}
      >
        <Ionicons name="chatbubble-outline" size={22} color={accent} accessible={false} />
        <View style={styles.summary}>
          <Text numberOfLines={1} style={[styles.itemTitle, { color: textColor }]}>{title}</Text>
          <Text numberOfLines={1} style={{ color: muted }}>{preview}</Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={muted} accessible={false} />
      </Pressable>
    </Link>
  );
});

function renderThread({ item }: ListRenderItemInfo<InboxRowData>) {
  return <InboxRow {...item} />;
}

export default function InboxPage() {
  const { threads, loadStatus, retryLoad } = useInboxThreads();
  const { reports, loadStatus: reportsStatus, retryLoad: retryReports } = useItemReports();
  const { accent, text: textColor, textMuted: muted, border } = useThemeColors();
  const rows = useMemo(() => threads.map(({ itemId, latest }) => {
    const report = reports.find((item) => item.id === itemId) ?? getItemById(itemId);
    return { itemId, title: report?.title ?? 'Item conversation', preview: latest.body };
  }), [threads, reports]);

  return (
    <FlatList
      data={rows}
      keyExtractor={threadKey}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: textColor }]}>Inbox</Text>
          <Text style={{ color: muted }}>Return messages are saved on this device.</Text>
          <LoadNotice resource="saved activity" status={loadStatus} onRetry={retryLoad} />
          {reportsStatus === 'error' && (
            <LoadNotice resource="saved reports" status={reportsStatus} onRetry={retryReports} />
          )}
        </View>
      }
      ListEmptyComponent={loadStatus === 'ready' ? (
        <View style={[styles.empty, { borderColor: border }]}>
          <Ionicons name="chatbubbles-outline" color={accent} size={28} accessible={false} />
          <Text style={[styles.itemTitle, { color: textColor }]}>No conversations yet</Text>
          <Text style={[styles.emptyText, { color: muted }]}>
            Save a return message from an item to start a conversation here.
          </Text>
        </View>
      ) : undefined}
      renderItem={renderThread}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  header: { gap: 6 },
  title: { fontSize: 26, fontWeight: '800' },
  empty: { alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, padding: 20 },
  emptyText: { textAlign: 'center', lineHeight: 20 },
  thread: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, padding: 14, borderRadius: 14 },
  summary: { flex: 1, minWidth: 0, gap: 4 },
  itemTitle: { fontSize: 16, fontWeight: '700' },
});
