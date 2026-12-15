-- AlterTable
ALTER TABLE "Customer" ADD COLUMN "phoneNumber" TEXT;

-- AlterTable
ALTER TABLE "CustomerLog" ADD COLUMN "newPhone" TEXT;
ALTER TABLE "CustomerLog" ADD COLUMN "oldPhone" TEXT;

-- AlterTable
ALTER TABLE "Shipment" ADD COLUMN "phoneSnapshot" TEXT;
