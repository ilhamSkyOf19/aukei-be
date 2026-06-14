/*
  Warnings:

  - Made the column `pelangganId` on table `transactions` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `transactions` DROP FOREIGN KEY `transactions_pelangganId_fkey`;

-- DropIndex
DROP INDEX `transactions_pelangganId_fkey` ON `transactions`;

-- AlterTable
ALTER TABLE `transactions` MODIFY `pelangganId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_pelangganId_fkey` FOREIGN KEY (`pelangganId`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
