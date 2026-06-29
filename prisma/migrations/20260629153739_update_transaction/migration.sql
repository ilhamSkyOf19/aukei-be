-- DropForeignKey
ALTER TABLE `transactions` DROP FOREIGN KEY `transactions_kasirId_fkey`;

-- DropIndex
DROP INDEX `transactions_kasirId_fkey` ON `transactions`;

-- AlterTable
ALTER TABLE `transactions` MODIFY `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NULL,
    MODIFY `kasirId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
