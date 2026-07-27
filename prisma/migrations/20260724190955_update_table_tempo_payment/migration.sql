/*
  Warnings:

  - Added the required column `kasirId` to the `tempo_payments` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempo_payments` ADD COLUMN `kasirId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
