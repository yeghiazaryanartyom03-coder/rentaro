import { getTranslations } from "next-intl/server";

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AboutPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "AboutPage" });

  return {
    title: t("metaTitle"),
    description: t("lead"),
  };
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "AboutPage" });

  return (
    /* Заменили flex flex-col gap-12 на block w-full space-y-12 */
    <main className="mx-auto block w-full max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
      {/* 1. HERO SECTION */}
      <section className="w-full border-b border-[#2A2A2A] pb-10">
        <div className="flex flex-col gap-4">
          <div>
            <span className="inline-block rounded-full bg-[#FF7A00]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF7A00]">
              {t("badge")}
            </span>
          </div>
          <h1 className="max-w-4xl text-3xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="max-w-3xl text-lg text-[#A3A3A3] sm:text-xl sm:leading-relaxed">
            {t("lead")}
          </p>
        </div>
      </section>

      {/* 2. STATS GRID (4 БЛОКА) */}
      <section className="grid w-full grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { value: t("stats.year"), label: t("stats.yearLabel") },
          { value: t("stats.transparency"), label: t("stats.transparencyLabel") },
          { value: t("stats.support"), label: t("stats.supportLabel") },
          { value: t("stats.care"), label: t("stats.careLabel") },
        ].map((stat, i) => (
          <div
            key={i}
            className="flex flex-col justify-between rounded-xl border border-[#2A2A2A] bg-[#171717] p-5 sm:p-6"
          >
            <p className="text-3xl font-bold text-[#FF7A00] sm:text-4xl">
              {stat.value}
            </p>
            <p className="mt-2 text-sm font-medium text-[#A3A3A3]">
              {stat.label}
            </p>
          </div>
        ))}
      </section>

      {/* 3. НАША ИСТОРИЯ И МИССИЯ */}
      <section className="grid w-full gap-8 rounded-2xl border border-[#2A2A2A] bg-[#171717] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-bold text-white sm:text-4xl">
            {t("storyTitle")}
          </h2>
          <div className="mt-4 h-1 w-16 bg-[#FF7A00]" />
        </div>
        <div className="flex flex-col gap-4 text-base leading-relaxed text-[#D4D4D4] lg:col-span-7">
          <p>{t("storyP1")}</p>
          <p>{t("storyP2")}</p>
        </div>
      </section>

      {/* 4. НАШИ СТАНДАРТЫ И ПРИНЦИПЫ */}
      <section className="flex w-full flex-col gap-6">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">
          {t("principlesTitle")}
        </h2>

        <div className="grid w-full gap-4 sm:grid-cols-2">
          {[
            {
              num: "01",
              title: t("principles.p1Title"),
              desc: t("principles.p1Desc"),
            },
            {
              num: "02",
              title: t("principles.p2Title"),
              desc: t("principles.p2Desc"),
            },
            {
              num: "03",
              title: t("principles.p3Title"),
              desc: t("principles.p3Desc"),
            },
            {
              num: "04",
              title: t("principles.p4Title"),
              desc: t("principles.p4Desc"),
            },
          ].map((item) => (
            <div
              key={item.num}
              className="flex flex-col gap-3 rounded-xl border border-[#2A2A2A] bg-[#171717] p-6 transition hover:border-[#FF7A00]/50"
            >
              <span className="text-sm font-bold text-[#FF7A00]">
                [{item.num}]
              </span>
              <h3 className="text-xl font-semibold text-white">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#A3A3A3]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}