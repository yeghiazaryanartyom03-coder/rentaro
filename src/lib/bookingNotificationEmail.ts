type BookingNotificationCar = {
  brand: string;
  model: string;
  year: number;
};

type BookingNotificationData = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  startDate: Date;
  endDate: Date;
  pickupLocation: string;
  returnLocation: string;
  totalPrice?: number | null;
  car: BookingNotificationCar;
  addonSelections?: Array<{
    days: number;
    addon: {
      labelKey: string;
      priceAMD?: number | null;
      priceUSD?: number | null;
      priceRUB?: number | null;
      pricePerDay?: number | null;
    };
  }>;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ru-RU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatBookingText(booking: BookingNotificationData) {
  const carName = `${booking.car.brand} ${booking.car.model} ${booking.car.year}`;
  const addons = formatAddons(booking.addonSelections);

  return [
    "New booking request",
    "",
    `Car: ${carName}`,
    `Dates: ${formatDate(booking.startDate)} - ${formatDate(booking.endDate)}`,
    `Client: ${booking.firstName} ${booking.lastName}`,
    `Phone: ${booking.phone}`,
    `Email: ${booking.email}`,
    `Pickup location: ${booking.pickupLocation || "-"}`,
    `Return location: ${booking.returnLocation || "-"}`,
    `Add-ons: ${addons}`,
    `Total price: ${formatPrice(booking.totalPrice)}`,
    `Booking ID: ${booking.id}`,
  ].join("\n");
}

function formatBookingHtml(booking: BookingNotificationData) {
  const rows = [
    ["Car", `${booking.car.brand} ${booking.car.model} ${booking.car.year}`],
    ["Dates", `${formatDate(booking.startDate)} - ${formatDate(booking.endDate)}`],
    ["Client", `${booking.firstName} ${booking.lastName}`],
    ["Phone", booking.phone],
    ["Email", booking.email],
    ["Pickup location", booking.pickupLocation || "-"],
    ["Return location", booking.returnLocation || "-"],
    ["Add-ons", formatAddons(booking.addonSelections)],
    ["Total price", formatPrice(booking.totalPrice)],
    ["Booking ID", booking.id],
  ];

  const tableRows = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;color:#666;border-bottom:1px solid #eee;">${escapeHtml(label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;"><strong>${escapeHtml(value)}</strong></td>
        </tr>`,
    )
    .join("");

  return `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111;">
      <h2 style="margin:0 0 16px;">New booking request</h2>
      <table style="border-collapse:collapse;width:100%;max-width:640px;">${tableRows}</table>
    </div>`;
}

function formatAddons(addonSelections: BookingNotificationData["addonSelections"]) {
  if (!addonSelections || addonSelections.length === 0) {
    return "-";
  }

  return addonSelections
    .map(
      ({ addon, days }) => {
        const addonPrice = addon.priceAMD ?? addon.pricePerDay ?? 0;
        return `${addon.labelKey.replace("addons.", "")}: ${days} day(s) (+${formatPrice(addonPrice)}/day)`;
      },
    )
    .join(", ");
}

function formatPrice(price: number | null | undefined) {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return "-";
  }

  return `${price.toLocaleString("ru-RU")} AMD`;
}

export async function sendBookingNotificationEmail(booking: BookingNotificationData) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_NOTIFICATION_FROM;
  const to = process.env.BOOKING_NOTIFICATION_TO;

  if (!apiKey || !from || !to) {
    console.warn(
      "Booking notification email skipped: RESEND_API_KEY, BOOKING_NOTIFICATION_FROM or BOOKING_NOTIFICATION_TO is not configured.",
    );
    return;
  }

  const carName = `${booking.car.brand} ${booking.car.model}`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: booking.email,
        subject: `New booking: ${carName}`,
        text: formatBookingText(booking),
        html: formatBookingHtml(booking),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error(
        `Failed to send booking notification email: Resend returned ${response.status}`,
      );
    }
  } catch (error) {
    console.error("Failed to send booking notification email:", error);
  }
}
