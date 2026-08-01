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

    startTransition(async () => {
      await new Promise((resolve) => setTimeout(resolve, 280));

      router.replace(pathname, { locale: nextLocale });
    });
  };

  return (
    <button
      onClick={toggleLocale}
      disabled={isPending}
      className="flex items-center px-3 rounded-lg border border-gray-700 bg-[#ff7a00] text-xs font-semibold uppercase tracking-wider text-gray-300 hover:text-white hover:border-gray-500 hover:bg-gray-900 active:scale-[0.97] transition-all duration-200 cursor-pointer overflow-hidden"
      title={locale === "en" ? "Переключить на русский" : "Switch to English"}
    >
      {/* Иконка глобуса (теперь она тоже мягко поворачивается во время переключения) */}
      <svg
        className={`w-4 h-4 text-white transition-transform duration-500 ${
          isPending ? "rotate-180 text-blue-400" : ""
        }`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          pathLength="1"
          d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
        />
      </svg>

      {/* Контейнер для текста с плавной анимацией */}
      <span
        className={`inline-block text-white transition-all duration-200 ease-in-out transform ml-1 ${
          isPending
            ? "opacity-0 -translate-y-1 scale-90 blur-[1px]"
            : "opacity-100 translate-y-0 scale-100 blur-0"
        }`}
      >
        {locale.toUpperCase()}
      </span>
    </button>
  );
}
