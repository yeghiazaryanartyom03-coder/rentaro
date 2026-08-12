"use client";

import React, { useState } from "react";
import { format, isBefore, startOfDay } from "date-fns";
import { ru, enUS, hy } from "date-fns/locale";
import { useLocale, useTranslations } from "next-intl";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getDailyPrice } from "@/lib/pricing";
import { Car, Currency } from "@/lib/types";

interface DatePickerProps {
  label: string;
  value: string; // Формат "YYYY-MM-DDTHH:mm"
  minDate?: string;
  onChange: (value: string) => void;
  car: Car;
  currency: Currency;
}

const dateFnsLocales: Record<string, typeof ru> = {
  ru,
  en: enUS,
  am: hy,
  hy,
};

// Символы поддерживаемых валют
const CURRENCY_SYMBOLS: Record<Currency, string> = {
  AMD: "֏",
  USD: "$",
  RUB: "₽",
};

// Вспомогательное форматирование больших чисел (30000 -> 30k)
function formatCompactPrice(price: number): string {
  if (price >= 1000000) {
    return `${(price / 1000000).toFixed(1)}M`;
  }
  if (price >= 1000) {
    return `${Math.round(price / 1000)}k`;
  }
  return price.toString();
}

type DayButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  day: {
    date: Date;
  };
  modifiers?: Record<string, boolean>;
};

export function DateTimePickerWithPrices({
  label,
  value,
  minDate,
  onChange,
  car,
  currency = "AMD",
}: DatePickerProps) {
  const t = useTranslations("Booking");
  const locale = useLocale();
  const dateLocale = dateFnsLocales[locale] || ru;

  const currencySymbol = CURRENCY_SYMBOLS[currency] || "֏";
  const currentDate = value ? new Date(value) : undefined;
  const timeValue = value ? format(new Date(value), "HH:mm") : "10:00";

  const [isOpen, setIsOpen] = useState(false);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (!selectedDate) return;
    const [hours, minutes] = timeValue.split(":");
    selectedDate.setHours(parseInt(hours, 10), parseInt(minutes, 10));
    onChange(format(selectedDate, "yyyy-MM-dd'T'HH:mm"));
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newTime = e.target.value;
    const baseDate = currentDate ? new Date(currentDate) : new Date();
    const [hours, minutes] = newTime.split(":");
    baseDate.setHours(parseInt(hours, 10), parseInt(minutes, 10));
    onChange(format(baseDate, "yyyy-MM-dd'T'HH:mm"));
  };

  const minDateTime = minDate ? new Date(minDate) : new Date();

  return (
    <div className="flex flex-col gap-1">
      <label className="block text-sm font-medium text-gray-300 mb-1">
        {label}
      </label>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          type="button"
          className="w-full h-12 px-4 py-2.5 rounded-xl border border-gray-700/80 bg-gradient-to-r from-gray-900 via-gray-900 to-gray-800 text-white text-left shadow-[0_10px_30px_rgba(0,0,0,0.25)] transition-all duration-200 hover:border-orange-500/50 hover:shadow-[0_12px_35px_rgba(249,115,22,0.18)] focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-orange-500" />
            <span>
              {currentDate
                ? format(currentDate, "d MMM yyyy, HH:mm", { locale: dateLocale })
                : t("placeholders.selectDate")}
            </span>
          </div>
        </PopoverTrigger>

        <PopoverContent
          className="w-83 border border-gray-800/80 bg-gradient-to-br from-[#0B0F17] via-[#111827] to-[#0B0F17] p-4 text-white shadow-[0_25px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl rounded-3xl"
          align="start"
        >
          <Calendar
            mode="single"
            selected={currentDate}
            onSelect={(date) => {
              handleDateSelect(date);
              setIsOpen(false);
            }}
            disabled={(date) => isBefore(date, startOfDay(minDateTime))}
            locale={dateLocale}
            className="rounded-2xl border-none p-0"
            classNames={{
              months: "w-full",
              month: "space-y-3 w-full font-sans",
              month_grid: "w-full border-collapse",
              month_caption: "mb-3 flex items-center justify-between px-1",
              caption_label: "text-sm font-semibold text-gray-100",
              nav: "flex items-center gap-1",
              weekdays: "grid grid-cols-7 gap-1 mb-2",
              weekday:
                "text-gray-500 font-semibold text-[11px] uppercase tracking-[0.24em] text-center",
              week: "grid grid-cols-7 gap-1 mt-1",
              day: "p-0 relative text-center focus-within:relative focus-within:z-20",
              day_button:
                "w-full h-12 p-1 flex flex-col items-center justify-center rounded-2xl transition-all duration-200",
              selected: "",
              today: "",
              disabled: "text-gray-600 opacity-40",
              outside: "text-gray-600/70",
            }}
            components={{
              DayButton: (props: DayButtonProps) => {
                const { day, modifiers, className, disabled, ...buttonProps } = props;
                const date = day.date;
                const isSelected = Boolean(modifiers?.selected);
                const isToday = Boolean(modifiers?.today);
                const isDisabled = Boolean(disabled || modifiers?.disabled);
                const { price, isSeasonal } = getDailyPrice(date, car, currency);

                const buttonClasses = [
                  "group relative flex h-12 w-full flex-col items-center justify-center rounded-2xl border border-transparent p-1.5 text-center font-sans transition-all duration-200",
                  !isDisabled &&
                    "hover:-translate-y-0.5 hover:border-orange-400/40 hover:bg-orange-500/10 hover:shadow-[0_10px_30px_rgba(249,115,22,0.12)]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/70",
                  isSelected
                    ? "bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-lg shadow-orange-500/25"
                    : isToday
                      ? "border border-orange-400/40 bg-orange-500/10 text-orange-300"
                      : "bg-gray-900/70 text-gray-100",
                  isDisabled ? "cursor-not-allowed opacity-40" : "cursor-pointer",
                  className ?? "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button {...buttonProps} type="button" className={buttonClasses}>
                    <div className="flex flex-col items-center justify-center w-full h-full gap-0.5">
                      <span
                        className={`text-base font-bold leading-none tracking-tight ${
                          isSelected ? "text-white" : "text-gray-100"
                        }`}
                      >
                        {date.getDate()}
                      </span>

                      <span
                        className={`text-[10px] leading-none font-medium ${
                          isSelected
                            ? "text-white/90"
                            : isSeasonal
                              ? "text-orange-400 font-semibold"
                              : "text-gray-500"
                        }`}
                      >
                        {formatCompactPrice(price)} {currencySymbol}
                      </span>
                    </div>

                    {isSeasonal && (
                      <span
                        className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
                          isSelected ? "bg-white" : "bg-orange-400"
                        }`}
                      />
                    )}
                  </button>
                );
              },
            }}
          />

          <div className="pt-3 mt-3 border-t border-gray-800/80 flex items-center justify-between gap-3 font-sans">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Clock className="w-4 h-4 text-orange-500" />
              <span>{t("labels.time")}:</span>
            </div>
            <select
              value={timeValue}
              onChange={handleTimeChange}
              className="px-3 py-1.5 bg-gray-900 border border-gray-800 rounded-lg text-white text-sm focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer font-medium shadow-inner"
            >
              {Array.from({ length: 48 }).map((_, i) => {
                const hour = Math.floor(i / 2)
                  .toString()
                  .padStart(2, "0");
                const min = i % 2 === 0 ? "00" : "30";
                const timeStr = `${hour}:${min}`;
                return (
                  <option key={timeStr} value={timeStr}>
                    {timeStr}
                  </option>
                );
              })}
            </select>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
