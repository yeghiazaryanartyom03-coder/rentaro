// src/app/[locale]/about/page.tsx
import { useTranslations } from 'next-intl';

export default function AboutPage() {
  // Подключаем блок "AboutPage" из наших JSON-файлов
  const t = useTranslations('AboutPage');

  return (
    <main className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
          {t('badge')}
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-5xl">
          {t('title')}
        </h1>
      </div>

      <section className="grid gap-4 text-base leading-7 text-[#D4D4D4]">
        <p>
          {t('description')}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-4">
            <p className="text-2xl font-semibold text-white">
              {t('supportTitle')}
            </p>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              {t('supportDesc')}
            </p>
          </div>
          
          <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-4">
            <p className="text-2xl font-semibold text-white">
              {t('cleanTitle')}
            </p>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              {t('cleanDesc')}
            </p>
          </div>
          
          <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-4">
            <p className="text-2xl font-semibold text-white">
              {t('fastTitle')}
            </p>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              {t('fastDesc')}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
