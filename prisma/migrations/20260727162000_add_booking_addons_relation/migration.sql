-- AlterTable
ALTER TABLE "Booking" ADD COLUMN "totalPrice" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "_BookingAddons" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_BookingAddons_AB_unique" ON "_BookingAddons"("A", "B");

-- CreateIndex
CREATE INDEX "_BookingAddons_B_index" ON "_BookingAddons"("B");

-- AddForeignKey
ALTER TABLE "_BookingAddons" ADD CONSTRAINT "_BookingAddons_A_fkey" FOREIGN KEY ("A") REFERENCES "Addon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BookingAddons" ADD CONSTRAINT "_BookingAddons_B_fkey" FOREIGN KEY ("B") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
