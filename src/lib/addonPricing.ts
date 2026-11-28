export const MAX_ADDON_BILLABLE_DAYS = 7;
export const REQUIRED_ADDON_SLUGS = ["minimal-insurance"] as const;
export const ONE_TIME_ADDON_SLUGS = ["gyumri-delivery"] as const;

export function isRequiredAddon(slug: string) {
  return REQUIRED_ADDON_SLUGS.includes(slug as (typeof REQUIRED_ADDON_SLUGS)[number]);
}

export function isOneTimeAddon(slug: string) {
  return ONE_TIME_ADDON_SLUGS.includes(slug as (typeof ONE_TIME_ADDON_SLUGS)[number]);
}

export function clampAddonBillableDays(
  requestedDays: number,
  rentalDays: number,
) {
  const maxDays = Math.max(1, Math.min(rentalDays || 1, MAX_ADDON_BILLABLE_DAYS));

  if (!Number.isFinite(requestedDays)) {
    return maxDays;
  }

  return Math.min(Math.max(1, Math.floor(requestedDays)), maxDays);
}

export function getAddonBillableDays({
  slug,
  requestedDays,
  rentalDays,
}: {
  slug: string;
  requestedDays: number;
  rentalDays: number;
}) {
  if (isOneTimeAddon(slug)) {
    return 1;
  }

  return clampAddonBillableDays(requestedDays, rentalDays);
}
