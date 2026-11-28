import type { Booking } from "@/lib/types";
import type { BookingStatus } from "@/lib/bookingService";
import {
  CAR_ADDON_LABELS,
  getAddonDisplayName,
} from "@/lib/carAddons";

const statusClasses: Record<BookingStatus, string> = {
  pending: "border-[#FF7A00]/30 bg-[#FF7A00]/10 text-[#FFB36B]",
  confirmed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  cancelled: "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

type AdminBookingsListProps = {
  bookings: Booking[];
  handleStatusChange: (id: string, status: BookingStatus) => void;
  handleDeleteBooking: (booking: Booking) => void;
  formatDate: (date: string | Date) => string;
};

export function AdminBookingsList({
  bookings,
  handleStatusChange,
  handleDeleteBooking,
  formatDate,
}: AdminBookingsListProps) {
  const addonLabels: Record<string, string> = CAR_ADDON_LABELS;

  return bookings.length === 0 ? (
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
      );
}
