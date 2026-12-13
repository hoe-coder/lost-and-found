import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View, type ListRenderItemInfo } from 'react-native';
import { ItemCard } from '../../components/ItemCard';
import { LoadNotice } from '../../components/LoadNotice';
import { useItemReports } from '../../state/ItemReports';
import { currentUser } from '../../state/currentUser';
import { useThemeColors } from '../../theme/colors';
import { formatItemAge, getReportsByUserId, type ItemReport } from '../../utils';

const reportKey = (report: ItemReport) => report.id;

function renderReport({ item }: ListRenderItemInfo<ItemReport>) {
  return <ItemCard item={item} age={formatItemAge(item.createdAt)} />;
}

export default function MyReportsPage() {
  const { reports, loadStatus, retryLoad } = useItemReports();
  const myReports = useMemo(() => getReportsByUserId(currentUser.id, reports), [reports]);
  const { text: textColor, textMuted: mutedColor } = useThemeColors();

  return (
    <FlatList
      data={myReports}
      keyExtractor={reportKey}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={[styles.title, { color: textColor }]}>My Reports</Text>
            {loadStatus === 'ready' && (
              <Text style={{ color: mutedColor }}>
                {myReports.length} {myReports.length === 1 ? 'report' : 'reports'}
              </Text>
            )}
          </View>
          <LoadNotice resource="saved reports" status={loadStatus} onRetry={retryLoad} />
        </View>
      }
      ListEmptyComponent={loadStatus === 'ready' ? (
        <Text style={[styles.empty, { color: mutedColor }]}>
          Listings you report as lost or found will appear here.
        </Text>
      ) : undefined}
      renderItem={renderReport}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  header: { gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 24, fontWeight: '800' },
  empty: { fontSize: 16, lineHeight: 23 },
});
