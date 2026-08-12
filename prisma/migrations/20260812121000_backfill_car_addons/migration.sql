INSERT INTO "Addon" (
  "id",
  "carId",
  "slug",
  "labelKey",
  "descKey",
  "priceAMD",
  "priceRUB",
  "priceUSD",
  "isAvailable",
  "createdAt",
  "updatedAt"
)
SELECT
  md5(random()::text || clock_timestamp()::text || c."id" || a."id"),
  c."id",
  a."slug",
  a."labelKey",
  a."descKey",
  COALESCE(a."priceAMD", 0),
  COALESCE(a."priceRUB", 0),
  COALESCE(a."priceUSD", 0),
  a."isAvailable",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Car" c
CROSS JOIN "Addon" a
WHERE a."carId" IS NULL
ON CONFLICT ("carId", "slug") DO NOTHING;
