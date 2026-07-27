/*
  Warnings:

  - The values [CART,BOOKING,COMPLETED,CANCELLED] on the enum `TransactionPayment_jenis` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `diBayar` on the `transactions` table. All the data in the column will be lost.
  - Added the required column `dibayar` to the `TransactionPayment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `transactionpayment` ADD COLUMN `dibayar` DECIMAL(15, 2) NOT NULL,
    ADD COLUMN `kembalian` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    MODIFY `jenis` ENUM('TEMPO_DP', 'BOOKING_DP', 'PELUNASAN', 'REFUND') NOT NULL;

-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `diBayar`,
    ADD COLUMN `totalDiBayar` DECIMAL(15, 2) NOT NULL DEFAULT 0;
