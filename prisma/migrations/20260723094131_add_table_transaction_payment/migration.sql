-- CreateTable
CREATE TABLE `TransactionPayment` (
    `id` VARCHAR(191) NOT NULL,
    `transactionId` INTEGER NOT NULL,
    `kasirId` INTEGER NOT NULL,
    `jenis` ENUM('CART', 'BOOKING', 'COMPLETED', 'CANCELLED') NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `keterangan` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TransactionPayment_transactionId_idx`(`transactionId`),
    INDEX `TransactionPayment_kasirId_idx`(`kasirId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `TransactionPayment` ADD CONSTRAINT `TransactionPayment_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TransactionPayment` ADD CONSTRAINT `TransactionPayment_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
