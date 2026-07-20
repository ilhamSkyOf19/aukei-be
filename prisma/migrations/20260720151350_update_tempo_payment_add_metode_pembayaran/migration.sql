/*
  Warnings:

  - Added the required column `metodePembayaran` to the `tempo_payments` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempo_payments` ADD COLUMN `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL;
