"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  type Booking,
  type Car,
  type Image as CarImage,
} from "@/lib/types";
import { type BookingStatus } from "@/lib/bookingService";
import { useRouter } from "@/navigation";
import { getLocalizedFieldValue } from "@/lib/carFields";
import { getCarAddonOption } from "@/lib/carAddons";
import {
  createDefaultAddonItems,
  createEmptyCarForm,
  getDurationRateDiscount,
  type CarFormState,
  type DurationRateFormItem,
  type SeasonalRateFormItem,
} from "@/components/admin/adminPanelTypes";
import { AdminCarForm } from "@/components/admin/AdminCarForm";
import { AdminCarsList } from "@/components/admin/AdminCarsList";
import { AdminBookingsList } from "@/components/admin/AdminBookingsList";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { requestJson } from "@/lib/apiClient";

export default function AdminPanel() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [carDeleteTarget, setCarDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [isDeletingCar, setIsDeletingCar] = useState(false);

  const [showCarForm, setShowCarForm] = useState(false);
  const [editingCarId, setEditingCarId] = useState<string | null>(null);
  const [carForm, setCarForm] = useState<CarFormState>(createEmptyCarForm);

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<CarImage[]>([]);
  const [imageReplacements, setImageReplacements] = useState<
    Record<string, File>
  >({});
  const [isSubmittingCar, setIsSubmittingCar] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        const [bookingsResponse, carsResponse] = await Promise.all([
          requestJson<Booking[]>("/api/admin/bookings"),
          requestJson<Car[]>("/api/car"),
        ]);

        if (isMounted) {
          setBookings(bookingsResponse);
          setCars(carsResponse);
        }
      } catch (error) {
        if (isMounted) {
          toast.error("Не удалось загрузить данные панели");
          console.error("Ошибка при загрузке данных панели:", error);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  const router = useRouter();

  const handleLogout = async () => {
    try {
      await requestJson("/api/admin/logout", { method: "POST" });
      toast.success("Вы успешно вышли из системы");

      router.push("/admin/login");
      router.refresh();
    } catch (error) {
      toast.error("Не удалось выйти из системы");
      console.error("Ошибка при логауте:", error);
    }
  };

  const handleStatusChange = async (id: string, newStatus: BookingStatus) => {
    try {
      await requestJson(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        json: { status: newStatus },
      });

      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === id ? { ...booking, status: newStatus } : booking,
        ),
      );

      toast.success(
        newStatus === "confirmed"
          ? "Бронирование подтверждено"
          : "Бронирование отменено",
      );
    } catch (error) {
      toast.error("Ошибка при изменении статуса");
      console.error("Ошибка при изменении статуса:", error);
    }
  };

  const handleDeleteBooking = (booking: Booking) => {
    setDeleteTarget({
      id: booking.id,
      name: `${booking.firstName} ${booking.lastName}`,
    });
  };

  const confirmDeleteBooking = async () => {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);

    try {
      await requestJson(`/api/admin/bookings/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setBookings((prev) =>
        prev.filter((booking) => booking.id !== deleteTarget.id),
      );
      toast.success("Бронирование удалено");
      setDeleteTarget(null);
    } catch (error) {
      toast.error("Ошибка при удалении бронирования");
      console.error("Ошибка при удалении бронирования:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const createSeasonalRateItem = (): SeasonalRateFormItem => ({
    id: `season-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: "",
    startMonth: "",
    startDay: "",
    endMonth: "",
    endDay: "",
    priceAMD: "",
    priceUSD: "",
    priceRUB: "",
  });

  const createDurationRateItem = (): DurationRateFormItem => ({
    id: `duration-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    minDays: "",
    discountPercent: "",
  });

  const resetCarForm = () => {
    setCarForm(createEmptyCarForm());
    setSelectedImages([]);
    setExistingImages([]);
    setImageReplacements({});
    setEditingCarId(null);
  };

  const handleAddSeasonalRate = () => {
    setCarForm((prev) => ({
      ...prev,
      seasonalRates: [...prev.seasonalRates, createSeasonalRateItem()],
    }));
  };

  const handleSeasonalRateChange = (
    id: string,
    field: keyof SeasonalRateFormItem,
    value: string,
  ) => {
    setCarForm((prev) => ({
      ...prev,
      seasonalRates: prev.seasonalRates.map((rate) =>
        rate.id === id ? { ...rate, [field]: value } : rate,
      ),
    }));
  };

  const handleRemoveSeasonalRate = (id: string) => {
    setCarForm((prev) => ({
      ...prev,
      seasonalRates: prev.seasonalRates.filter((rate) => rate.id !== id),
    }));
  };

  const handleAddDurationRate = () => {
    setCarForm((prev) => ({
      ...prev,
      durationRates: [...prev.durationRates, createDurationRateItem()],
    }));
  };

  const handleDurationRateChange = (
    id: string,
    field: keyof DurationRateFormItem,
    value: string,
  ) => {
    setCarForm((prev) => ({
      ...prev,
      durationRates: prev.durationRates.map((rate) =>
        rate.id === id ? { ...rate, [field]: value } : rate,
      ),
    }));
  };

  const handleRemoveDurationRate = (id: string) => {
    setCarForm((prev) => ({
      ...prev,
      durationRates: prev.durationRates.filter((rate) => rate.id !== id),
    }));
  };

  const handleAddonChange = (
    id: string,
    field: "priceAMD" | "priceUSD" | "priceRUB" | "isAvailable",
    value: string | boolean,
  ) => {
    setCarForm((prev) => ({
      ...prev,
      addons: prev.addons.map((addon) =>
        addon.id === id ? { ...addon, [field]: value } : addon,
      ),
    }));
  };

  const handleAddCarClick = () => {
    if (showCarForm && !editingCarId) {
      setShowCarForm(false);
      resetCarForm();
      return;
    }

    resetCarForm();
    setShowCarForm(true);
  };

  const handleEditCar = (car: Car) => {
    const getMonthFromDate = (value?: Date | string | null) => {
      if (!value) {
        return "";
      }

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return "";
      }

      return String(date.getUTCMonth() + 1);
    };

    const getDayFromDate = (value?: Date | string | null) => {
      if (!value) {
        return "";
      }

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return "";
      }

      return String(date.getUTCDate());
    };

    setCarForm({
      id: car.id,
      brand: car.brand,
      model: car.model,
      year: String(car.year),
      priceAMD: String(car.priceAMD),
      priceUSD: String(car.priceUSD),
      priceRUB: String(car.priceRUB),
      fuel: car.fuel ?? "",
      gearbox: car.gearbox,
      body: car.body,
      color: {
        ru: getLocalizedFieldValue(car.color, "ru"),
        en: getLocalizedFieldValue(car.color, "en"),
      },
      engine: car.engine ?? "",
      horsePower: car.horsePower ? String(car.horsePower) : "",
      quantity: String(car.quantity),
      description: {
        ru: getLocalizedFieldValue(car.description, "ru"),
        en: getLocalizedFieldValue(car.description, "en"),
      },
      seats: car.seats ? String(car.seats) : "",
      seasonalRates: (car.seasonalRates ?? []).map((rate, index) => ({
        id: rate.id || `season-${index}`,
        name: rate.name ?? "",
        startMonth: String(rate.startMonth ?? getMonthFromDate(rate.startDate)),
        startDay: String(rate.startDay ?? getDayFromDate(rate.startDate)),
        endMonth: String(rate.endMonth ?? getMonthFromDate(rate.endDate)),
        endDay: String(rate.endDay ?? getDayFromDate(rate.endDate)),
        priceAMD: String(rate.priceAMD ?? 0),
        priceUSD: String(rate.priceUSD ?? 0),
        priceRUB: String(rate.priceRUB ?? 0),
      })),
      durationRates: (car.durationRates ?? []).map((rate, index) => ({
        id: rate.id || `duration-${index}`,
        minDays: String(rate.minDays ?? ""),
        discountPercent: getDurationRateDiscount(car, rate),
      })),
      addons: createDefaultAddonItems(car.addons ?? []),
    });
    setSelectedImages([]);
    setExistingImages(car.images ?? []);
    setImageReplacements({});
    setEditingCarId(car.id);
    setShowCarForm(true);
  };

  const replacementPreviewUrls = useMemo(() => {
    return Object.fromEntries(
      Object.entries(imageReplacements).map(([imageId, file]) => [
        imageId,
        URL.createObjectURL(file),
      ]),
    );
  }, [imageReplacements]);

  useEffect(() => {
    return () => {
      Object.values(replacementPreviewUrls).forEach((url) =>
        URL.revokeObjectURL(url),
      );
    };
  }, [replacementPreviewUrls]);

  const handleRemoveExistingImage = (imageId: string) => {
    setExistingImages((prev) => prev.filter((image) => image.id !== imageId));
    setImageReplacements((prev) => {
      const next = { ...prev };
      delete next[imageId];
      return next;
    });
  };

  const handleReplaceExistingImage = (
    imageId: string,
    fileList: FileList | null,
  ) => {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Выберите файл изображения");
      return;
    }

    setImageReplacements((prev) => ({ ...prev, [imageId]: file }));
  };

  const handleCancelCarEdit = () => {
    resetCarForm();
    setShowCarForm(false);
  };

  const handleSaveCar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmittingCar(true);

    const isValidMonthDay = (month: number, day: number) => {
      if (
        !Number.isInteger(month) ||
        !Number.isInteger(day) ||
        month < 1 ||
        month > 12 ||
        day < 1
      ) {
        return false;
      }

      return day <= new Date(2000, month, 0).getDate();
    };

    const invalidSeasonalRate = carForm.seasonalRates.some((rate) => {
      const priceAMD = Number(rate.priceAMD ?? 0);
      const priceUSD = Number(rate.priceUSD ?? 0);
      const priceRUB = Number(rate.priceRUB ?? 0);
      const startMonth = Number(rate.startMonth);
      const startDay = Number(rate.startDay);
      const endMonth = Number(rate.endMonth);
      const endDay = Number(rate.endDay);

      return (
        !rate.name.trim() ||
        !isValidMonthDay(startMonth, startDay) ||
        !isValidMonthDay(endMonth, endDay) ||
        !Number.isFinite(priceAMD) ||
        priceAMD <= 0 ||
        !Number.isFinite(priceUSD) ||
        priceUSD <= 0 ||
        !Number.isFinite(priceRUB) ||
        priceRUB <= 0
      );
    });

    if (invalidSeasonalRate) {
      toast.error(
        "Проверьте сезонные тарифы: названия, даты и цены должны быть валидны",
      );
      setIsSubmittingCar(false);
      return;
    }

    const durationRateMinDays = carForm.durationRates.map((rate) =>
      Number(rate.minDays),
    );
    const hasDuplicateDurationRate =
      new Set(durationRateMinDays).size !== durationRateMinDays.length;
    const invalidDurationRate = carForm.durationRates.some((rate) => {
      const minDays = Number(rate.minDays);
      const discountPercent = Number(rate.discountPercent ?? 0);

      return (
        !Number.isInteger(minDays) ||
        minDays < 1 ||
        minDays > 31 ||
        !Number.isFinite(discountPercent) ||
        discountPercent < 0 ||
        discountPercent >= 100
      );
    });

    if (hasDuplicateDurationRate || invalidDurationRate) {
      toast.error("Проверьте тарифы по длительности аренды");
      setIsSubmittingCar(false);
      return;
    }

    const normalizedAddonSlugs = carForm.addons.map((addon) => addon.slug);
    const hasDuplicateAddon =
      new Set(normalizedAddonSlugs).size !== normalizedAddonSlugs.length;
    const invalidAddon = carForm.addons.some((addon) => {
      const priceAMD = Number(addon.priceAMD ?? 0);
      const priceUSD = Number(addon.priceUSD ?? 0);
      const priceRUB = Number(addon.priceRUB ?? 0);

      return (
        !getCarAddonOption(addon.slug) ||
        !Number.isFinite(priceAMD) ||
        priceAMD < 0 ||
        !Number.isFinite(priceUSD) ||
        priceUSD < 0 ||
        !Number.isFinite(priceRUB) ||
        priceRUB < 0
      );
    });

    if (hasDuplicateAddon || invalidAddon) {
      toast.error("Проверьте дополнительные услуги и цены");
      setIsSubmittingCar(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("brand", carForm.brand);
      formData.append("model", carForm.model);
      formData.append("year", String(Number(carForm.year)));
      formData.append("priceAMD", String(Number(carForm.priceAMD)));
      formData.append("priceUSD", String(Number(carForm.priceUSD)));
      formData.append("priceRUB", String(Number(carForm.priceRUB)));

      formData.append("fuel", carForm.fuel);
      formData.append("gearbox", carForm.gearbox);
      formData.append("body", carForm.body);
      formData.append("color", JSON.stringify(carForm.color));
      formData.append("description", JSON.stringify(carForm.description));

      formData.append("engine", carForm.engine);
      formData.append(
        "horsePower",
        carForm.horsePower ? String(Number(carForm.horsePower)) : "",
      );
      formData.append("quantity", String(Number(carForm.quantity)));
      formData.append(
        "seats",
        carForm.seats ? String(Number(carForm.seats)) : "",
      );
      formData.append(
        "seasonalRates",
        JSON.stringify(
          carForm.seasonalRates.map((rate) => ({
            id: rate.id,
            name: rate.name.trim(),
            startMonth: Number(rate.startMonth),
            startDay: Number(rate.startDay),
            endMonth: Number(rate.endMonth),
            endDay: Number(rate.endDay),
            priceAMD: Number(rate.priceAMD),
            priceUSD: Number(rate.priceUSD),
            priceRUB: Number(rate.priceRUB),
          })),
        ),
      );
      formData.append(
        "durationRates",
        JSON.stringify(
          carForm.durationRates.map((rate) => ({
            id: rate.id,
            minDays: Number(rate.minDays),
            discountPercent: Number(rate.discountPercent || 0),
          })),
        ),
      );
      formData.append(
        "addons",
        JSON.stringify(
          carForm.addons.map((addon) => {
            const option = getCarAddonOption(addon.slug);

            return {
              id: addon.id,
              slug: option?.slug,
              labelKey: option?.labelKey,
              descKey: option?.descKey,
              priceAMD: Number(addon.priceAMD || 0),
              priceUSD: Number(addon.priceUSD || 0),
              priceRUB: Number(addon.priceRUB || 0),
              isAvailable: addon.isAvailable,
            };
          }),
        ),
      );

      selectedImages.forEach((file) => {
        formData.append("images", file);
      });

      if (editingCarId) {
        const replacementEntries = existingImages
          .map((image) => ({
            imageId: image.id,
            file: imageReplacements[image.id],
          }))
          .filter(
            (entry): entry is { imageId: string; file: File } => !!entry.file,
          );

        formData.append(
          "retainedImageIds",
          JSON.stringify(existingImages.map((image) => image.id)),
        );
        formData.append(
          "imageReplacementIds",
          JSON.stringify(replacementEntries.map((entry) => entry.imageId)),
        );

        replacementEntries.forEach((entry) => {
          formData.append("replacementImages", entry.file);
        });
      }

      const response = await requestJson<Car>(
        editingCarId ? `/api/admin/cars/${editingCarId}` : "/api/admin/cars",
        {
          method: editingCarId ? "PATCH" : "POST",
          body: formData,
        },
      );

      if (editingCarId) {
        setCars((prev) =>
          prev.map((car) => (car.id === editingCarId ? response : car)),
        );
      } else {
        setCars((prev) => [response, ...prev]);
      }

      setShowCarForm(false);
      resetCarForm();
      toast.success(
        editingCarId ? "Автомобиль обновлен" : "Автомобиль добавлен",
      );
    } catch (error) {
      toast.error(
        editingCarId
          ? "Ошибка при редактировании автомобиля"
          : "Ошибка при добавлении автомобиля",
      );
      console.error("Ошибка при сохранении автомобиля:", error);
    } finally {
      setIsSubmittingCar(false);
    }
  };

  const handleDeleteCar = (car: Car) => {
    setCarDeleteTarget({ id: car.id, name: `${car.brand} ${car.model}` });
  };

  const confirmDeleteCar = async () => {
    if (!carDeleteTarget) {
      return;
    }

    setIsDeletingCar(true);

    try {
      await requestJson(`/api/admin/cars/${carDeleteTarget.id}`, {
        method: "DELETE",
      });
      setCars((prev) => prev.filter((car) => car.id !== carDeleteTarget.id));

      if (editingCarId === carDeleteTarget.id) {
        resetCarForm();
        setShowCarForm(false);
      }

      toast.success("Автомобиль удален");
      setCarDeleteTarget(null);
    } catch (error) {
      toast.error("Ошибка при удалении автомобиля");
      console.error("Ошибка при удалении автомобиля:", error);
    } finally {
      setIsDeletingCar(false);
    }
  };

  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const stats = useMemo(() => {
    const pending = bookings.filter(
      (booking) => booking.status === "pending",
    ).length;
    const confirmed = bookings.filter(
      (booking) => booking.status === "confirmed",
    ).length;
    const cancelled = bookings.filter(
      (booking) => booking.status === "cancelled",
    ).length;

    return [
      { label: "Всего заявок", value: bookings.length, accent: "text-white" },
      { label: "Ожидают", value: pending, accent: "text-[#FFB36B]" },
      { label: "Подтверждены", value: confirmed, accent: "text-emerald-400" },
      { label: "Отменены", value: cancelled, accent: "text-rose-400" },
    ];
  }, [bookings]);

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-6 sm:p-8">
          <div className="h-3 w-24 rounded-full bg-[#2A2A2A]" />
          <div className="mt-4 h-10 w-2/3 rounded-full bg-[#2A2A2A]" />
          <div className="mt-3 h-4 w-1/2 rounded-full bg-[#2A2A2A]" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5"
            >
              <div className="h-3 w-20 rounded-full bg-[#2A2A2A]" />
              <div className="mt-4 h-8 w-12 rounded-full bg-[#2A2A2A]" />
            </div>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-5 border-b border-[#2A2A2A] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-[#FF7A00]">
            Admin panel
          </p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight text-white sm:text-5xl">
            Управление бронированиями
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#A3A3A3] sm:text-base">
            Следите за заявками, подтверждайте новые брони и быстро реагируйте
            на отмены.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] px-4 py-3 text-sm text-[#D4D4D4]">
            <span className="text-[#FF7A00]">{bookings.length}</span> активных
            заявок
          </div>

          <button
            onClick={handleLogout}
            className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
            type="button"
          >
            Выйти
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5"
          >
            <p className="text-sm text-[#A3A3A3]">{stat.label}</p>
            <p className={`mt-3 text-3xl font-semibold ${stat.accent}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Управление автомобилями
            </h2>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              Добавляйте новые автомобили и редактируйте существующие записи.
            </p>
          </div>
          {!editingCarId && (
            <button
              onClick={handleAddCarClick}
              className="flex h-11 items-center justify-center rounded-lg bg-[#FF7A00] px-4 text-sm font-semibold text-black transition hover:bg-[#ff8f26]"
              type="button"
            >
              {showCarForm ? "Скрыть форму" : "Добавить автомобиль"}
            </button>
          )}
        </div>

        {showCarForm && (
          <AdminCarForm
            carForm={carForm}
            setCarForm={setCarForm}
            editingCarId={editingCarId}
            isSubmittingCar={isSubmittingCar}
            handleSaveCar={handleSaveCar}
            handleAddSeasonalRate={handleAddSeasonalRate}
            handleSeasonalRateChange={handleSeasonalRateChange}
            handleRemoveSeasonalRate={handleRemoveSeasonalRate}
            handleAddDurationRate={handleAddDurationRate}
            handleDurationRateChange={handleDurationRateChange}
            handleRemoveDurationRate={handleRemoveDurationRate}
            handleAddonChange={handleAddonChange}
            existingImages={existingImages}
            imageReplacements={imageReplacements}
            replacementPreviewUrls={replacementPreviewUrls}
            handleReplaceExistingImage={handleReplaceExistingImage}
            handleRemoveExistingImage={handleRemoveExistingImage}
            selectedImages={selectedImages}
            setSelectedImages={setSelectedImages}
            handleCancelCarEdit={handleCancelCarEdit}
          />
        )}
      </section>

      <AdminCarsList
        cars={cars}
        handleAddCarClick={handleAddCarClick}
        handleEditCar={handleEditCar}
        handleDeleteCar={handleDeleteCar}
      />

      <AdminBookingsList
        bookings={bookings}
        handleStatusChange={handleStatusChange}
        handleDeleteBooking={handleDeleteBooking}
        formatDate={formatDate}
      />

      {deleteTarget && (
        <ConfirmDeleteDialog
          title="Удалить бронирование?"
          description={`Это действие удалит заявку для ${deleteTarget.name}.`}
          isDeleting={isDeleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDeleteBooking}
        />
      )}

      {carDeleteTarget && (
        <ConfirmDeleteDialog
          title="Удалить автомобиль?"
          description={`Это действие навсегда удалит ${carDeleteTarget.name} из базы данных.`}
          isDeleting={isDeletingCar}
          onCancel={() => setCarDeleteTarget(null)}
          onConfirm={confirmDeleteCar}
        />
      )}
    </main>
  );
}
