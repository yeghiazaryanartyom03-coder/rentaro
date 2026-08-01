import { useTranslations } from 'next-intl';

interface TermSection {
  title: string;
  items: string[];
}

export default function TermsAndConditionsPage() {
  const t = useTranslations('TermsPage');

  const sections = t.raw('sections') as TermSection[];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 text-[#D4D4D4] sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
          {t('badge')}
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 text-base leading-7 text-[#A3A3A3]">
          {t('description')}
        </p>
      </div>

      <section className="grid gap-5 lg:grid-cols-2">
        {sections.map((section) => (
          <article
            key={section.title}
            className="rounded-lg bg-[#171717] p-5 sm:p-6"
          >
            <h2 className="text-xl font-semibold text-white">
              {section.title}
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[#CFCFCF]">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
    </main>
  );
}
