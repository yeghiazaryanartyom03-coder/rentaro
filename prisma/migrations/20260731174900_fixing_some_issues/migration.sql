/*
  Warnings:

  - You are about to drop the column `pricePerDay` on the `SeasonalRate` table. All the data in the column will be lost.
  - Added the required column `priceAMD` to the `SeasonalRate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `priceRUB` to the `SeasonalRate` table without a default value. This is not possible if the table is not empty.
  - Added the required column `priceUSD` to the `SeasonalRate` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "SeasonalRate" DROP COLUMN "pricePerDay",
ADD COLUMN     "priceAMD" INTEGER NOT NULL,
ADD COLUMN     "priceRUB" INTEGER NOT NULL,
ADD COLUMN     "priceUSD" INTEGER NOT NULL;
