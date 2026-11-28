import type {
  AddonFormItem,
  CarFormState,
  DurationRateFormItem,
  SeasonalRateFormItem,
} from "@/components/admin/adminPanelTypes";
import { SeasonalRatesEditor } from "@/components/admin/SeasonalRatesEditor";

type AdminCarRateFieldsProps = {
  carForm: CarFormState;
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
};

export function AdminCarRateFields({
  carForm,
  handleAddSeasonalRate,
  handleSeasonalRateChange,
  handleRemoveSeasonalRate,
  handleAddDurationRate,
  handleDurationRateChange,
  handleRemoveDurationRate,
  handleAddonChange,
}: AdminCarRateFieldsProps) {
  return (
    <>
            <SeasonalRatesEditor
              rates={carForm.seasonalRates}
              onAdd={handleAddSeasonalRate}
              onChange={handleSeasonalRateChange}
              onRemove={handleRemoveSeasonalRate}
            />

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
    </>
  );
}
