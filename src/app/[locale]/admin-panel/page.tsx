"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import Image from "next/image";
import {
  type Addon,
  type Booking,
  type Car,
  type Image as CarImage,
} from "@/lib/types";
import { type BookingStatus } from "@/lib/bookingService";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import { useRouter } from "@/navigation";
import {
  BODY_OPTIONS,
  FUEL_OPTIONS,
  GEARBOX_OPTIONS,
  getLocalizedFieldValue,
} from "@/lib/carFields";
import {
  CAR_ADDON_LABELS,
  CAR_ADDON_OPTIONS,
  getAddonDisplayName,
  getCanonicalCarAddonSlug,
  getCarAddonOption,
} from "@/lib/carAddons";

const statusClasses: Record<BookingStatus, string> = {
  pending: "border-[#FF7A00]/30 bg-[#FF7A00]/10 text-[#FFB36B]",
  confirmed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  cancelled: "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

const addonLabels: Record<string, string> = CAR_ADDON_LABELS;

type SeasonalRateFormItem = {
  id: string;
  name: string;
  startMonth: string;
  startDay: string;
  endMonth: string;
  endDay: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
};

type DurationRateFormItem = {
  id: string;
  minDays: string;
  discountPercent: string;
};

type AddonFormItem = {
  id: string;
  slug: string;
  label: string;
  desc: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
  isAvailable: boolean;
};

type CarFormState = {
  id: string;
  brand: string;
  model: string;
  year: string;
  priceAMD: string;
  priceUSD: string;
  priceRUB: string;
  fuel: string;
  gearbox: string;
  body: string;
  color: { ru: string; en: string };
  engine: string;
  horsePower: string;
  quantity: string;
  description: { ru: string; en: string };
  seats: string;
  seasonalRates: SeasonalRateFormItem[];
  durationRates: DurationRateFormItem[];
  addons: AddonFormItem[];
};

const emptyCarForm: CarFormState = {
  id: "",
  brand: "",
  model: "",
  year: "",
  priceAMD: "",
  priceUSD: "",
  priceRUB: "",
  fuel: "",
  gearbox: "",
  body: "",
  color: { ru: "", en: "" },
  engine: "",
  horsePower: "",
  quantity: "",
  description: { ru: "", en: "" },
  seats: "",
  seasonalRates: [],
  durationRates: [],
  addons: createDefaultAddonItems(),
};

function createDefaultAddonItems(savedAddons: Addon[] = []): AddonFormItem[] {
  const savedBySlug = new Map(
    savedAddons.map((addon) => [getCanonicalCarAddonSlug(addon.slug), addon]),
  );

  return CAR_ADDON_OPTIONS.map((option) => {
    const savedAddon = savedBySlug.get(option.slug);

    return {
      id: savedAddon?.id || `addon-${option.slug}`,
      slug: option.slug,
      label: option.adminLabel,
      desc: option.adminDesc,
      priceAMD: String(savedAddon?.priceAMD ?? ""),
      priceUSD: String(savedAddon?.priceUSD ?? ""),
      priceRUB: String(savedAddon?.priceRUB ?? ""),
      isAvailable: savedAddon?.isAvailable ?? true,
    };
  });
}

function calculateDiscountPercent(
  basePrice: number | null | undefined,
  durationPrice: number | null | undefined,
) {
  if (!basePrice || basePrice <= 0 || durationPrice == null) {
    return "";
  }

  const discount = Math.round((1 - durationPrice / basePrice) * 100);
  return String(Math.min(99, Math.max(0, discount)));
}

function getDurationRateDiscount(
  car: Car,
  rate: NonNullable<Car["durationRates"]>[number],
) {
  if (car.priceUSD > 0) {
    return calculateDiscountPercent(car.priceUSD, rate.priceUSD);
  }

  if (car.priceAMD > 0) {
    return calculateDiscountPercent(car.priceAMD, rate.priceAMD);
  }

  return calculateDiscountPercent(car.priceRUB, rate.priceRUB);
}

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
  const [carForm, setCarForm] = useState<CarFormState>(emptyCarForm);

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
          axios.get("/api/admin/bookings"),
          axios.get("/api/car"),
        ]);

        if (isMounted) {
          setBookings(bookingsResponse.data);
          setCars(carsResponse.data);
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
      await axios.post("/api/admin/logout");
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
      await axios.patch(`/api/admin/bookings/${id}`, { status: newStatus });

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
      await axios.delete(`/api/admin/bookings/${deleteTarget.id}`);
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
    setCarForm(emptyCarForm);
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

      const response = editingCarId
        ? await axios.patch(`/api/admin/cars/${editingCarId}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          })
        : await axios.post("/api/admin/cars", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });

      if (editingCarId) {
        setCars((prev) =>
          prev.map((car) => (car.id === editingCarId ? response.data : car)),
        );
      } else {
        setCars((prev) => [response.data, ...prev]);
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
      await axios.delete(`/api/admin/cars/${carDeleteTarget.id}`);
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
          <form
            onSubmit={handleSaveCar}
            className="mt-6 grid gap-4 md:grid-cols-2"
          >
            <div className="md:col-span-2">
              <p className="text-sm font-semibold text-white">
                {editingCarId
                  ? "Редактирование автомобиля"
                  : "Новый автомобиль"}
              </p>
              {editingCarId && (
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  Управляйте уже загруженными фото или добавляйте новые ниже.
                </p>
              )}
            </div>
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Марка"
              value={carForm.brand}
              onChange={(event) =>
                setCarForm((prev) => ({ ...prev, brand: event.target.value }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Модель"
              value={carForm.model}
              onChange={(event) =>
                setCarForm((prev) => ({ ...prev, model: event.target.value }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Год"
              type="number"
              value={carForm.year}
              onChange={(event) =>
                setCarForm((prev) => ({ ...prev, year: event.target.value }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Цена (AMD)"
              type="number"
              value={carForm.priceAMD}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  priceAMD: event.target.value,
                }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Цена (USD)"
              type="number"
              value={carForm.priceUSD}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  priceUSD: event.target.value,
                }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Цена (RUB)"
              type="number"
              value={carForm.priceRUB}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  priceRUB: event.target.value,
                }))
              }
              required
            />
            {/* ТОПЛИВО */}
            <select
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-[#A3A3A3] outline-none focus:border-[#FF7A00] focus:text-white"
              value={carForm.fuel}
              onChange={(e) =>
                setCarForm((prev) => ({ ...prev, fuel: e.target.value }))
              }
              required
            >
              <option value="" disabled hidden>
                Тип топлива
              </option>
              {FUEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* КОРОБКА ПЕРЕДАЧ */}
            <select
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-[#A3A3A3] outline-none focus:border-[#FF7A00] focus:text-white"
              value={carForm.gearbox}
              onChange={(e) =>
                setCarForm((prev) => ({ ...prev, gearbox: e.target.value }))
              }
              required
            >
              <option value="" disabled hidden>
                Коробка передач
              </option>
              {GEARBOX_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* ТИП КУЗОВА */}
            <select
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-[#A3A3A3] outline-none focus:border-[#FF7A00] focus:text-white"
              value={carForm.body}
              onChange={(e) =>
                setCarForm((prev) => ({ ...prev, body: e.target.value }))
              }
              required
            >
              <option value="" disabled hidden>
                Тип кузова
              </option>
              {BODY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Двигатель (напр. 3.0L)"
              value={carForm.engine}
              onChange={(event) =>
                setCarForm((prev) => ({ ...prev, engine: event.target.value }))
              }
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Лошадиные силы"
              type="number"
              value={carForm.horsePower}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  horsePower: event.target.value,
                }))
              }
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Количество"
              type="number"
              value={carForm.quantity}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  quantity: event.target.value,
                }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Сидений"
              type="number"
              value={carForm.seats}
              onChange={(event) =>
                setCarForm((prev) => ({ ...prev, seats: event.target.value }))
              }
            />

            {/* ДВА ПОЛЯ ДЛЯ ЦВЕТА (RU / EN) */}
            <input
              className="h-11 rounded-lg border border-[#FF7A00]/40 bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Цвет на русском (напр. Черный)"
              value={carForm.color.ru}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  color: { ...prev.color, ru: event.target.value },
                }))
              }
              required
            />
            <input
              className="h-11 rounded-lg border border-[#FF7A00]/40 bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
              placeholder="Color in English (e.g. Black)"
              value={carForm.color.en}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  color: { ...prev.color, en: event.target.value },
                }))
              }
              required
            />

            {/* ДВА ПОЛЯ ДЛЯ ОПИСАНИЯ (RU / EN) */}
            <textarea
              className="min-h-28 rounded-lg border border-[#FF7A00]/40 bg-[#0B0B0B] px-3 py-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00] md:col-span-2"
              placeholder="Описание автомобиля на русском языке"
              value={carForm.description.ru}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  description: { ...prev.description, ru: event.target.value },
                }))
              }
              required
            />
            <textarea
              className="min-h-28 rounded-lg border border-[#FF7A00]/40 bg-[#0B0B0B] px-3 py-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00] md:col-span-2"
              placeholder="Car Description in English"
              value={carForm.description.en}
              onChange={(event) =>
                setCarForm((prev) => ({
                  ...prev,
                  description: { ...prev.description, en: event.target.value },
                }))
              }
              required
            />

            <div className="md:col-span-2 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Сезонные тарифы
                  </p>
                  <p className="mt-1 text-sm text-[#A3A3A3]">
                    Добавляйте повторяемые периоды без привязки к году.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddSeasonalRate}
                  className="flex h-10 items-center justify-center rounded-lg border border-[#FF7A00]/40 bg-[#FF7A00]/10 px-3 text-sm font-semibold text-[#FFB36B] transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/20"
                >
                  + Добавить сезон
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {carForm.seasonalRates.map((rate) => (
                  <div
                    key={rate.id}
                    className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-3"
                  >
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,7rem))_repeat(3,minmax(0,6rem))_auto] xl:items-end">
                      <div className="flex-1">
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          Название сезона
                        </label>
                        <input
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.name}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "name",
                              event.target.value,
                            )
                          }
                          placeholder="Например: Летний пик"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          Месяц начала
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="12"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                          value={rate.startMonth}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "startMonth",
                              event.target.value,
                            )
                          }
                          placeholder="5"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          День начала
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                          value={rate.startDay}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "startDay",
                              event.target.value,
                            )
                          }
                          placeholder="15"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          Месяц окончания
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="12"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                          value={rate.endMonth}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "endMonth",
                              event.target.value,
                            )
                          }
                          placeholder="9"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          День окончания
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none focus:border-[#FF7A00]"
                          value={rate.endDay}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "endDay",
                              event.target.value,
                            )
                          }
                          placeholder="30"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          AMD
                        </label>
                        <input
                          type="number"
                          min="1"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.priceAMD}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "priceAMD",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="w-full lg:max-w-24">
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          USD
                        </label>
                        <input
                          type="number"
                          min="1"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.priceUSD}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "priceUSD",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <div className="w-full lg:max-w-24">
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          RUB
                        </label>
                        <input
                          type="number"
                          min="1"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.priceRUB}
                          onChange={(event) =>
                            handleSeasonalRateChange(
                              rate.id,
                              "priceRUB",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSeasonalRate(rate.id)}
                        className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Тарифы по длительности
                  </p>
                  <p className="mt-1 text-sm text-[#A3A3A3]">
                    Скидка от дневной цены для аренды от указанного количества дней.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddDurationRate}
                  className="flex h-10 items-center justify-center rounded-lg border border-[#FF7A00]/40 bg-[#FF7A00]/10 px-3 text-sm font-semibold text-[#FFB36B] transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/20"
                >
                  + Добавить тариф
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {carForm.durationRates.map((rate) => (
                  <div
                    key={rate.id}
                    className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-3"
                  >
                    <div className="grid gap-3 lg:grid-cols-[minmax(0,8rem)_minmax(0,10rem)_auto] lg:items-end">
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          От дней
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="31"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.minDays}
                          onChange={(event) =>
                            handleDurationRateChange(
                              rate.id,
                              "minDays",
                              event.target.value,
                            )
                          }
                          placeholder="3"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          Скидка, %
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="99"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={rate.discountPercent}
                          onChange={(event) =>
                            handleDurationRateChange(
                              rate.id,
                              "discountPercent",
                              event.target.value,
                            )
                          }
                          placeholder="15"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDurationRate(rate.id)}
                        className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Дополнительные услуги
                  </p>
                  <p className="mt-1 text-sm text-[#A3A3A3]">
                    Стандартные услуги добавляются к машине автоматически.
                    Укажите цены и выключите ненужные.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {carForm.addons.map((addon) => (
                  <div
                    key={addon.id}
                    className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-3"
                  >
                    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.8fr)_repeat(3,minmax(0,7rem))_auto] lg:items-end">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {addon.label}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#A3A3A3]">
                          {addon.desc}
                        </p>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          AMD
                        </label>
                        <input
                          type="number"
                          min="0"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={addon.priceAMD}
                          onChange={(event) =>
                            handleAddonChange(
                              addon.id,
                              "priceAMD",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          USD
                        </label>
                        <input
                          type="number"
                          min="0"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={addon.priceUSD}
                          onChange={(event) =>
                            handleAddonChange(
                              addon.id,
                              "priceUSD",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium uppercase tracking-[0.2em] text-[#A3A3A3]">
                          RUB
                        </label>
                        <input
                          type="number"
                          min="0"
                          className="h-11 w-full rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-white outline-none placeholder:text-[#A3A3A3] focus:border-[#FF7A00]"
                          value={addon.priceRUB}
                          onChange={(event) =>
                            handleAddonChange(
                              addon.id,
                              "priceRUB",
                              event.target.value,
                            )
                          }
                          placeholder="0"
                        />
                      </div>
                      <label className="flex h-11 items-center gap-2 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-3 text-sm text-[#D4D4D4]">
                        <input
                          type="checkbox"
                          checked={addon.isAvailable}
                          onChange={(event) =>
                            handleAddonChange(
                              addon.id,
                              "isAvailable",
                              event.target.checked,
                            )
                          }
                          className="h-4 w-4 accent-[#FF7A00]"
                        />
                        Активна
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {editingCarId && (
              <div className="md:col-span-2 rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] p-4">
                <p className="text-sm font-semibold text-white">
                  Загруженные фотографии
                </p>

                {existingImages.length > 0 ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {existingImages.map((image) => {
                      const replacementFile = imageReplacements[image.id];

                      return (
                        <div
                          key={image.id}
                          className="overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#171717]"
                        >
                          <div className="relative h-36 w-full">
                            <Image
                              src={replacementPreviewUrls[image.id] ?? image.url}
                              alt="Фото автомобиля"
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                              className="object-cover"
                              unoptimized={!!replacementPreviewUrls[image.id]}
                            />
                          </div>
                          <div className="flex flex-col gap-2 border-t border-[#2A2A2A] p-3">
                            <p className="truncate text-xs text-[#A3A3A3]">
                              {replacementFile
                                ? replacementFile.name
                                : image.url.split("/").pop()}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              <label className="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#FF7A00]/40 bg-[#FF7A00]/10 px-3 text-sm font-semibold text-[#FFB36B] transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/20">
                                Заменить
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="hidden"
                                  onChange={(event) =>
                                    handleReplaceExistingImage(
                                      image.id,
                                      event.target.files,
                                    )
                                  }
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveExistingImage(image.id)
                                }
                                className="flex h-10 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
                              >
                                Удалить
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg border border-dashed border-[#2A2A2A] px-4 py-5 text-sm text-[#A3A3A3]">
                    У этого автомобиля пока нет сохраненных фотографий.
                  </p>
                )}
              </div>
            )}

            <ImageDropzone
              files={selectedImages}
              onFilesChange={setSelectedImages}
            />
            <div className="flex flex-col-reverse gap-3 md:col-span-2 sm:flex-row sm:justify-end">
              {editingCarId && (
                <button
                  type="button"
                  onClick={handleCancelCarEdit}
                  disabled={isSubmittingCar}
                  className="flex h-11 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-4 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Отмена
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmittingCar}
                className="flex h-11 items-center justify-center rounded-lg bg-[#FF7A00] px-4 text-sm font-semibold text-black transition hover:bg-[#ff8f26] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmittingCar
                  ? "Сохраняем..."
                  : editingCarId
                    ? "Обновить автомобиль"
                    : "Сохранить автомобиль"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">
              Список автомобилей
            </h2>
            <p className="mt-1 text-sm text-[#A3A3A3]">
              Всего автомобилей: {cars.length}
            </p>
          </div>
        </div>

        {cars.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#2A2A2A] bg-[#0B0B0B] px-6 py-10 text-center">
            <p className="text-lg font-semibold text-white">
              Автомобили пока не добавлены
            </p>
            <p className="mt-2 text-sm text-[#A3A3A3]">
              Добавьте первый автомобиль, чтобы он появился в каталоге и стал
              доступен для бронирования.
            </p>
            <button
              onClick={handleAddCarClick}
              className="mt-5 flex h-11 items-center justify-center rounded-lg bg-[#FF7A00] px-4 text-sm font-semibold text-black transition hover:bg-[#ff8f26]"
              type="button"
            >
              Добавить автомобиль
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
  {cars.map((car) => (
    <div
      key={car.id}
      className="rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-white">
            {car.brand} {car.model}
          </p>

          <p className="mt-1 text-sm text-[#A3A3A3]">
            {car.year} • {getLocalizedFieldValue(car.color, "ru")}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={() => handleEditCar(car)}
            className="flex h-10 items-center justify-center rounded-lg border border-[#FF7A00]/40 bg-[#FF7A00]/10 px-3 text-sm font-semibold text-[#FFB36B] transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/20"
            type="button"
          >
            Редактировать
          </button>

          <button
            onClick={() => handleDeleteCar(car)}
            className="flex h-10 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
            type="button"
          >
            Удалить
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-[#737373]">Тип кузова</p>
          <p className="mt-1 text-sm text-[#D4D4D4]">{car.body}</p>
        </div>

        <div>
          <p className="text-xs text-[#737373]">Мощность</p>
          <p className="mt-1 text-sm text-[#D4D4D4]">
            {car.horsePower ?? "—"} л.с.
          </p>
        </div>

        <div>
          <p className="text-xs text-[#737373]">Количество мест</p>
          <p className="mt-1 text-sm text-[#D4D4D4]">{car.seats}</p>
        </div>

        <div>
          <p className="text-xs text-[#737373]">В наличии</p>
          <p className="mt-1 text-sm text-[#D4D4D4]">{car.quantity}</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-white">Цены</p>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <div className="rounded-md bg-[#151515] p-2">
            <p className="text-xs text-[#737373]">AMD</p>
            <p className="mt-1 text-sm text-[#D4D4D4]">{car.priceAMD}</p>
          </div>

          <div className="rounded-md bg-[#151515] p-2">
            <p className="text-xs text-[#737373]">USD</p>
            <p className="mt-1 text-sm text-[#D4D4D4]">{car.priceUSD}</p>
          </div>

          <div className="rounded-md bg-[#151515] p-2">
            <p className="text-xs text-[#737373]">RUB</p>
            <p className="mt-1 text-sm text-[#D4D4D4]">{car.priceRUB}</p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-white">Сезонные цены</p>

        {car.seasonalRates?.length ? (
          <div className="mt-2 space-y-2">
            {car.seasonalRates.map((season) => (
              <div
                key={season.id}
                className="rounded-md border border-[#222222] bg-[#111111] p-3"
              >
                <p className="text-sm font-semibold text-[#D4D4D4]">
                  {season.name}
                </p>
                <p className="mt-1 text-xs text-[#A3A3A3]">
                  {String(season.startDay ?? "").padStart(2, "0")}.
                  {String(season.startMonth ?? "").padStart(2, "0")} -{" "}
                  {String(season.endDay ?? "").padStart(2, "0")}.
                  {String(season.endMonth ?? "").padStart(2, "0")}
                </p>

                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <p className="text-xs text-[#737373]">AMD</p>
                    <p className="mt-1 text-sm text-[#D4D4D4]">
                      {season.priceAMD}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#737373]">USD</p>
                    <p className="mt-1 text-sm text-[#D4D4D4]">
                      {season.priceUSD}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#737373]">RUB</p>
                    <p className="mt-1 text-sm text-[#D4D4D4]">
                      {season.priceRUB}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-[#737373]">
            Сезонные цены не указаны
          </p>
        )}
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-white">
          Тарифы по длительности
        </p>

        {car.durationRates?.length ? (
          <div className="mt-2 space-y-2">
            {car.durationRates
              .slice()
              .sort((a, b) => a.minDays - b.minDays)
              .map((rate) => (
                <div
                  key={rate.id}
                  className="rounded-md border border-[#222222] bg-[#111111] p-3"
                >
                  <p className="text-sm font-semibold text-[#D4D4D4]">
                    От {rate.minDays} дн.
                  </p>
                  <p className="mt-1 text-sm text-[#A3A3A3]">
                    Скидка {getDurationRateDiscount(car, rate) || 0}%
                  </p>
                </div>
              ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-[#737373]">
            Тарифы по длительности не указаны
          </p>
        )}
      </div>
    </div>
  ))}
</div>
        )}
      </section>

      {bookings.length === 0 ? (
        <div className="rounded-lg border border-[#2A2A2A] bg-[#171717] px-6 py-16 text-center">
          <p className="text-lg text-white">Новых заявок пока нет</p>
          <p className="mt-2 text-sm text-[#A3A3A3]">
            Когда появятся новые бронирования, они будут отображены здесь.
          </p>
        </div>
      ) : (
        <section className="grid gap-4 xl:grid-cols-2">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="rounded-lg border border-[#2A2A2A] bg-[#171717] p-5"
            >
              <div className="flex flex-col gap-4 border-b border-[#2A2A2A] pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-[#A3A3A3]">Клиент</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">
                    {booking.firstName} {booking.lastName}
                  </h2>
                  <div className="mt-2 space-y-1 text-sm text-[#D4D4D4]">
                    <p>{booking.phone}</p>
                    <p>{booking.email}</p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${statusClasses[booking.status as BookingStatus] ?? statusClasses.pending}`}
                >
                  {booking.status === "confirmed" && "Подтверждено"}
                  {booking.status === "cancelled" && "Отменено"}
                  {booking.status === "pending" && "Ожидает"}
                </span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-[#A3A3A3]">Автомобиль</p>
                  <p className="mt-1 font-semibold text-white">
                    {booking.car?.brand} {booking.car?.model || ""}
                  </p>
                  <p className="mt-1 text-sm text-[#A3A3A3]">
                    ID: {booking.car?.id}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-[#A3A3A3]">Период</p>
                  <p className="mt-1 text-sm text-white">
                    {formatDate(booking.startDate)}
                  </p>
                  <p className="mt-1 text-sm text-white">
                    {formatDate(booking.endDate)}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 text-sm text-[#D4D4D4] sm:grid-cols-2">
                <div className="rounded-md border border-[#2A2A2A] bg-[#0B0B0B] p-3">
                  <p className="text-[#A3A3A3]">Получение</p>
                  <p className="mt-1 font-medium uppercase text-white">
                    {booking.pickupLocation}
                  </p>
                </div>
                <div className="rounded-md border border-[#2A2A2A] bg-[#0B0B0B] p-3">
                  <p className="text-[#A3A3A3]">Возврат</p>
                  <p className="mt-1 font-medium uppercase text-white">
                    {booking.returnLocation}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 text-sm text-[#D4D4D4] sm:grid-cols-2">
                <div className="rounded-md border border-[#2A2A2A] bg-[#0B0B0B] p-3">
                  <p className="text-[#A3A3A3]">Доп. услуги</p>
                  {booking.addonSelections &&
                  booking.addonSelections.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {booking.addonSelections.map(({ addon, days }) => (
                        <span
                          key={addon.id}
                          className="rounded-full border border-[#FF7A00]/30 bg-[#FF7A00]/10 px-2.5 py-1 text-xs font-medium text-[#FFB36B]"
                        >
                          {addonLabels[addon.labelKey] ??
                            getAddonDisplayName(addon)}{" "}
                          · {days} дн.
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-white">Не выбраны</p>
                  )}
                </div>
                <div className="rounded-md border border-[#2A2A2A] bg-[#0B0B0B] p-3">
                  <p className="text-[#A3A3A3]">Итоговая сумма</p>
                  <p className="mt-1 font-semibold text-white">
                    {typeof booking.totalPrice === "number" &&
                    booking.totalPrice > 0
                      ? `${booking.totalPrice.toLocaleString()} AMD`
                      : "Не рассчитана"}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-wrap gap-3">
                  {booking.status === "pending" ? (
                    <>
                      <button
                        onClick={() =>
                          handleStatusChange(booking.id, "confirmed")
                        }
                        className="flex h-11 items-center justify-center rounded-lg bg-[#FF7A00] px-4 text-sm font-semibold text-black transition hover:bg-[#ff8f26]"
                        type="button"
                      >
                        Подтвердить
                      </button>
                      <button
                        onClick={() =>
                          handleStatusChange(booking.id, "cancelled")
                        }
                        className="flex h-11 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-4 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00]"
                        type="button"
                      >
                        Отклонить
                      </button>
                    </>
                  ) : (
                    <p className="text-sm text-[#A3A3A3]">
                      Обработка завершена
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleDeleteBooking(booking)}
                  className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
                  type="button"
                >
                  Удалить
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6">
          <div className="w-full max-w-md rounded-2xl border border-[#2A2A2A] bg-[#171717] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-xl text-rose-400">
                !
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Удалить бронирование?
                </h2>
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  Это действие удалит заявку для {deleteTarget.name}.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex h-11 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-4 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00]"
                type="button"
                disabled={isDeleting}
              >
                Отмена
              </button>
              <button
                onClick={confirmDeleteBooking}
                className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
                type="button"
                disabled={isDeleting}
              >
                {isDeleting ? "Удаляем..." : "Удалить"}
              </button>
            </div>
          </div>
        </div>
      )}

      {carDeleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6">
          <div className="w-full max-w-md rounded-2xl border border-[#2A2A2A] bg-[#171717] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/10 text-xl text-rose-400">
                !
              </div>
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Удалить автомобиль?
                </h2>
                <p className="mt-1 text-sm text-[#A3A3A3]">
                  Это действие навсегда удалит {carDeleteTarget.name} из базы
                  данных.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setCarDeleteTarget(null)}
                className="flex h-11 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#0B0B0B] px-4 text-sm font-semibold text-white transition hover:border-[#FF7A00] hover:text-[#FF7A00]"
                type="button"
                disabled={isDeletingCar}
              >
                Отмена
              </button>
              <button
                onClick={confirmDeleteCar}
                className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-70"
                type="button"
                disabled={isDeletingCar}
              >
                {isDeletingCar ? "Удаляем..." : "Удалить"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
