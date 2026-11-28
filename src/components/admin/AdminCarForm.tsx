"use client";

import type {
  Dispatch,
  FormEventHandler,
  SetStateAction,
} from "react";
import Image from "next/image";
import { ImageDropzone } from "@/components/admin/ImageDropzone";
import {
  BODY_OPTIONS,
  FUEL_OPTIONS,
  GEARBOX_OPTIONS,
} from "@/lib/carFields";
import type { Image as CarImage } from "@/lib/types";
import type {
  AddonFormItem,
  CarFormState,
  DurationRateFormItem,
  SeasonalRateFormItem,
} from "@/components/admin/adminPanelTypes";
import { AdminCarRateFields } from "@/components/admin/AdminCarRateFields";

type AdminCarFormProps = {
  carForm: CarFormState;
  setCarForm: Dispatch<SetStateAction<CarFormState>>;
  editingCarId: string | null;
  isSubmittingCar: boolean;
  handleSaveCar: FormEventHandler<HTMLFormElement>;
  handleAddSeasonalRate: () => void;
  handleSeasonalRateChange: (
    id: string,
    field: keyof SeasonalRateFormItem,
    value: string,
  ) => void;
  handleRemoveSeasonalRate: (id: string) => void;
  handleAddDurationRate: () => void;
  handleDurationRateChange: (
    id: string,
    field: keyof DurationRateFormItem,
    value: string,
  ) => void;
  handleRemoveDurationRate: (id: string) => void;
  handleAddonChange: (
    id: string,
    field: keyof Pick<
      AddonFormItem,
      "priceAMD" | "priceUSD" | "priceRUB" | "isAvailable"
    >,
    value: string | boolean,
  ) => void;
  existingImages: CarImage[];
  imageReplacements: Record<string, File>;
  replacementPreviewUrls: Record<string, string>;
  handleReplaceExistingImage: (
    imageId: string,
    files: FileList | null,
  ) => void;
  handleRemoveExistingImage: (imageId: string) => void;
  selectedImages: File[];
  setSelectedImages: Dispatch<SetStateAction<File[]>>;
  handleCancelCarEdit: () => void;
};

export function AdminCarForm({
  carForm,
  setCarForm,
  editingCarId,
  isSubmittingCar,
  handleSaveCar,
  handleAddSeasonalRate,
  handleSeasonalRateChange,
  handleRemoveSeasonalRate,
  handleAddDurationRate,
  handleDurationRateChange,
  handleRemoveDurationRate,
  handleAddonChange,
  existingImages,
  imageReplacements,
  replacementPreviewUrls,
  handleReplaceExistingImage,
  handleRemoveExistingImage,
  selectedImages,
  setSelectedImages,
  handleCancelCarEdit,
}: AdminCarFormProps) {
  return (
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

            <AdminCarRateFields
              carForm={carForm}
              handleAddSeasonalRate={handleAddSeasonalRate}
              handleSeasonalRateChange={handleSeasonalRateChange}
              handleRemoveSeasonalRate={handleRemoveSeasonalRate}
              handleAddDurationRate={handleAddDurationRate}
              handleDurationRateChange={handleDurationRateChange}
              handleRemoveDurationRate={handleRemoveDurationRate}
              handleAddonChange={handleAddonChange}
            />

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
  );
}
