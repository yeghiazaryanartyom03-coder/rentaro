import type { SeasonalRateFormItem } from "@/components/admin/adminPanelTypes";

type SeasonalRatesEditorProps = {
  rates: SeasonalRateFormItem[];
  onAdd: () => void;
  onChange: (
    id: string,
    field: keyof SeasonalRateFormItem,
    value: string,
  ) => void;
  onRemove: (id: string) => void;
};

export function SeasonalRatesEditor({
  rates,
  onAdd,
  onChange,
  onRemove,
}: SeasonalRatesEditorProps) {
  return (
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
                  onClick={onAdd}
                  className="flex h-10 items-center justify-center rounded-lg border border-[#FF7A00]/40 bg-[#FF7A00]/10 px-3 text-sm font-semibold text-[#FFB36B] transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/20"
                >
                  + Добавить сезон
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {rates.map((rate) => (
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                            onChange(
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
                        onClick={() => onRemove(rate.id)}
                        className="flex h-11 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 text-sm font-semibold text-rose-400 transition hover:border-rose-400 hover:bg-rose-500/20"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
  );
}
