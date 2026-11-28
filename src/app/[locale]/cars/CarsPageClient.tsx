"use client";

import Image from "next/image";
import { useMemo, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/navigation";
import { type BodyType, type Car, type Currency } from "@/lib/types";
import { useLocale, useTranslations } from "next-intl";
import { useCurrency } from "@/app/[locale]/context/CurrencyContext";
import { getDailyPrice, getMinimumDailyPriceForPeriod } from "@/lib/pricing";
import {
  BODY_FILTER_OPTIONS,
  BODY_OPTIONS,
  FUEL_OPTIONS,
  GEARBOX_OPTIONS,
  getLocalizedEnumLabel,
  getLocalizedFieldValue,
} from "@/lib/carFields";

export type SortOption = "DEFAULT" | "PRICE_ASC" | "PRICE_DESC" | "NEWEST";

const PRICE_STEP = 10;
const DATE_QUERY_KEYS = {
  start: ["startDate", "pickupDate", "from"],
  end: ["endDate", "returnDate", "to"],
};

function getFirstQueryValue(
  searchParams: Pick<URLSearchParams, "get">,
  keys: string[],
) {
  for (const key of keys) {
    const value = searchParams.get(key);

    if (value) {
      return value;
    }
  }

  return "";
}

function parseDateInputValue(value: string) {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  date.setHours(0, 0, 0, 0);
  return date;
}

export function CarsPageClient({ cars }: { cars: Car[] }) {
  const t = useTranslations("Catalog");
  const locale = useLocale() === "en" ? "en" : "ru";
  const { formatPrice } = useCurrency();
  const searchParams = useSearchParams();

  // Состояние всплывающего окна фильтров
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const seatOptions = useMemo<number[]>(() => {
    const seatsSet = new Set(cars.map((car) => car.seats).filter(Boolean));
    return Array.from(seatsSet).sort((a, b) => a - b);
  }, [cars]);

  // 2. Все состояния фильтрации
  const [query, setQuery] = useState("");
  const [activeBody, setActiveBody] = useState<BodyType | "ALL">("ALL");
  const [activeGearbox, setActiveGearbox] = useState<string>("ALL");
  const [activeFuel, setActiveFuel] = useState<string>("ALL");
  const [activeSeats, setActiveSeats] = useState<number | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("DEFAULT");
  const [startDateInput, setStartDateInput] = useState(() =>
    getFirstQueryValue(searchParams, DATE_QUERY_KEYS.start).slice(0, 10),
  );
  const [endDateInput, setEndDateInput] = useState(() =>
    getFirstQueryValue(searchParams, DATE_QUERY_KEYS.end).slice(0, 10),
  );

  const selectedPeriod = useMemo(() => {
    const startDate = parseDateInputValue(startDateInput);
    const endDate = parseDateInputValue(endDateInput);

    if (!startDate || !endDate || endDate <= startDate) {
      return null;
    }

    return { startDate, endDate };
  }, [startDateInput, endDateInput]);

  const today = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  const getCatalogPrice = useCallback(
    (car: Car, targetCurrency: Currency) => {
      if (selectedPeriod) {
        return getMinimumDailyPriceForPeriod({
          car,
          startDate: selectedPeriod.startDate,
          endDate: selectedPeriod.endDate,
          currency: targetCurrency,
        });
      }

      return getDailyPrice(today, car, targetCurrency).price;
    },
    [selectedPeriod, today],
  );

  const pricedCars = useMemo(
    () =>
      cars.map((car) => ({
        car,
        displayPrices: {
          usd: getCatalogPrice(car, "USD"),
          amd: getCatalogPrice(car, "AMD"),
          rub: getCatalogPrice(car, "RUB"),
        },
      })),
    [cars, getCatalogPrice],
  );

  // 1. Границы цен и варианты мест из списка авто
  const { absoluteMinPrice, absoluteMaxPrice } = useMemo(() => {
    if (pricedCars.length === 0) return { absoluteMinPrice: 0, absoluteMaxPrice: 0 };
    const prices = pricedCars.map(({ displayPrices }) => displayPrices.usd);
    const min = Math.floor(Math.min(...prices) / PRICE_STEP) * PRICE_STEP;
    const max = Math.ceil(Math.max(...prices) / PRICE_STEP) * PRICE_STEP;
    return { absoluteMinPrice: min, absoluteMaxPrice: max };
  }, [pricedCars]);

  const [userPriceRange, setUserPriceRange] = useState<{
    min: number | null;
    max: number | null;
  }>({
    min: null,
    max: null,
  });

  // 3. Вычисляемый диапазон цены
  const priceRange = useMemo(
    () => ({
      min: userPriceRange.min ?? absoluteMinPrice,
      max: userPriceRange.max ?? absoluteMaxPrice,
    }),
    [userPriceRange, absoluteMinPrice, absoluteMaxPrice],
  );

  // 4. Обработчики слайдера цен
  const handleMinPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), priceRange.max - PRICE_STEP);
    setUserPriceRange((prev) => ({ ...prev, min: value }));
  };

  const handleMaxPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), priceRange.min + PRICE_STEP);
    setUserPriceRange((prev) => ({ ...prev, max: value }));
  };

  const minPercent = useMemo(() => {
    if (absoluteMaxPrice === absoluteMinPrice) return 0;
    return (
      ((priceRange.min - absoluteMinPrice) /
        (absoluteMaxPrice - absoluteMinPrice)) *
      100
    );
  }, [priceRange.min, absoluteMinPrice, absoluteMaxPrice]);

  const maxPercent = useMemo(() => {
    if (absoluteMaxPrice === absoluteMinPrice) return 100;
    return (
      ((priceRange.max - absoluteMinPrice) /
        (absoluteMaxPrice - absoluteMinPrice)) *
      100
    );
  }, [priceRange.max, absoluteMinPrice, absoluteMaxPrice]);

  // 5. Подсчет активных фильтров для бейджа
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (query.trim() !== "") count++;
    if (activeBody !== "ALL") count++;
    if (activeGearbox !== "ALL") count++;
    if (activeFuel !== "ALL") count++;
    if (activeSeats !== "ALL") count++;
    if (userPriceRange.min !== null || userPriceRange.max !== null) count++;
    if (startDateInput || endDateInput) count++;
    return count;
  }, [
    query,
    activeBody,
    activeGearbox,
    activeFuel,
    activeSeats,
    userPriceRange,
    startDateInput,
    endDateInput,
  ]);

  // 6. Фильтрация и Сортировка
  const filteredAndSortedCars = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = pricedCars.filter(({ car, displayPrices }) => {
      const matchesBody = activeBody === "ALL" || car.body === activeBody;
      const matchesGearbox =
        activeGearbox === "ALL" || car.gearbox === activeGearbox;
      const matchesFuel = activeFuel === "ALL" || car.fuel === activeFuel;
      const matchesSeats =
        activeSeats === "ALL" || car.seats === Number(activeSeats);

      const carPrice = displayPrices.usd;
      const matchesPrice =
        carPrice >= priceRange.min && carPrice <= priceRange.max;

      if (
        !(
          matchesBody &&
          matchesGearbox &&
          matchesFuel &&
          matchesSeats &&
          matchesPrice
        )
      ) {
        return false;
      }

      const bodyLabel = getLocalizedEnumLabel(car.body, BODY_OPTIONS, locale);
      const fuelLabel = getLocalizedEnumLabel(car.fuel, FUEL_OPTIONS, locale);
      const gearboxLabel = getLocalizedEnumLabel(
        car.gearbox,
        GEARBOX_OPTIONS,
        locale,
      );
      const colorLabel = getLocalizedFieldValue(car.color, locale);

      return `${car.brand} ${car.model} ${colorLabel} ${bodyLabel} ${fuelLabel} ${gearboxLabel}`
        .toLowerCase()
        .includes(normalizedQuery);
    });

    return filtered.sort((a, b) => {
      if (sortBy === "PRICE_ASC") {
        return a.displayPrices.usd - b.displayPrices.usd;
      }
      if (sortBy === "PRICE_DESC") {
        return b.displayPrices.usd - a.displayPrices.usd;
      }
      if (sortBy === "NEWEST") {
        return b.car.year - a.car.year;
      }
      return 0;
    });
  }, [
    pricedCars,
    query,
    activeBody,
    activeGearbox,
    activeFuel,
    activeSeats,
    priceRange,
    sortBy,
    locale,
  ]);

  const handleResetFilters = () => {
    setQuery("");
    setActiveBody("ALL");
    setActiveGearbox("ALL");
    setActiveFuel("ALL");
    setActiveSeats("ALL");
    setUserPriceRange({ min: null, max: null });
    setStartDateInput("");
    setEndDateInput("");
    setSortBy("DEFAULT");
  };

  const renderFilterButtons = useCallback(
    <T extends string | number>(
      options: { value: T; localized: Record<string, string> }[],
      currentValue: T | "ALL",
      onChange: (value: T | "ALL") => void,
      allLabel: string,
    ) => {
      const allOptions = [
        { value: "ALL" as const, localized: { en: allLabel, ru: allLabel } },
        ...options,
      ];

      return (
        <div className="flex flex-wrap gap-2">
          {allOptions.map((opt) => {
            const isActive = currentValue === opt.value;
            return (
              <button
                key={String(opt.value)}
                onClick={() => onChange(opt.value)}
                className={`h-9 shrink-0 rounded-lg border px-3 text-xs font-medium transition ${
                  isActive
                    ? "border-[#FF7A00] bg-[#FF7A00] text-black"
                    : "border-[#2A2A2A] bg-[#0B0B0B] text-white hover:border-[#FF7A00]"
                }`}
                type="button"
              >
                {opt.localized[locale] || opt.localized["en"]}
              </button>
            );
          })}
        </div>
      );
    },
    [locale],
  );

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Стили для кастомного вебкит-ползунка */}
      <style jsx global>{`
        input[type="range"]::-webkit-slider-thumb {
          pointer-events: auto;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background-color: #ff7a00;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
          cursor: pointer;
          -webkit-appearance: none;
          transition: transform 0.1s ease;
        }
        input[type="range"]::-webkit-slider-thumb:hover {
          transform: scale(1.15);
        }
        input[type="range"]::-moz-range-thumb {
          pointer-events: auto;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background-color: #ff7a00;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
          cursor: pointer;
        }
      `}</style>

      {/* HEADER */}
      <header className="flex flex-col gap-5 border-b border-[#2A2A2A] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
            {t("badge")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-5xl">
            {t("title")}
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center lg:min-w-97.5">
          {[
            { value: "24/7", label: t("support") },
            { value: cars.length, label: t("carsCount") },
            { value: "Premium", label: t("curatedFleet") },
          ].map((stat, i) => (
            <div
              key={i}
              className="border-l border-[#2A2A2A] px-3 first:border-none md:first:border-l"
            >
              <p className="text-2xl font-semibold text-white">{stat.value}</p>
              <p className="mt-1 text-sm text-[#A3A3A3]">{stat.label}</p>
            </div>
          ))}
        </div>
      </header>

      {/* ВЕРХНЯЯ ПАНЕЛЬ: ПОИСК + КНОПКА ФИЛЬТРОВ + СОРТИРОВКА */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Поисковая строка через Flexbox (100% защита от наложения в Safari) */}
        <div className="flex h-12 flex-1 items-center gap-3 rounded-xl border border-[#2A2A2A] bg-[#171717] px-4 transition focus-within:border-[#FF7A00]">
          {/* Иконка лупы — обычный флекс-элемент перед текстом */}
          <svg
            width="20"
            height="20"
            className="h-5 w-5 shrink-0 text-[#A3A3A3]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>

          {/* Прозрачный инпут без отступов и рамок */}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            className="h-full w-full bg-transparent text-sm text-white outline-none placeholder:text-[#A3A3A3]"
            placeholder={t("searchPlaceholder")}
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Кнопка вызова модального окна фильтров */}
          <button
            onClick={() => setIsFilterOpen(true)}
            type="button"
            className="flex h-12 items-center gap-2.5 rounded-xl border border-[#2A2A2A] bg-[#171717] px-5 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00]"
          >
            {/* ИСПРАВЛЕННАЯ ИКОНКА ФИЛЬТРА: добавлены width="20" и height="20" */}
            <svg
              width="20"
              height="20"
              className="h-5 w-5 shrink-0 text-[#FF7A00]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            <span>{t("filters")}</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF7A00] text-xs font-bold text-black">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Сортировка */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-12 cursor-pointer rounded-xl border border-[#2A2A2A] bg-[#171717] px-4 text-sm font-medium text-white outline-none transition focus:border-[#FF7A00]"
          >
            <option value="DEFAULT">
              {locale === "en" ? "Sort by: Default" : "По умолчанию"}
            </option>
            <option value="PRICE_ASC">
              {locale === "en" ? "Price: Low to High" : "Сначала дешевле"}
            </option>
            <option value="PRICE_DESC">
              {locale === "en" ? "Price: High to Low" : "Сначала дороже"}
            </option>
            <option value="NEWEST">
              {locale === "en" ? "Newest First" : "Сначала новые"}
            </option>
          </select>
        </div>
      </div>

      {/* ВСПЛЫВАЮЩЕЕ МОДАЛЬНОЕ ОКНО ФИЛЬТРОВ */}
      {isFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#2A2A2A] bg-[#171717] p-6 shadow-2xl">
            {/* Шапка модального окна */}
            <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-4">
              <h2 className="text-xl font-bold text-white">
                {locale === "en" ? "Filter Vehicles" : "Фильтрация автомобилей"}
              </h2>
              <button
                onClick={() => setIsFilterOpen(false)}
                type="button"
                className="rounded-lg p-2 text-[#A3A3A3] transition hover:bg-[#2A2A2A] hover:text-white"
              >
                <svg
                  width="24"
                  height="24"
                  className="h-6 w-6 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Содержимое фильтрации с прокруткой */}
            <div className="flex-1 overflow-y-auto space-y-6 py-4 pr-1">
              {/* Тип кузова */}
              <div>
                <label className="mb-3 block text-sm font-semibold text-white">
                  {locale === "en" ? "Body Type" : "Тип кузова"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {BODY_FILTER_OPTIONS.map((filter) => {
                    const isActive = activeBody === filter.value;
                    return (
                      <button
                        key={filter.value}
                        onClick={() => setActiveBody(filter.value)}
                        className={`h-9 rounded-lg border px-3 text-xs font-medium transition ${
                          isActive
                            ? "border-[#FF7A00] bg-[#FF7A00] text-black"
                            : "border-[#2A2A2A] bg-[#0B0B0B] text-white hover:border-[#FF7A00]"
                        }`}
                        type="button"
                      >
                        {filter.localized[locale]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ползунок цены */}
              {absoluteMaxPrice > absoluteMinPrice && (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-4">
                    <label className="text-sm font-semibold text-white">
                      {locale === "en" ? "Price per day" : "Цена за сутки"}
                    </label>
                    <div className="rounded-md border border-[#2A2A2A] bg-[#0B0B0B] px-3 py-1 text-sm font-medium text-[#FF7A00]">
                      ${priceRange.min} — ${priceRange.max}
                    </div>
                  </div>

                  {/* Четко видимая линия трека */}
                  <div className="relative flex h-8 w-full items-center touch-none select-none px-1">
                    {/* Фоновая линия */}
                    <div className="absolute h-2.5 w-full rounded-full bg-[#3A3A3A] border border-[#2A2A2A]" />
                    {/* Активный отрезок */}
                    <div
                      className="absolute h-2.5 rounded-full bg-[#FF7A00]"
                      style={{
                        left: `${minPercent}%`,
                        right: `${100 - maxPercent}%`,
                      }}
                    />
                    <input
                      type="range"
                      min={absoluteMinPrice}
                      max={absoluteMaxPrice}
                      step={PRICE_STEP}
                      value={priceRange.min}
                      onChange={handleMinPriceChange}
                      className="pointer-events-none absolute inset-0 z-10 w-full appearance-none bg-transparent"
                      style={{ WebkitAppearance: "none" }}
                    />
                    <input
                      type="range"
                      min={absoluteMinPrice}
                      max={absoluteMaxPrice}
                      step={PRICE_STEP}
                      value={priceRange.max}
                      onChange={handleMaxPriceChange}
                      className="pointer-events-none absolute inset-0 z-20 w-full appearance-none bg-transparent"
                      style={{ WebkitAppearance: "none" }}
                    />
                  </div>

                  <div className="mt-1 flex justify-between px-1 text-xs text-[#A3A3A3]">
                    <span>${absoluteMinPrice}</span>
                    <span>${absoluteMaxPrice}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-3 block text-sm font-semibold text-white">
                  {locale === "en" ? "Rental period" : "Период аренды"}
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <span className="mb-1 block text-xs font-medium text-[#A3A3A3]">
                      {locale === "en" ? "From" : "С даты"}
                    </span>
                    <input
                      type="date"
                      value={startDateInput}
                      onChange={(event) => setStartDateInput(event.target.value)}
                      className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-xs font-medium text-[#A3A3A3]">
                      {locale === "en" ? "To" : "До даты"}
                    </span>
                    <input
                      type="date"
                      value={endDateInput}
                      min={startDateInput || undefined}
                      onChange={(event) => setEndDateInput(event.target.value)}
                      className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                    />
                  </div>
                </div>
              </div>

              {/* Коробка передач */}
              <div>
                <label className="mb-3 block text-sm font-semibold text-white">
                  {t("specs.gearbox")}
                </label>
                {renderFilterButtons(
                  GEARBOX_OPTIONS,
                  activeGearbox,
                  setActiveGearbox,
                  locale === "en" ? "All" : "Все",
                )}
              </div>

              {/* Двигатель */}
              <div>
                <label className="mb-3 block text-sm font-semibold text-white">
                  {t("specs.fuel")}
                </label>
                {renderFilterButtons(
                  FUEL_OPTIONS,
                  activeFuel,
                  setActiveFuel,
                  locale === "en" ? "Any" : "Любое",
                )}
              </div>

              {/* Места */}
              {seatOptions.length > 0 && (
                <div>
                  <label className="mb-3 block text-sm font-semibold text-white">
                    {t("specs.seats")}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      {
                        value: "ALL" as const,
                        label: locale === "en" ? "Any" : "Любое",
                      },
                      ...seatOptions.map((s: number) => ({
                        value: s,
                        label: `${s}`,
                      })),
                    ].map((opt) => {
                      const isActive = activeSeats === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          onClick={() => setActiveSeats(opt.value)}
                          className={`h-9 min-w-11 shrink-0 rounded-lg border px-3 text-xs font-medium transition ${
                            isActive
                              ? "border-[#FF7A00] bg-[#FF7A00] text-black"
                              : "border-[#2A2A2A] bg-[#0B0B0B] text-white hover:border-[#FF7A00]"
                          }`}
                          type="button"
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Подвал модального окна */}
            <div className="flex items-center justify-between border-t border-[#2A2A2A] pt-4">
              <button
                onClick={handleResetFilters}
                type="button"
                className="text-xs font-medium text-[#FF7A00] transition hover:underline"
              >
                {locale === "en" ? "Reset all" : "Сбросить всё"}
              </button>
              <button
                onClick={() => setIsFilterOpen(false)}
                type="button"
                className="rounded-xl bg-[#FF7A00] px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-[#ff8f26]"
              >
                {locale === "en"
                  ? `Show (${filteredAndSortedCars.length})`
                  : `Показать (${filteredAndSortedCars.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* КАТАЛОГ МАШИН */}
      {filteredAndSortedCars.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredAndSortedCars.map(({ car, displayPrices }) => {
            const imageUrl = car.images?.[0]?.url ?? "/placeholder-car.png";

            return (
              <article
                key={car.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#171717]"
              >
                {/* Картинка машины с флагом unoptimized для гарантированного вывода */}
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0B0B0B]">
                  <Image
                    alt={`${car.brand} ${car.model}`}
                    fill
                    unoptimized
                    loading="eager"
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    src={imageUrl}
                  />
                  <div className="absolute left-3 top-3 rounded-md bg-black/75 px-3 py-1 text-sm font-medium text-white">
                    {car.year}
                  </div>
                </div>

                <div className="flex grow flex-col gap-5 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#A3A3A3]">{car.brand}</p>
                      <h2 className="mt-1 text-xl font-semibold leading-snug text-white">
                        {car.model}
                      </h2>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-lg font-semibold text-[#FF7A00]">
                        {formatPrice(displayPrices)}
                      </p>
                      <p className="mt-1 text-xs text-[#A3A3A3]">
                        {selectedPeriod
                          ? locale === "en"
                            ? "min. per day"
                            : "мин. за сутки"
                          : t("perDay")}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 border-t border-[#2A2A2A] pt-4 text-sm">
                    {[
                      {
                        label: t("specs.body"),
                        value: getLocalizedEnumLabel(
                          car.body,
                          BODY_OPTIONS,
                          locale,
                        ),
                      },
                      {
                        label: t("specs.fuel"),
                        value: getLocalizedEnumLabel(
                          car.fuel,
                          FUEL_OPTIONS,
                          locale,
                        ),
                      },
                      {
                        label: t("specs.gearbox"),
                        value: getLocalizedEnumLabel(
                          car.gearbox,
                          GEARBOX_OPTIONS,
                          locale,
                        ),
                      },
                      { label: t("specs.seats"), value: `${car.seats}` },
                    ].map((spec) => (
                      <div key={spec.label}>
                        <dt className="text-[#A3A3A3]">{spec.label}</dt>
                        <dd className="mt-1 font-medium text-white">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto pt-2">
                    {car.quantity > 0 ? (
                      <Link
                        href={`/booking/${car.id}`}
                        className="flex h-12 w-full items-center justify-center rounded-lg bg-[#FF7A00] px-4 text-sm font-semibold text-black transition hover:bg-[#ff8f26] focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:ring-offset-2 focus:ring-offset-[#171717]"
                      >
                        {t("book")}
                      </Link>
                    ) : (
                      <button
                        disabled
                        type="button"
                        className="h-12 w-full cursor-not-allowed rounded-lg bg-[#2a2a2a] px-4 text-sm font-semibold text-gray-300 transition focus:outline-none"
                      >
                        {t("outOfStock")}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2A2A2A] bg-[#171717] py-16 text-center">
          <p className="text-lg font-medium text-white">
            {locale === "en"
              ? "No cars match your filter criteria"
              : "Машины по выбранным фильтрам не найдены"}
          </p>
          <button
            onClick={handleResetFilters}
            type="button"
            className="mt-5 rounded-lg bg-[#FF7A00] px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-[#ff8f26]"
          >
            {locale === "en" ? "Reset filters" : "Сбросить фильтры"}
          </button>
        </div>
      )}
    </main>
  );
}
