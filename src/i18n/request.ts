// src/i18n/request.ts
import { getRequestConfig } from 'next-intl/server';
import { locales } from '@/navigation';

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  
  if (!locale || !(locales as readonly string[]).includes(locale)) {
    locale = 'ru';
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});