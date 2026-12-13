import { describe, expect, test } from '@jest/globals';
import { filterItems, formatItemAge, type ItemReport } from '../src/utils';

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

describe('formatItemAge', () => {
  const now = Date.parse('2026-12-13T10:00:00.000Z');

  test.each([
    ['2026-12-13T10:00:00.000Z', 'Today'],
    ['2026-12-12T10:00:00.001Z', 'Today'],
    ['2026-12-12T10:00:00.000Z', '1 day ago'],
    ['2026-12-10T10:00:00.000Z', '3 days ago'],
    ['2026-12-14T10:00:00.000Z', 'Today'],
  ])('formats %s as %s', (createdAt, label) => {
    expect(formatItemAge(createdAt, now)).toBe(label);
  });
});
