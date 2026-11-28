export type LocalizedField = {
  ru: string;
  en: string;
};

export type FuelType = "PETROL" | "DIESEL" | "ELECTRIC" | "HYBRID";
export type BodyType = "SEDAN" | "SUV" | "HATCHBACK" | "COUPE" | "MINIVAN";
export type GearboxType = "AUTOMATIC" | "MANUAL";

export interface SeasonalRate {
  id: string;
  carId: string;
  name: string;
  startDate: Date | string;
  endDate: Date | string;
  startMonth?: number;
  startDay?: number;
  endMonth?: number;
  endDay?: number;
  pricePerDay?: number;
  priceAMD?: number;
  priceUSD?: number;
  priceRUB?: number;
  priority?: number;
}

export type SeasonalRateInput = Omit<SeasonalRate, "id" | "carId"> & {
  id?: string;
  carId?: string;
};

export interface DurationRate {
  id: string;
  carId: string;
  minDays: number;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export type DurationRateInput = Omit<DurationRate, "id" | "carId"> & {
  id?: string;
  carId?: string;
};

export type CarAddonInput = {
  id?: string;
  slug: string;
  labelKey: string;
  descKey?: string | null;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
  isAvailable: boolean;
};

export type Currency = "AMD" | "USD" | "RUB";

import { Prisma } from "@prisma/client";

export interface Car {
  id: string;
  brand: string;
  model: string;
  year: number;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
  quantity: number;
  seats: number;
  engine?: string | null;
  horsePower?: number | null;
  createdAt?: Date | string;

  // Связи
  seasonalRates?: SeasonalRate[];
  durationRates?: DurationRate[];
  bookings?: Array<{ startDate: string | Date; endDate: string | Date }>;
  images?: Image[];
  addons?: Addon[];

  // Enums и JSON
  fuel?: string | null;
  body: string;
  gearbox: string;

  //  Используем Prisma.JsonValue вместо any
  color: Record<string, string> | Prisma.JsonValue;
  description?: Record<string, string> | Prisma.JsonValue;
}

export type CarWithImages = Car & {
  images: Image[];
};

export interface Image {
  id: string;
  url: string;
  storageKey?: string | null;
  carId: string;
}

export interface Booking {
  id: string;
  carId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  startDate: Date;
  endDate: Date;
  status: string; 
  createdAt: Date;
  pickupLocation: string;
  returnLocation: string;
  totalPrice?: number;
  car?: Car;
  addons?: Addon[];
  addonSelections?: BookingAddon[];
}

export interface Addon {
  id: string;
  carId?: string | null;
  slug: string;
  labelKey: string;
  descKey?: string | null;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
  pricePerDay?: number;
  isAvailable: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface BookingAddon {
  id: string;
  bookingId: string;
  addonId: string;
  days: number;
  addon: Addon;
}

export interface SelectedAddonRequest {
  id: string;
  days: number;
}

export interface CreateBookingRequestBody {
  carId: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  returnLocation: string;
  selectedAddons?: Array<string | SelectedAddonRequest>;
}

export interface PriceBreakdownItem {
  name: string;
  daysCount: number;
  pricePerDay: number;
  subtotal: number;
  isSeasonal: boolean;
}

export interface BookingPriceResult {
  totalPrice: number;
  averagePricePerDay: number;
  totalDays: number;
  breakdown: PriceBreakdownItem[];
  hasSeasonalRateApplied: boolean;
  durationRateApplied?: DurationRate;
}

export interface CalculateBookingPriceParams {
  basePricePerDay: number;
  startDate: Date;
  endDate: Date;
  seasonalRates: SeasonalRate[];
  durationRates?: DurationRate[];
  currency?: Currency;
}

export interface PriceBreakdownProps {
  calculation: BookingPriceResult;
  currencySymbol?: string;
}
