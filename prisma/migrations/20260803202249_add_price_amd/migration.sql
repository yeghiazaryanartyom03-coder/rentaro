/*
  Warnings:

  - You are about to drop the column `pricePerDay` on the `Addon` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Addon" DROP COLUMN "pricePerDay",
ADD COLUMN     "priceAMD" DOUBLE PRECISION,
ADD COLUMN     "priceRUB" DOUBLE PRECISION,
ADD COLUMN     "priceUSD" DOUBLE PRECISION;
