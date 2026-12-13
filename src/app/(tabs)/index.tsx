import Ionicons from '@react-native-vector-icons/ionicons';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { ItemCard } from '../../components/ItemCard';
import { ItemDateRangeFilter } from '../../components/ItemDateRangeFilter';
import { ItemStatusFilter, type ItemStatus } from '../../components/ItemStatusFilter';
import { LoadNotice } from '../../components/LoadNotice';
import { RadioPillGroup } from '../../components/RadioPillGroup';
import { SearchBar } from '../../components/SearchBar';
import { useItemReports } from '../../state/ItemReports';
import { useThemeColors } from '../../theme/colors';
import { filterItems, formatItemAge, getFoundItemCategories, seedReports, type ItemFilters, type ItemReport } from '../../utils';

const categories = [
  { value: '', label: 'All' },
  ...getFoundItemCategories().map((category) => ({ value: category, label: category })),
];

const itemKey = (item: ItemReport) => item.id;

function renderFeedItem({ item }: ListRenderItemInfo<ItemReport>) {
  return (
    <View style={styles.listInset}>
      <ItemCard item={item} age={formatItemAge(item.createdAt)} />
    </View>
  );
}

export default function StartPage() {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [dateRange, setDateRange] = useState<Pick<ItemFilters, 'fromDate' | 'toDate'>>({});
  const [status, setStatus] = useState<ItemStatus>('lost');
  const { reports, loadStatus, retryLoad } = useItemReports();
  const { itemsByStatus, counts } = useMemo(() => {
    const all = filterItems([...reports, ...seedReports], { category, query, ...dateRange })
      .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));
    const lost = all.filter((item) => item.status === 'Lost');
    const found = all.filter((item) => item.status === 'Found');
    return {
      itemsByStatus: { lost, found, all },
      counts: { lost: lost.length, found: found.length, all: all.length },
    };
  }, [reports, category, query, dateRange]);
  const { accent, onAccent, background, surfaceAlt, text: textColor, textMuted: mutedColor } = useThemeColors();
  const filtersApplied = Boolean(query.trim() || category || dateRange.fromDate || dateRange.toDate);
  const items = itemsByStatus[status];
  const heading = { lost: 'Lost items', found: 'Found items', all: 'All items' }[status];

  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      <FlatList
        style={styles.itemList}
        data={items}
        keyExtractor={itemKey}
        bounces={false}
        overScrollMode="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.results}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <LoadNotice resource="saved reports" status={loadStatus} onRetry={retryLoad} />
            <View style={styles.filters}>
              <View style={styles.filterRow}>
                <View style={styles.statusFilter}>
                  <ItemStatusFilter value={status} counts={counts} onChange={setStatus} />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={filtersApplied ? 'Item filters, filters applied' : 'Item filters'}
                  accessibilityState={{ expanded: filtersOpen }}
                  onPress={() => setFiltersOpen((open) => !open)}
                  style={({ pressed }) => [
                    styles.filterButton,
                    {
                      backgroundColor: filtersOpen || filtersApplied ? accent : surfaceAlt,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="options-outline"
                    color={filtersOpen || filtersApplied ? onAccent : textColor}
                    size={22}
                    accessible={false}
                  />
                </Pressable>
              </View>

              {filtersOpen && (
                <View style={styles.filterPanel}>
                  <SearchBar placeholder="Search items, brands, places…" value={query} onChangeText={setQuery} />
                  <RadioPillGroup
                    label="Category filter"
                    options={categories}
                    value={category}
                    onChange={setCategory}
                    style={styles.categories}
                  />
                  <ItemDateRangeFilter value={dateRange} onChange={setDateRange} />
                </View>
              )}
            </View>
            <View style={styles.listHeading}>
              <Text accessibilityRole="header" style={[styles.heading, { color: textColor }]}>{heading}</Text>
              <Text style={{ color: mutedColor }}>{items.length} {items.length === 1 ? 'item' : 'items'}</Text>
            </View>
          </View>
        }
        ListEmptyComponent={loadStatus === 'ready' ? (
          <Text accessibilityLiveRegion="polite" style={[styles.listInset, { color: mutedColor }]}>
            No items match your filters.
          </Text>
        ) : undefined}
        renderItem={renderFeedItem}
      />
    </View>
  );
}

// Keep browser scroll gestures within the feed, including at the list boundaries.
const webScrollBoundary = Platform.OS === 'web' ? { overscrollBehaviorY: 'none' as const } : undefined;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    ...webScrollBoundary,
  },
  filters: {
    gap: 12,
    padding: 16,
    paddingBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusFilter: {
    flex: 1,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPanel: {
    gap: 12,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemList: {
    flex: 1,
    minHeight: 0,
    ...webScrollBoundary,
  },
  results: {
    gap: 10,
    paddingBottom: 16,
  },
  listInset: { paddingHorizontal: 16 },
  listHeader: { gap: 10 },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
  },
  heading: { fontSize: 21, fontWeight: '700' },
});
