import type { Car } from "@/lib/types";
import { getLocalizedFieldValue } from "@/lib/carFields";
import { getDurationRateDiscount } from "@/components/admin/adminPanelTypes";

type AdminCarsListProps = {
  cars: Car[];
  handleAddCarClick: () => void;
  handleEditCar: (car: Car) => void;
  handleDeleteCar: (car: Car) => void;
};

export function AdminCarsList({
  cars,
  handleAddCarClick,
  handleEditCar,
  handleDeleteCar,
}: AdminCarsListProps) {
  return (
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
  );
}
