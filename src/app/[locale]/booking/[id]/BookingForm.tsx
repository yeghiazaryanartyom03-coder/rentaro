"use client";

import { useCallback, useState, useMemo } from "react";
import { type Car, type Addon } from "@/lib/types";
import { calculateBookingPrice } from "@/lib/pricing";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useCurrency } from "@/app/[locale]/context/CurrencyContext";
import { isTranslationAddonLabel } from "@/lib/carAddons";
import { ApiRequestError, requestJson } from "@/lib/apiClient";
import {
  getAddonBillableDays,
  isOneTimeAddon,
  isRequiredAddon,
  MAX_ADDON_BILLABLE_DAYS,
} from "@/lib/addonPricing";
import { DateTimePickerWithPrices } from "./date-time-picker";

interface BookingFormProps {
  car: Car;
  addons?: Addon[];
}

export default function BookingForm({
  car,
  addons = [],
}: BookingFormProps) {
  const t = useTranslations("Booking");
  const getAddonText = (value: string | null | undefined) => {
    if (!value) {
      return "";
    }

    return isTranslationAddonLabel(value) ? t(value) : value;
  };

  // Берем валюту и форматирование прямо из контекста навигации
  const { currency, formatPrice } = useCurrency();

  const getCarPriceForCurrency = useCallback(() => {
    if (currency === "USD") {
      return car.priceUSD || 0;
    }

    if (currency === "RUB") {
      return car.priceRUB || 0;
    }

    return car.priceAMD || 0;
  }, [car.priceAMD, car.priceRUB, car.priceUSD, currency]);

  const getAddonPriceForCurrency = useCallback((addon: Addon) => {
    if (currency === "USD") {
      return addon.priceUSD ?? addon.pricePerDay ?? 0;
    }

    if (currency === "RUB") {
      return addon.priceRUB ?? addon.pricePerDay ?? 0;
    }

    return addon.priceAMD ?? addon.pricePerDay ?? 0;
  }, [currency]);

  const formatCurrentPrice = useCallback((amount: number) => {
    const rounded = Math.round(amount);
    return formatPrice({ usd: rounded, amd: rounded, rub: rounded });
  }, [formatPrice]);

  const minPickupDateTime = useMemo(() => {
    const now = new Date();
    now.setHours(now.getHours() + 1);
    now.setSeconds(0, 0);

    const timezoneOffset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 16);
  }, []);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    pickupDate: "",
    returnDate: "",
    pickupLocation: "airport",
    returnLocation: "office",
  });

  const [selectedAddonDays, setSelectedAddonDays] = useState<
    Record<string, number>
  >(() =>
    Object.fromEntries(
      addons
        .filter((addon) => isRequiredAddon(addon.slug))
        .map((addon) => [addon.id, 1]),
    ),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const isBaseAvailable = car.quantity > 0;

  const toggleAddon = (addonId: string) => {
    const addon = addons.find((item) => item.id === addonId);

    if (addon && isRequiredAddon(addon.slug)) {
      return;
    }

    setSelectedAddonDays((prev) => {
      if (prev[addonId]) {
        const rest = { ...prev };
        delete rest[addonId];
        return rest;
      }

      return {
        ...prev,
        [addonId]: maxAddonDays,
      };
    });
  };

  const updateAddonDays = (addonId: string, value: string) => {
    const addon = addons.find((item) => item.id === addonId);
    const nextValue = Number(value);
    const days = getAddonBillableDays({
      slug: addon?.slug ?? "",
      requestedDays: nextValue,
      rentalDays,
    });

    setSelectedAddonDays((prev) => ({
      ...prev,
      [addonId]: days,
    }));
  };

  // Валидация дат
  const dateError = useMemo(() => {
    if (!formData.pickupDate || !formData.returnDate) return null;
    const bookedDates = car.bookings ?? [];

    const pickup = new Date(formData.pickupDate).getTime();
    const dropoff = new Date(formData.returnDate).getTime();

    if (!Number.isFinite(pickup) || !Number.isFinite(dropoff)) {
      return "errors.invalidDates";
    }

    if (dropoff <= pickup) {
      return "errors.returnBeforePickup";
    }

    const overlappingBookings = bookedDates.filter((booking) => {
      const bookedStart = new Date(booking.startDate).getTime();
      const bookedEnd = new Date(booking.endDate).getTime();

      return pickup < bookedEnd && dropoff > bookedStart;
    });

    if (overlappingBookings.length >= car.quantity) {
      return "errors.overlapping";
    }

    return null;
  }, [formData.pickupDate, formData.returnDate, car.bookings, car.quantity]);

  const fallbackRentalDays = (() => {
    if (!formData.pickupDate || !formData.returnDate || dateError) return 0;
    const pickup = new Date(formData.pickupDate).getTime();
    const dropoff = new Date(formData.returnDate).getTime();
    if (dropoff <= pickup) return 0;

    const diffMs = dropoff - pickup;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  })();

  // Расчет стоимости в AMD
  const carPriceCalculation = useMemo(() => {
    if (
      fallbackRentalDays <= 0 ||
      !formData.pickupDate ||
      !formData.returnDate ||
      dateError
    ) {
      return null;
    }

    return calculateBookingPrice({
      basePricePerDay: getCarPriceForCurrency(),
      startDate: new Date(formData.pickupDate),
      endDate: new Date(formData.returnDate),
      seasonalRates: car.seasonalRates || [],
      durationRates: car.durationRates || [],
      currency,
    });
  }, [
    formData.pickupDate,
    formData.returnDate,
    fallbackRentalDays,
    dateError,
    car.seasonalRates,
    car.durationRates,
    currency,
    getCarPriceForCurrency,
  ]);

  const rentalDays = carPriceCalculation?.totalDays ?? fallbackRentalDays;
  const maxAddonDays = Math.max(
    1,
    Math.min(rentalDays || 1, MAX_ADDON_BILLABLE_DAYS),
  );

  const selectedAddons = addons
    .filter((addon) => selectedAddonDays[addon.id] || isRequiredAddon(addon.slug))
    .map((addon) => ({
      id: addon.id,
      days: getAddonBillableDays({
        slug: addon.slug,
        requestedDays: selectedAddonDays[addon.id] ?? 1,
        rentalDays,
      }),
    }));

  const addonDayOptions = Array.from(
    { length: maxAddonDays },
    (_, index) => index + 1,
  );

  // Итоговая сумма в AMD
  const calculatedTotalAMD = (() => {
    if (!carPriceCalculation) {
      return 0;
    }

    const addonsTotalPrice = addons
      .filter((addon) => selectedAddonDays[addon.id] || isRequiredAddon(addon.slug))
      .reduce((sum, addon) => {
        const days = getAddonBillableDays({
          slug: addon.slug,
          requestedDays: selectedAddonDays[addon.id] ?? 1,
          rentalDays,
        });
        return sum + getAddonPriceForCurrency(addon) * days;
      }, 0);

    return carPriceCalculation.totalPrice + addonsTotalPrice;
  })();

  const isFormValid = useMemo(() => {
    return (
      isBaseAvailable &&
      formData.firstName.trim() !== "" &&
      formData.lastName.trim() !== "" &&
      formData.email.trim() !== "" &&
      formData.phone.trim() !== "" &&
      formData.pickupDate !== "" &&
      formData.returnDate !== "" &&
      !dateError
    );
  }, [formData, isBaseAvailable, dateError]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);

    try {
      await requestJson("/api/booking", {
        method: "POST",
        json: {
          carId: car.id,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          startDate: formData.pickupDate,
          endDate: formData.returnDate,
          pickupLocation: formData.pickupLocation,
          returnLocation: formData.returnLocation,
          selectedAddons,
          totalAmount: calculatedTotalAMD,
          currency,
        },
      });

      toast.success(t("successTitle"));
      setSubmitSuccess(true);
    } catch (error: unknown) {
      console.error("Ошибка при бронировании:", error);
      const message =
        error instanceof ApiRequestError ? error.message : t("errors.default");

      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getButtonText = () => {
    if (isSubmitting) return t("buttons.submitting");
    if (!isBaseAvailable) return t("buttons.noStock");
    if (!formData.pickupDate || !formData.returnDate)
      return t("buttons.selectDates");
    if (dateError) return t("buttons.busy");
    if (!isFormValid) return t("buttons.fillFields");
    return t("buttons.submit");
  };

  if (submitSuccess) {
    return (
      <div className="max-w-xl mx-auto p-8 bg-[#171717] rounded-2xl border border-green-500/30 text-center shadow-2xl">
        <h2 className="text-3xl font-bold text-[#FF7A00] mb-4">
          {t("successTitle")}
        </h2>
        <p className="text-gray-300 text-lg mb-6">{t("successText")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-8 bg-[#0f1013] rounded-2xl border border-gray-700 shadow-2xl">
      {/* Чистая шапка формы без дублирующего переключателя */}
      <div className="mb-6 border-b border-gray-700 pb-4">
        <h1 className="text-2xl font-bold text-white mb-1">
          {t("title")} {car.brand || `ID ${car.id}`}
        </h1>
        <p className="text-sm text-gray-400">
          {t("statusLabel")}{" "}
          {isBaseAvailable ? (
            <span className="text-[#FF7A00] font-medium">
              {t("available")}
            </span>
          ) : (
            <span className="text-red-400 font-medium">{t("unavailable")}</span>
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Блок личных данных */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.firstName")}
            </label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder={t("placeholders.firstName")}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.lastName")}
            </label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder={t("placeholders.lastName")}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.email")}
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="example@mail.com"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.phone")}
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder={t("placeholders.phone")}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
              required
            />
          </div>
        </div>

        <hr className="border-gray-700 my-2" />

        {/* Блок дат */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DateTimePickerWithPrices
            label={t("labels.pickupDate")}
            value={formData.pickupDate}
            minDate={minPickupDateTime}
            onChange={(val) =>
              setFormData((prev) => ({ ...prev, pickupDate: val }))
            }
            car={car}
            currency={currency}
          />

          <DateTimePickerWithPrices
            label={t("labels.returnDate")}
            value={formData.returnDate}
            minDate={formData.pickupDate || minPickupDateTime}
            onChange={(val) =>
              setFormData((prev) => ({ ...prev, returnDate: val }))
            }
            car={car}
            currency={currency}
          />
        </div>

        {/* Блок локаций */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.pickupLocation")}
            </label>
            <select
              name="pickupLocation"
              value={formData.pickupLocation}
              onChange={handleChange}
              className="w-full h-10 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
            >
              <option value="airport">{t("locations.airport")}</option>
              <option value="office">{t("locations.office")}</option>
              <option value="hotel">{t("locations.hotel")}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              {t("labels.returnLocation")}
            </label>
            <select
              name="returnLocation"
              value={formData.returnLocation}
              onChange={handleChange}
              className="w-full h-10 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:border-transparent transition"
            >
              <option value="office">{t("locations.office")}</option>
              <option value="airport">{t("locations.airport")}</option>
            </select>
          </div>
        </div>

        {/* Блок дополнительных услуг */}
        {addons.length > 0 && (
          <div className="space-y-3 pt-2">
            <label className="block text-sm font-medium text-gray-300">
              {t("labels.addonsTitle")}
            </label>
            <div className="space-y-2">
              {addons.map((addon) => {
                const selectedDays = selectedAddonDays[addon.id];
                const isRequired = isRequiredAddon(addon.slug);
                const isOneTime = isOneTimeAddon(addon.slug);
                const isSelected = Boolean(selectedDays) || isRequired;
                const addonPrice = getAddonPriceForCurrency(addon);
                return (
                  <div
                    key={addon.id}
                    onClick={() => toggleAddon(addon.id)}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition select-none ${
                      isSelected
                        ? "bg-[#FF7A00]/10 border-[#FF7A00] text-white"
                        : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600"
                    } ${isRequired ? "cursor-default" : "cursor-pointer"}`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isRequired}
                        onChange={() => {}}
                        className="w-4 h-4 accent-[#FF7A00] rounded cursor-pointer disabled:cursor-default"
                      />
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            isSelected ? "text-white" : "text-gray-200"
                          }`}
                        >
                          {getAddonText(addon.labelKey)}
                        </p>
                        {addon.descKey && (
                          <p className="text-xs text-gray-400">
                            {getAddonText(addon.descKey)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-[#FF7A00]">
                        {addonPrice > 0
                          ? `+${formatCurrentPrice(addonPrice)}`
                          : t("labels.included")}
                      </span>
                      <span className="text-xs text-gray-500 block">
                        {isOneTime
                          ? t("labels.oneTime")
                          : addonPrice > 0
                            ? t("labels.perDay")
                            : t("labels.required")}
                      </span>
                      {isSelected && !isOneTime && !isRequired && (
                        <div
                          className="mt-2 flex items-center justify-end gap-2"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <label
                            className="text-xs text-gray-400"
                            htmlFor={`addon-days-${addon.id}`}
                          >
                            {t("labels.addonDays")}
                          </label>
                          <select
                            id={`addon-days-${addon.id}`}
                            value={getAddonBillableDays({
                              slug: addon.slug,
                              requestedDays: selectedDays ?? 1,
                              rentalDays,
                            })}
                            onChange={(event) =>
                              updateAddonDays(addon.id, event.target.value)
                            }
                            className="h-8 w-20 rounded-md border border-gray-700 bg-gray-950 px-2 text-sm text-white outline-none focus:border-[#FF7A00] focus:ring-1 focus:ring-[#FF7A00]"
                          >
                            {addonDayOptions.map((day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Детализация цены */}
        {carPriceCalculation && rentalDays > 0 && (
          <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 space-y-3">
            {carPriceCalculation.hasSeasonalRateApplied && (
              <div className="flex items-center justify-between px-3 py-2 bg-[#FF7A00]/10 border border-[#FF7A00]/30 rounded-lg text-xs text-[#FF7A00] font-medium">
                <span>{t("seasonalRateApplied")}</span>
                <span className="relative group cursor-pointer font-bold text-[#FF7A00]">
                  ⓘ
                  <span className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-56 p-2 bg-gray-950 text-gray-300 text-[11px] rounded-md border border-gray-700 shadow-xl font-normal leading-tight z-20">
                    {t("seasonalTooltip")}
                  </span>
                </span>
              </div>
            )}

            <div className="space-y-1.5 text-xs text-gray-300">
              <span className="text-gray-400 font-medium block mb-1">
                {t("priceBreakdownTitle")}
              </span>
              {carPriceCalculation.breakdown.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-gray-400">
                    • {item.name} ({item.daysCount} {t("labels.dayUnit")} ×{" "}
                    {formatCurrentPrice(item.pricePerDay)})
                  </span>
                  <span className="font-medium text-white">
                    {formatCurrentPrice(item.subtotal)}
                  </span>
                </div>
              ))}

              {addons
                .filter((addon) => selectedAddonDays[addon.id] || isRequiredAddon(addon.slug))
                .map((addon) => {
                  const days = getAddonBillableDays({
                    slug: addon.slug,
                    requestedDays: selectedAddonDays[addon.id] ?? 1,
                    rentalDays,
                  });
                  const isOneTime = isOneTimeAddon(addon.slug);
                  const addonPrice = getAddonPriceForCurrency(addon);
                  const subtotal = addonPrice * days;
                  return (
                    <div
                      key={addon.id}
                      className="flex justify-between items-center text-[#FF7A00]/90"
                    >
                      <span>
                        • {getAddonText(addon.labelKey)}{" "}
                        {isOneTime
                          ? `(${t("labels.oneTime")})`
                          : `(${days} ${t("labels.dayUnit")} × ${formatCurrentPrice(addonPrice)})`}
                      </span>
                      <span className="font-medium">
                        +{formatCurrentPrice(subtotal)}
                      </span>
                    </div>
                  );
                })}
            </div>

            <hr className="border-gray-800 my-2" />

            <div className="flex justify-between items-end pt-1">
              <div>
                <span className="text-xs text-gray-400 block">
                  {t("totalForDays", { days: rentalDays })}
                </span>
                <span className="text-sm font-medium text-gray-200">
                  {t("totalPriceLabel")}
                </span>
              </div>
              <div className="text-2xl font-bold text-[#FF7A00]">
                {formatCurrentPrice(calculatedTotalAMD)}
              </div>
            </div>
          </div>
        )}

        {/* Ошибка дат */}
        {dateError && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
            {t(dateError)}
          </div>
        )}

        {/* Кнопка отправки */}
        <button
          type="submit"
          disabled={!isFormValid || isSubmitting}
          className={`w-full mt-4 py-3 px-4 rounded-xl font-semibold text-center transition shadow-lg ${
            isFormValid && !isSubmitting
              ? "bg-[#FF7A00] hover:bg-[#e06c00] text-white cursor-pointer active:scale-[0.99]"
              : "bg-gray-700 text-gray-400 cursor-not-allowed"
          }`}
        >
          {getButtonText()}
        </button>
      </form>
    </div>
  );
}
