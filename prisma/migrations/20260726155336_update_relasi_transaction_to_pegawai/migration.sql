/*
  Warnings:

  - Made the column `kasirId` on table `transactions` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `transactions` DROP FOREIGN KEY `transactions_kasirId_fkey`;

-- DropIndex
DROP INDEX `transactions_kasirId_fkey` ON `transactions`;

-- AlterTable
ALTER TABLE `transactions` MODIFY `kasirId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
