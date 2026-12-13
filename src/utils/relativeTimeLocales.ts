import type { LocaleData } from 'relative-time-format';

export function loadRelativeTimeLocale(locale: string): LocaleData | undefined {
  const locales = require.context('../../node_modules/relative-time-format/locale', false, /\.json$/);
  const availableLocales = new Set(locales.keys());
  const subtags = locale.split('-');

  while (subtags.length > 0) {
    const key = './' + subtags.join('-') + '.json';
    if (availableLocales.has(key)) return locales(key) as LocaleData;
    subtags.pop();
  }
}
