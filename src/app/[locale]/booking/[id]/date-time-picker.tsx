"use client";

import React, { useState } from "react";
import { format, isBefore, startOfDay } from "date-fns";
import { ru } from "date-fns/locale";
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

export function DateTimePickerWithPrices({
  label,
  value,
  minDate,
  onChange,
  car,
  currency = "AMD",
}: DatePickerProps) {
  const currencySymbol = { AMD: "֏", USD: "$", RUB: "₽" }[currency];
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
          className="w-full h-12 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white hover:border-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 transition text-left flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-orange-500" />
            <span>
              {currentDate
                ? format(currentDate, "d MMM yyyy, HH:mm", { locale: ru })
                : "Выберите дату"}
            </span>
          </div>
        </PopoverTrigger>

        <PopoverContent
          className="w-auto p-4 bg-gray-900 border border-gray-800 rounded-xl text-white shadow-2xl"
          align="start"
        >
          {/* Календарь Shadcn с внедрёнными ценами */}
          <Calendar
            mode="single"
            selected={currentDate}
            onSelect={(date) => {
              handleDateSelect(date);
              setIsOpen(false);
            }}
            disabled={(date) => isBefore(date, startOfDay(minDateTime))}
            locale={ru}
            components={{
              DayButton: ({ day, ...props }) => {
                const date = day.date;
                const { price, isSeasonal } = getDailyPrice(
                  date,
                  car,
                  currency,
                );

                return (
                  <button {...props} type="button">
                    <div className="flex flex-col items-center justify-center w-full h-full py-1">
                      <span className="text-xs font-medium">
                        {date.getDate()}
                      </span>
                      <span
                        className={`text-[9px] leading-tight mt-0.5 ${
                          isSeasonal
                            ? "font-bold text-orange-400"
                            : "text-gray-400"
                        }`}
                      >
                        {price.toLocaleString()} {currencySymbol}
                      </span>
                    </div>
                  </button>
                );
              },
            }}
          />

          {/* Селектор времени */}
          <div className="pt-3 mt-3 border-t border-gray-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Clock className="w-4 h-4 text-orange-500" />
              <span>Время:</span>
            </div>
            <select
              value={timeValue}
              onChange={handleTimeChange}
              className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-md text-white text-sm focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer"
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
