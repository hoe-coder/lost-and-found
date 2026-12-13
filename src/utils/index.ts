import RelativeTimeFormat from 'relative-time-format';
import categories from '../../data/category.json';
import foundItems from '../../data/found-items.json';
import lostItems from '../../data/lost-items.json';
import { loadRelativeTimeLocale } from './relativeTimeLocales';

type Item = (typeof foundItems)[number];

export type FoundItem = Item;
export type LostItem = Item;
export type ItemReport = Item & { status: 'Lost' | 'Found' };

export const seedReports: readonly ItemReport[] = [
  ...lostItems.map<ItemReport>((item) => ({ ...item, status: 'Lost' })),
  ...foundItems.map<ItemReport>((item) => ({ ...item, status: 'Found' })),
];

const seedReportsById = new Map<string, ItemReport>();
for (const report of seedReports) {
  if (!seedReportsById.has(report.id)) seedReportsById.set(report.id, report);
}

export type ItemFilters = {
  category?: string;
  query?: string;
  /** Inclusive UTC calendar day in YYYY-MM-DD format. */
  fromDate?: string;
  /** Inclusive UTC calendar day in YYYY-MM-DD format. */
  toDate?: string;
};

export type FoundItemFilters = ItemFilters;

export function getFoundItemCategories(): string[] {
  return [...categories];
}

export function getFoundItems(filters?: FoundItemFilters): FoundItem[] {
  return filterItems(foundItems, filters);
}

export function getLostItems(filters?: ItemFilters): LostItem[] {
  return filterItems(lostItems, filters);
}

export function compareNewestReports(first: ItemReport, second: ItemReport): number {
  return Date.parse(second.createdAt) - Date.parse(first.createdAt);
}

export function getReportsByUserId(userId: string, localReports: readonly ItemReport[]): ItemReport[] {
  return [...localReports, ...seedReports]
    .filter((item) => item.userId === userId)
    .sort(compareNewestReports);
}

export function getItemById(id: string): ItemReport | undefined {
  return seedReportsById.get(id);
}

const ageFormatters = new Map<string | undefined, Pick<Intl.RelativeTimeFormat, 'format'>>();

export function formatItemAge(createdAt: string, now = Date.now(), locale?: string): string {
  const days = Math.max(0, Math.floor((now - Date.parse(createdAt)) / 86_400_000));
  if (!Number.isFinite(days)) return '';

  let formatter = ageFormatters.get(locale);
  if (!formatter) {
    if (typeof Intl.RelativeTimeFormat === 'function') {
      formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    } else {
      // Hermes needs bundled locale data. Older browsers can still show the local date.
      const requestedLocale = locale ?? Intl.DateTimeFormat().resolvedOptions().locale;
      const data = loadRelativeTimeLocale(requestedLocale) ?? loadRelativeTimeLocale('en');
      if (!data) return formatItemDate(createdAt, locale);
      RelativeTimeFormat.addLocale(data);
      formatter = new RelativeTimeFormat(data.locale, { numeric: 'auto' });
    }
    ageFormatters.set(locale, formatter);
  }
  return formatter.format(days === 0 ? 0 : -days, 'day');
}

export function formatItemDate(createdAt: string, locale?: string, timeZone?: string): string {
  return new Date(createdAt).toLocaleString(locale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });
}

export function filterItems<T extends Item>(
  items: readonly T[],
  { category, query, fromDate, toDate }: ItemFilters = {},
): T[] {
  const searchTerm = query?.trim().toLowerCase();

  return items.filter((item) => {
    // Report timestamps are stored in UTC, so their date prefix is the UTC calendar day.
    const createdDate = item.createdAt.slice(0, 10);

    return (
      (!category || item.category === category) &&
      (!searchTerm ||
        item.title.toLowerCase().includes(searchTerm) ||
        item.description.toLowerCase().includes(searchTerm) ||
        item.location.toLowerCase().includes(searchTerm) ||
        item.locationDetail.toLowerCase().includes(searchTerm)) &&
      (!fromDate || createdDate >= fromDate) &&
      (!toDate || createdDate <= toDate)
    );
  });
}
