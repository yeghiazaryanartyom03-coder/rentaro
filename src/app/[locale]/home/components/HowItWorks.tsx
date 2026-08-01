"use client";

import { useTranslations } from "next-intl";

const stepKeys = ["choose", "confirm", "drive"] as const;

export function HowItWorks() {
  const t = useTranslations("HowItWorks");

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pb-8 sm:px-6 lg:pb-8">
      <div>
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
          {t("badge")}
        </p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-5xl">
          {t("title")}
        </h1>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {stepKeys.map((key) => (
          <div
            key={key}
            className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5"
          >
            <h2 className="text-lg font-semibold text-white">
              {t(`steps.${key}.title`)}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#A3A3A3]">
              {t(`steps.${key}.text`)}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
