-- CreateTable
CREATE TABLE `transaction_details_old` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionDetailId` INTEGER NOT NULL,
    `transactionId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `namaProduk` VARCHAR(191) NOT NULL,
    `kodeProduk` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL,
    `hargaJual` DECIMAL(15, 2) NOT NULL,
    `totalHarga` DECIMAL(15, 2) NOT NULL,
    `diskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `hpp` DECIMAL(15, 2) NULL,
    `laba` DECIMAL(15, 2) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `transaction_details_old_transactionId_produkId_key`(`transactionId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
