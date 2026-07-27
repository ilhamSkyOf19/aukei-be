/*
  Warnings:

  - You are about to drop the column `quantityBooking` on the `transaction_details` table. All the data in the column will be lost.
  - You are about to drop the column `quantityDelivered` on the `transaction_details` table. All the data in the column will be lost.
  - You are about to drop the column `tanggalBooking` on the `transactions` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `transaction_details` DROP COLUMN `quantityBooking`,
    DROP COLUMN `quantityDelivered`;

-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `tanggalBooking`;
