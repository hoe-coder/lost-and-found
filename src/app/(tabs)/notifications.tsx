import Ionicons from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { memo, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, type ListRenderItemInfo } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadNotice } from '../../components/LoadNotice';
import { useReturnMessageActivity } from '../../state/ItemActivity';
import { useItemReports } from '../../state/ItemReports';
import { useThemeColors } from '../../theme/colors';
import { getItemById } from '../../utils';

type Notification = {
  id: string;
  title: string;
  detail: string;
  createdAt?: string;
  icon: 'clipboard-outline' | 'chatbubble-outline';
  pathname: '/items/[id]' | '/messages/[id]';
  itemId: string;
};

const notificationKey = (notification: Notification) => notification.id;

const NotificationRow = memo(function NotificationRow({ title, detail, createdAt, icon, pathname, itemId }: Notification) {
  const { accent, text: color, textMuted: muted, surface } = useThemeColors();
  const date = createdAt ? new Date(createdAt).toLocaleString() : '';
  const label = [title + ' for ' + detail, date].filter(Boolean).join(', ');

  return (
    <Link href={{ pathname, params: { id: itemId } }} push asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        style={StyleSheet.flatten([styles.row, { backgroundColor: surface }])}
      >
        <Ionicons name={icon} size={22} color={accent} accessible={false} />
        <View style={styles.details}>
          <Text style={[styles.title, { color }]}>{title}</Text>
          <Text style={{ color: muted }}>{detail}</Text>
          {!!date && <Text style={[styles.date, { color: muted }]}>{date}</Text>}
        </View>
        <Ionicons name="chevron-forward" size={18} color={muted} accessible={false} />
      </Pressable>
    </Link>
  );
});

function renderNotification({ item }: ListRenderItemInfo<Notification>) {
  return <NotificationRow {...item} />;
}

export default function NotificationsPage() {
  const { reports, loadStatus, retryLoad } = useItemReports();
  const { messages, loadStatus: activityStatus, retryLoad: retryActivity } = useReturnMessageActivity();
  const { accent, text: color, textMuted: muted, border } = useThemeColors();

  const notifications = useMemo(() => [
    ...reports.map((item): Notification => ({
      id: 'report:' + item.id,
      title: 'Report saved',
      detail: item.title,
      createdAt: item.createdAt,
      icon: 'clipboard-outline',
      pathname: '/items/[id]',
      itemId: item.id,
    })),
    ...messages.map(({ itemId, message }): Notification => ({
      id: 'message:' + itemId + ':' + message.id,
      title: message.id === 'return-request' ? 'Return request saved' : 'Message saved',
      detail: (reports.find((item) => item.id === itemId) ?? getItemById(itemId))?.title ?? 'Item conversation',
      createdAt: message.createdAt,
      icon: 'chatbubble-outline',
      pathname: '/messages/[id]',
      itemId,
    })),
  ].sort((first, second) => (second.createdAt ?? '').localeCompare(first.createdAt ?? '')), [reports, messages]);

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.screen}>
      <FlatList
        data={notifications}
        keyExtractor={notificationKey}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text accessibilityRole="header" style={[styles.heading, { color }]}>Notifications</Text>
            <LoadNotice resource="saved reports" status={loadStatus} onRetry={retryLoad} />
            <LoadNotice resource="saved activity" status={activityStatus} onRetry={retryActivity} />
          </View>
        }
        ListEmptyComponent={loadStatus === 'ready' && activityStatus === 'ready' ? (
          <View style={[styles.empty, { borderColor: border }]}>
            <Ionicons name="notifications-outline" size={28} color={accent} accessible={false} />
            <Text accessibilityLiveRegion="polite" style={[styles.title, { color }]}>
              No notifications yet
            </Text>
            <Text style={[styles.emptyText, { color: muted }]}>Activity from your reports and return conversations will appear here.</Text>
          </View>
        ) : undefined}
        renderItem={renderNotification}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { gap: 12 },
  heading: { fontSize: 24, fontWeight: '700' },
  content: { gap: 12, padding: 16 },
  empty: { alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 16, padding: 20 },
  emptyText: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14 },
  details: { flex: 1, gap: 4 },
  title: { fontSize: 16, fontWeight: '700' },
  date: { fontSize: 12 },
});
