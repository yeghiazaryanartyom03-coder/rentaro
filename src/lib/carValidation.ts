export function hasInvalidCarNumbers(values: {
  year: number;
  priceAMD: number;
  priceUSD: number;
  priceRUB: number;
  quantity: number;
  seats: number;
  horsePower: number | null;
}) {
  const currentYear = new Date().getFullYear();

  return (
    !Number.isInteger(values.year) ||
    values.year < 1950 ||
    values.year > currentYear + 1 ||
    !Number.isFinite(values.priceAMD) ||
    values.priceAMD <= 0 ||
    !Number.isFinite(values.priceUSD) ||
    values.priceUSD <= 0 ||
    !Number.isFinite(values.priceRUB) ||
    values.priceRUB <= 0 ||
    !Number.isInteger(values.quantity) ||
    values.quantity < 0 ||
    !Number.isInteger(values.seats) ||
    values.seats <= 0 ||
    (values.horsePower !== null &&
      (!Number.isInteger(values.horsePower) || values.horsePower <= 0))
  );
}
