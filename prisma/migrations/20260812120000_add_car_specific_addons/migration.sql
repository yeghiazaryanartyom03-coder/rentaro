ALTER TABLE "Addon" ADD COLUMN "carId" TEXT;

DROP INDEX IF EXISTS "Addon_slug_key";

CREATE INDEX "Addon_carId_idx" ON "Addon"("carId");
CREATE UNIQUE INDEX "Addon_carId_slug_key" ON "Addon"("carId", "slug");

ALTER TABLE "Addon"
ADD CONSTRAINT "Addon_carId_fkey"
FOREIGN KEY ("carId") REFERENCES "Car"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
