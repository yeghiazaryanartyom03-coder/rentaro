"use client";

import { Link, usePathname } from "@/navigation";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import LocaleSwitcher from "./LocaleSwitcher";
import CurrencySwitcher from "./CurrencySwitcher";

const navItems = [
  { key: "home", href: "/home" },
  { key: "cars", href: "/cars" },
  { key: "about", href: "/about" },
  { key: "terms", href: "/terms-and-conditions" },
];

export function SiteNav() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("Nav");

  return (
    <nav className="sticky top-0 z-50 border-b border-[#2A2A2A] bg-[#000000]/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex w-full items-center justify-between gap-3 lg:w-auto">
          <Link
            href="/home"
            className="inline-flex w-fit text-lg font-semibold uppercase tracking-[0.18em] text-[#FF7A00]"
            aria-label="Rentaro home"
          >
            <Image
              src="/rentaro-logo.jpg"
              alt="Rentaro"
              width={150}
              height={50}
              className="h-auto w-[96px] sm:w-[110px]"
            />
          </Link>

          <div className="flex items-center gap-2 lg:hidden">
            <LocaleSwitcher />
            <CurrencySwitcher />
          </div>
        </div>

        <div className="flex w-full gap-2 overflow-x-auto pb-1 lg:w-auto lg:flex-wrap lg:items-center lg:justify-end lg:overflow-visible lg:pb-0">
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-[#FF7A00] ${
                  isActive
                    ? "border-[#FF7A00] bg-[#FF7A00] text-black"
                    : "border-[#2A2A2A] text-[#D4D4D4] hover:border-[#FF7A00] hover:text-white"
                }`}
              >
                {item.key === "terms" ? (
                  <>
                    <span className="sm:hidden">
                      {locale === "en" ? "Terms" : "Условия"}
                    </span>
                    <span className="hidden sm:inline">{t(item.key)}</span>
                  </>
                ) : (
                  t(item.key)
                )}
              </Link>
            );
          })}

          <div className="hidden h-10 w-px bg-gray-800 lg:block" />

          <div className="hidden lg:block">
            <LocaleSwitcher />
          </div>

          <div className="hidden lg:block">
            <CurrencySwitcher />
          </div>
        </div>
      </div>
    </nav>
  );
}
