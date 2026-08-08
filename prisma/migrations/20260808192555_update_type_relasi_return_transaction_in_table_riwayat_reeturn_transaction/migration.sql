/*
  Warnings:

  - Made the column `returnTransactionId` on table `riwayat_pengajuan_return` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `riwayat_pengajuan_return` DROP FOREIGN KEY `riwayat_pengajuan_return_returnTransactionId_fkey`;

-- DropIndex
DROP INDEX `riwayat_pengajuan_return_returnTransactionId_fkey` ON `riwayat_pengajuan_return`;

-- AlterTable
ALTER TABLE `riwayat_pengajuan_return` MODIFY `returnTransactionId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_return` ADD CONSTRAINT `riwayat_pengajuan_return_returnTransactionId_fkey` FOREIGN KEY (`returnTransactionId`) REFERENCES `return_transaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
