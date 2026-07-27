/*
  Warnings:

  - You are about to drop the column `kembalian` on the `transactions` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `transactionpayment` ADD COLUMN `kembalian` DECIMAL(15, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `kembalian`;
