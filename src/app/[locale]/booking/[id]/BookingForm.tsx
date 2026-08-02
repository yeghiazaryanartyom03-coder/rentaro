"use client";

import { useState, useMemo } from "react";
import { type Car, type Addon } from "@/lib/types";
import { calculateBookingPrice } from "@/lib/pricing"; // Путь к твоей утилите
import axios from "axios";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { DateTimePickerWithPrices } from "./date-time-picker";

interface BookingFormProps {
  car: Car;
  addons?: Addon[];
}

export default function BookingForm({ car, addons = [] }: BookingFormProps) {
  const t = useTranslations("Booking");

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
  >({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const isBaseAvailable = car.quantity > 0;

  const toggleAddon = (addonId: string) => {
    setSelectedAddonDays((prev) => {
      if (prev[addonId]) {
        const rest = { ...prev };
        delete rest[addonId];
        return rest;
      }

      return {
        ...prev,
        [addonId]: Math.max(1, rentalDays || 1),
      };
    });
  };

  const updateAddonDays = (addonId: string, value: string) => {
    const nextValue = Number(value);
    const maxDays = Math.max(1, rentalDays || 1);
    const days = Number.isFinite(nextValue)
      ? Math.min(Math.max(1, Math.floor(nextValue)), maxDays)
      : 1;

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

  const rentalDays = (() => {
    if (!formData.pickupDate || !formData.returnDate || dateError) return 0;
    const pickup = new Date(formData.pickupDate).getTime();
    const dropoff = new Date(formData.returnDate).getTime();
    if (dropoff <= pickup) return 0;

    const diffMs = dropoff - pickup;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  })();

  const selectedAddons = useMemo(
    () =>
      Object.entries(selectedAddonDays).map(([id, days]) => ({
        id,
        days: Math.min(Math.max(1, days), Math.max(1, rentalDays || days)),
      })),
    [selectedAddonDays, rentalDays],
  );

  const addonDayOptions = useMemo(
    () =>
      Array.from(
        { length: Math.max(1, rentalDays || 1) },
        (_, index) => index + 1,
      ),
    [rentalDays],
  );

  // Расчет сезонной стоимости автомобиля
  const carPriceCalculation = useMemo(() => {
    if (
      rentalDays <= 0 ||
      !formData.pickupDate ||
      !formData.returnDate ||
      dateError
    ) {
      return null;
    }

    return calculateBookingPrice({
      basePricePerDay: car.priceAMD || 0,
      startDate: new Date(formData.pickupDate),
      endDate: new Date(formData.returnDate),
      seasonalRates: car.seasonalRates || [],
    });
  }, [
    formData.pickupDate,
    formData.returnDate,
    rentalDays,
    dateError,
    car.priceAMD,
    car.seasonalRates,
  ]);

  // Расчет итоговой суммы: Тарифы машины + Дополнительные услуги
  const calculatedTotalAMD = useMemo(() => {
    if (!carPriceCalculation) return 0;

    const addonsTotalPrice = addons
      .filter((addon) => selectedAddonDays[addon.id])
      .reduce((sum, addon) => {
        const days = Math.min(
          Math.max(1, selectedAddonDays[addon.id]),
          rentalDays,
        );
        return sum + addon.pricePerDay * days;
      }, 0);

    return carPriceCalculation.totalPrice + addonsTotalPrice;
  }, [carPriceCalculation, addons, selectedAddonDays, rentalDays]);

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
      await axios.post("/api/booking", {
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
      });

      toast.success(t("successTitle"));
      setSubmitSuccess(true);
    } catch (error: unknown) {
      console.error("Ошибка при бронировании:", error);
      const message =
        axios.isAxiosError<{ message?: string }>(error) &&
        error.response?.data?.message
          ? error.response.data.message
          : "Error / Ошибка";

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
      <div className="max-w-xl mx-auto p-8 bg-gray-800 rounded-2xl border border-green-500/30 text-center shadow-2xl">
        <h2 className="text-3xl font-bold text-orange-500 mb-4">
          {t("successTitle")}
        </h2>
        <p className="text-gray-300 text-lg mb-6">{t("successText")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-8 bg-[#0f1013] rounded-2xl border border-gray-700 shadow-2xl">
      <div className="mb-6 border-b border-gray-700 pb-4">
        <h1 className="text-2xl font-bold text-white mb-1">
          {t("title")} {car.brand || `ID ${car.id}`}
        </h1>
        <p className="text-sm text-gray-400">
          {t("statusLabel")}{" "}
          {isBaseAvailable ? (
            <span className="text-orange-500 font-medium">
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
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
    currency={"AMD"} // "AMD" | "USD" | "RUB"
  />

  <DateTimePickerWithPrices
    label={t("labels.returnDate")}
    value={formData.returnDate}
    minDate={formData.pickupDate || minPickupDateTime}
    onChange={(val) =>
      setFormData((prev) => ({ ...prev, returnDate: val }))
    }
    car={car}
    currency={"AMD"}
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
              className="w-full h-10 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
              className="w-full h-10 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition"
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
              {t("labels.addonsTitle") || "Дополнительные услуги"}
            </label>
            <div className="space-y-2">
              {addons.map((addon) => {
                const selectedDays = selectedAddonDays[addon.id];
                const isSelected = Boolean(selectedDays);
                return (
                  <div
                    key={addon.id}
                    onClick={() => toggleAddon(addon.id)}
                    className={`flex items-center justify-between p-3.5 rounded-xl border transition cursor-pointer select-none ${
                      isSelected
                        ? "bg-orange-500/10 border-orange-500 text-white"
                        : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                      />
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            isSelected ? "text-white" : "text-gray-200"
                          }`}
                        >
                          {t(addon.labelKey)}
                        </p>
                        {addon.descKey && (
                          <p className="text-xs text-gray-400">
                            {t(addon.descKey)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-orange-500">
                        +{addon.pricePerDay.toLocaleString("ru-RU")} ֏
                      </span>
                      <span className="text-xs text-gray-500 block">/день</span>
                      {isSelected && (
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
                            value={Math.min(
                              selectedDays,
                              Math.max(1, rentalDays || selectedDays),
                            )}
                            onChange={(event) =>
                              updateAddonDays(addon.id, event.target.value)
                            }
                            className="h-8 w-20 rounded-md border border-gray-700 bg-gray-950 px-2 text-sm text-white outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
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

        {/* Расширенный блок детализации цены с сезонностью */}
        {carPriceCalculation && rentalDays > 0 && (
          <div className="p-4 bg-gray-900 rounded-xl border border-gray-800 space-y-3">
            {/* Плашка применённого сезона */}
            {carPriceCalculation.hasSeasonalRateApplied && (
              <div className="flex items-center justify-between px-3 py-2 bg-orange-500/10 border border-orange-500/30 rounded-lg text-xs text-orange-400 font-medium">
                <span>
                  {t("seasonalRateApplied") || "Применён сезонный тариф"}
                </span>
                <span className="relative group cursor-pointer font-bold text-orange-400">
                  ⓘ
                  <span className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-56 p-2 bg-gray-950 text-gray-300 text-[11px] rounded-md border border-gray-700 shadow-xl font-normal leading-tight z-20">
                    {t("seasonalTooltip") ||
                      "Цена зависит от спроса, праздников и дней недели."}
                  </span>
                </span>
              </div>
            )}

            {/* Разбивка по дням аренды авто */}
            <div className="space-y-1.5 text-xs text-gray-300">
              <span className="text-gray-400 font-medium block mb-1">
                {t("priceBreakdownTitle") || "Детализация аренды:"}
              </span>
              {carPriceCalculation.breakdown.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-gray-400">
                    • {item.name} ({item.daysCount} дн. ×{" "}
                    {item.pricePerDay.toLocaleString()} ֏)
                  </span>
                  <span className="font-medium text-white">
                    {item.subtotal.toLocaleString()} ֏
                  </span>
                </div>
              ))}

              {/* Выбранные доп. услуги в детализации */}
              {addons
                .filter((addon) => selectedAddonDays[addon.id])
                .map((addon) => {
                  const days = Math.min(
                    Math.max(1, selectedAddonDays[addon.id]),
                    rentalDays,
                  );
                  const subtotal = addon.pricePerDay * days;
                  return (
                    <div
                      key={addon.id}
                      className="flex justify-between items-center text-orange-400/90"
                    >
                      <span>
                        • {t(addon.labelKey)} ({days} дн. ×{" "}
                        {addon.pricePerDay.toLocaleString()} ֏)
                      </span>
                      <span className="font-medium">
                        +{subtotal.toLocaleString()} ֏
                      </span>
                    </div>
                  );
                })}
            </div>

            <hr className="border-gray-800 my-2" />

            {/* Итоговая сумма */}
            <div className="flex justify-between items-end pt-1">
              <div>
                <span className="text-xs text-gray-400 block">
                  {t("totalForDays", { days: rentalDays })}
                </span>
                <span className="text-sm font-medium text-gray-200">
                  {t("totalPriceLabel") || "Итоговая стоимость"}
                </span>
              </div>
              <div className="text-2xl font-bold text-orange-500">
                {calculatedTotalAMD.toLocaleString()} ֏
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
              ? "bg-orange-500 hover:bg-orange-600 text-white cursor-pointer active:scale-[0.99]"
              : "bg-gray-700 text-gray-400 cursor-not-allowed"
          }`}
        >
          {getButtonText()}
        </button>
      </form>
    </div>
  );
}
