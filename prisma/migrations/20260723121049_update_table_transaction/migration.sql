/*
  Warnings:

  - You are about to drop the `transactionpayment` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `transactionpayment` DROP FOREIGN KEY `TransactionPayment_kasirId_fkey`;

-- DropForeignKey
ALTER TABLE `transactionpayment` DROP FOREIGN KEY `TransactionPayment_transactionId_fkey`;

-- DropTable
DROP TABLE `transactionpayment`;

-- CreateTable
CREATE TABLE `transaction_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `kasirId` INTEGER NOT NULL,
    `jenis` ENUM('TEMPO_DP', 'BOOKING_DP', 'PELUNASAN', 'REFUND') NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `dibayar` DECIMAL(15, 2) NOT NULL,
    `kembalian` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `keterangan` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `transaction_payments_transactionId_idx`(`transactionId`),
    INDEX `transaction_payments_kasirId_idx`(`kasirId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `transaction_payments` ADD CONSTRAINT `transaction_payments_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_payments` ADD CONSTRAINT `transaction_payments_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
