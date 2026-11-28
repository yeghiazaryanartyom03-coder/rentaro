ALTER TABLE "SeasonalRate"
ADD COLUMN "startMonth" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "startDay" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "endMonth" INTEGER NOT NULL DEFAULT 12,
ADD COLUMN "endDay" INTEGER NOT NULL DEFAULT 31;

UPDATE "SeasonalRate"
SET
  "startMonth" = EXTRACT(MONTH FROM "startDate")::INTEGER,
  "startDay" = EXTRACT(DAY FROM "startDate")::INTEGER,
  "endMonth" = EXTRACT(MONTH FROM "endDate")::INTEGER,
  "endDay" = EXTRACT(DAY FROM "endDate")::INTEGER;

CREATE INDEX "SeasonalRate_carId_startMonth_startDay_endMonth_endDay_idx"
ON "SeasonalRate"("carId", "startMonth", "startDay", "endMonth", "endDay");

CREATE TABLE "DurationRate" (
  "id" TEXT NOT NULL,
  "carId" TEXT NOT NULL,
  "minDays" INTEGER NOT NULL,
  "priceAMD" INTEGER NOT NULL DEFAULT 0,
  "priceUSD" INTEGER NOT NULL DEFAULT 0,
  "priceRUB" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "DurationRate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DurationRate_carId_minDays_key"
ON "DurationRate"("carId", "minDays");

CREATE INDEX "DurationRate_carId_idx"
ON "DurationRate"("carId");

ALTER TABLE "DurationRate"
ADD CONSTRAINT "DurationRate_carId_fkey"
FOREIGN KEY ("carId") REFERENCES "Car"("id") ON DELETE CASCADE ON UPDATE CASCADE;
