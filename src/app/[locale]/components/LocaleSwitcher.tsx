"use client";

import { useLocale } from "next-intl";
import { useRouter, usePathname } from "@/navigation";
import { useTransition } from "react";

export default function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const toggleLocale = () => {
    const nextLocale = locale === "en" ? "ru" : "en";

    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <button
      type="button"
      onClick={toggleLocale}
      disabled={isPending}
      className="inline-flex h-10 shrink-0 cursor-pointer select-none items-center justify-center gap-2 rounded-lg border border-[#333333] bg-[#171717] px-3 text-xs font-bold tracking-wider text-white transition hover:border-[#FF7A00] hover:bg-[#222222] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
      title={locale === "en" ? "Переключить на русский" : "Switch to English"}
    >
      <svg
        className={`h-4 w-4 shrink-0 text-[#FF7A00] transition-transform duration-300 ${
          isPending ? "rotate-180" : ""
        }`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
          d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
        />
      </svg>

      <span>{locale.toUpperCase()}</span>
    </button>
  );
}
