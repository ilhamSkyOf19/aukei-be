-- CreateTable
CREATE TABLE `transaction_payment_old` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `ongkir` DECIMAL(15, 2) NULL,
    `totalDiskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `totalBayar` DECIMAL(15, 2) NOT NULL,
    `totalDiBayar` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NULL,

    INDEX `transaction_payment_old_id_transactionId_idx`(`id`, `transactionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
