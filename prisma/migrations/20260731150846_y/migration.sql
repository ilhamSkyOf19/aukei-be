/*
  Warnings:

  - You are about to drop the column `installmentsId` on the `notifikasi_tempo` table. All the data in the column will be lost.
  - Added the required column `installmentId` to the `notifikasi_tempo` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `notifikasi_tempo` DROP FOREIGN KEY `notifikasi_tempo_installmentsId_fkey`;

-- DropIndex
DROP INDEX `notifikasi_tempo_installmentsId_fkey` ON `notifikasi_tempo`;

-- AlterTable
ALTER TABLE `notifikasi_tempo` DROP COLUMN `installmentsId`,
    ADD COLUMN `installmentId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `notifikasi_tempo` ADD CONSTRAINT `notifikasi_tempo_installmentId_fkey` FOREIGN KEY (`installmentId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
