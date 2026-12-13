import { describe, expect, jest, test } from '@jest/globals';
import {
  filterItems,
  formatItemAge,
  formatItemDate,
  getReportsByUserId,
  type ItemReport,
} from '../src/utils';

jest.mock('../src/utils/relativeTimeLocales', () => ({
  loadRelativeTimeLocale: () => jest.requireActual('relative-time-format/locale/fr'),
}));

const baseReport: ItemReport = {
  id: 'gloves',
  status: 'Lost',
  title: 'Winter gloves',
  createdAt: '2026-12-10T00:00:00.000Z',
  category: 'Clothing',
  image: '',
  description: 'Blue wool pair',
  location: 'Library',
  locationDetail: 'Near the printers',
  postedBy: 'Sam',
  userId: 'user-sam',
};

const reports: readonly ItemReport[] = [
  { ...baseReport, id: 'before', createdAt: '2026-12-09T23:59:59.999Z' },
  baseReport,
  { ...baseReport, id: 'jacket', title: 'Jacket', createdAt: '2026-12-12T23:59:59.999Z' },
  { ...baseReport, id: 'after', createdAt: '2026-12-13T00:00:00.000Z' },
  { ...baseReport, id: 'phone', title: 'Phone', category: 'Electronics', locationDetail: '' },
];

describe('filterItems', () => {
  test('returns all reports when filters are empty', () => {
    expect(filterItems(reports, { category: '', query: '  ' })).toEqual(reports);
  });

  test.each(['GLOVES', ' wool ', 'LIBRARY', ' printers '])(
    'matches a case-insensitive query in searchable fields (%s)',
    (query) => {
      expect(filterItems([baseReport], { query })).toEqual([baseReport]);
    },
  );

  test('combines category and query with inclusive UTC date boundaries', () => {
    const matches = filterItems(reports, {
      category: 'Clothing',
      query: 'printers',
      fromDate: '2026-12-10',
      toDate: '2026-12-12',
    });

    expect(matches.map(({ id }) => id)).toEqual(['gloves', 'jacket']);
  });

  test('supports each date bound on its own', () => {
    expect(filterItems(reports, { fromDate: '2026-12-13' }).map(({ id }) => id)).toEqual(['after']);
    expect(filterItems(reports, { toDate: '2026-12-09' }).map(({ id }) => id)).toEqual(['before']);
  });

  test('returns no matches when a report has no matching search text', () => {
    expect(filterItems(reports, { query: 'backpack' })).toEqual([]);
  });
});

test('orders whole-second and fractional timestamps chronologically in My Reports', () => {
  const wholeSecond = { ...baseReport, createdAt: '2026-12-10T00:00:00Z' };
  const laterInSameSecond = {
    ...baseReport,
    id: 'later',
    createdAt: '2026-12-10T00:00:00.001Z',
  };
  expect(getReportsByUserId(baseReport.userId, [wholeSecond, laterInSameSecond])).toEqual([
    laterInSameSecond,
    wholeSecond,
  ]);
});

describe('formatItemAge', () => {
  const now = Date.parse('2026-12-13T10:00:00.000Z');

  test.each([
    ['2026-12-13T10:00:00.000Z', 'today'],
    ['2026-12-12T10:00:00.001Z', 'today'],
    ['2026-12-12T10:00:00.000Z', 'yesterday'],
    ['2026-12-10T10:00:00.000Z', '3 days ago'],
    ['2026-12-14T10:00:00.000Z', 'today'],
  ])('formats %s as %s', (createdAt, label) => {
    expect(formatItemAge(createdAt, now, 'en-US')).toBe(label);
  });

  test('uses the requested language for relative ages', () => {
    expect(formatItemAge('2026-12-12T10:00:00.000Z', now, 'de-AT')).toBe('gestern');
    expect(formatItemAge('2026-12-10T10:00:00.000Z', now, 'de-AT')).toBe('vor 3 Tagen');
  });

  test('uses locale data when the runtime lacks relative-time formatting', () => {
    const original = Object.getOwnPropertyDescriptor(Intl, 'RelativeTimeFormat');
    Object.defineProperty(Intl, 'RelativeTimeFormat', { configurable: true, value: undefined });
    try {
      expect(formatItemAge('2026-12-12T10:00:00.000Z', now, 'fr-CA')).toBe('hier');
      expect(formatItemAge('2026-12-10T10:00:00.000Z', now, 'fr-CA')).toBe('il y a 3 jours');
    } finally {
      if (original) Object.defineProperty(Intl, 'RelativeTimeFormat', original);
    }
  });
});

describe('formatItemDate', () => {
  test('uses the requested locale and displays the time and date in the local zone', () => {
    const { createdAt } = baseReport;
    expect(formatItemDate(createdAt, 'en-GB', 'America/Los_Angeles')).toBe(
      'Wed, 9 Dec 2026, 16:00',
    );
    expect(formatItemDate(createdAt, 'de-AT', 'Europe/Vienna')).toBe('Do., 10. Dez. 2026, 1:00');
    expect(filterItems([baseReport], { fromDate: '2026-12-10', toDate: '2026-12-10' })).toEqual([
      baseReport,
    ]);
  });
});
