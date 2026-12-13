import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useThemeColors } from '../theme/colors';
import type { ItemFilters } from '../utils';

type DateRange = Pick<ItemFilters, 'fromDate' | 'toDate'>;

type ItemDateRangeFilterProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
};

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function ItemDateRangeFilter(props: ItemDateRangeFilterProps) {
  const { fromDate, toDate } = props.value;
  return <DateRangeDraft key={JSON.stringify([fromDate ?? '', toDate ?? ''])} {...props} />;
}

function DateRangeDraft({ value, onChange }: ItemDateRangeFilterProps) {
  const [fromDate, setFromDate] = useState(value.fromDate ?? '');
  const [toDate, setToDate] = useState(value.toDate ?? '');
  const [error, setError] = useState('');
  const { accent, onAccent, text: textColor, textMuted, inputBackground, border, danger } = useThemeColors();

  function applyRange() {
    const from = fromDate.trim();
    const to = toDate.trim();
    if ((from && !isCalendarDate(from)) || (to && !isCalendarDate(to))) {
      setError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }
    if (from && to && from > to) {
      setError('The To date must be on or after the From date.');
      return;
    }

    setError('');
    setFromDate(from);
    setToDate(to);
    onChange({ fromDate: from || undefined, toDate: to || undefined });
  }

  function clearRange() {
    setFromDate('');
    setToDate('');
    setError('');
    onChange({});
  }

  return (
    <View style={styles.range}>
      <Text style={[styles.heading, { color: textColor }]}>Date posted</Text>
      <Text style={{ color: textMuted }}>
        Filters use UTC calendar days. Item details show your local time.
      </Text>
      <View style={styles.fields}>
        {[
          { label: 'From', date: fromDate, setDate: setFromDate },
          { label: 'To', date: toDate, setDate: setToDate },
        ].map(({ label, date, setDate }) => (
          <View key={label} style={styles.field}>
            <Text style={{ color: textColor }}>{label}</Text>
            <TextInput
              accessibilityLabel={label + ' date'}
              accessibilityHint="Optional. Enter a UTC date in YYYY-MM-DD format."
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(text) => {
                setDate(text);
                setError('');
              }}
              onSubmitEditing={applyRange}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={textMuted}
              value={date}
              style={[
                styles.input,
                {
                  color: textColor,
                  backgroundColor: inputBackground,
                  borderColor: border,
                },
              ]}
            />
          </View>
        ))}
      </View>
      {error ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: danger }}>
          {error}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={applyRange}
          style={({ pressed }) => [styles.button, { backgroundColor: accent, opacity: pressed ? 0.75 : 1 }]}
        >
          <Text style={[styles.buttonText, { color: onAccent }]}>Apply dates</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={clearRange}
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Text style={[styles.buttonText, { color: accent }]}>Clear dates</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  range: { gap: 8 },
  heading: { fontWeight: '600' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexGrow: 1, flexBasis: 120, gap: 4 },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    paddingHorizontal: 14,
  },
  buttonText: { fontWeight: '600' },
});
