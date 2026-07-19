-- AlterTable
ALTER TABLE `transaction_details` ADD COLUMN `quantityBooking` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `quantityDelivered` INTEGER NOT NULL DEFAULT 0;
