-- CreateTable
CREATE TABLE `transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nomorTransaksi` VARCHAR(191) NOT NULL,
    `pelangganId` INTEGER NULL,
    `totalItem` INTEGER NOT NULL,
    `totalHarga` DECIMAL(15, 2) NOT NULL,
    `totalDiskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `totalBayar` DECIMAL(15, 2) NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `transactions_nomorTransaksi_key`(`nomorTransaksi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaction_details` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `namaProduk` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `hargaSatuan` DECIMAL(15, 2) NOT NULL,
    `totalHarga` DECIMAL(15, 2) NOT NULL,
    `diskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tempos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `tanggalTempo` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `jatuhTempo` DATETIME(3) NOT NULL,
    `totalTagihan` DECIMAL(15, 2) NOT NULL,
    `totalDibayar` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `sisaTagihan` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'UNPAID',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tempos_transactionId_key`(`transactionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tempo_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tempoId` INTEGER NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `tanggalBayar` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `keterangan` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_pelangganId_fkey` FOREIGN KEY (`pelangganId`) REFERENCES `pelanggan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_details` ADD CONSTRAINT `transaction_details_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_details` ADD CONSTRAINT `transaction_details_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempos` ADD CONSTRAINT `tempos_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
