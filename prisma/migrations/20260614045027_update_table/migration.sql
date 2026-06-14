/*
  Warnings:

  - You are about to drop the column `hargaSatuan` on the `transaction_details` table. All the data in the column will be lost.
  - Added the required column `hargaJual` to the `transaction_details` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `transaction_details` DROP COLUMN `hargaSatuan`,
    ADD COLUMN `hargaJual` DECIMAL(15, 2) NOT NULL;
