-- CreateTable
CREATE TABLE `return_transaction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `transactionId` INTEGER NOT NULL,
    `createdById` INTEGER NOT NULL,
    `tanggalReturn` DATETIME(3) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `keterangan` VARCHAR(300) NULL,
    `totalRefund` BIGINT NOT NULL DEFAULT 0,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `verificationNote` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `return_transaction_kodeReferensi_key`(`kodeReferensi`),
    INDEX `return_transaction_transactionId_idx`(`transactionId`),
    INDEX `return_transaction_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_detail` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `returnTransactionId` INTEGER NOT NULL,
    `transactionDetailId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `quantityReturn` INTEGER NOT NULL,
    `subtotalRefund` BIGINT NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `return_detail_returnTransactionId_idx`(`returnTransactionId`),
    INDEX `return_detail_transactionDetailId_idx`(`transactionDetailId`),
    INDEX `return_detail_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_detail_fifo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `returnDetailId` INTEGER NOT NULL,
    `transactionDetailFifoId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantityGood` INTEGER NOT NULL DEFAULT 0,
    `quantityDamaged` INTEGER NOT NULL DEFAULT 0,
    `hargaModal` INTEGER NOT NULL,
    `subtotalModal` BIGINT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `return_detail_fifo_returnDetailId_idx`(`returnDetailId`),
    INDEX `return_detail_fifo_transactionDetailFifoId_idx`(`transactionDetailFifoId`),
    INDEX `return_detail_fifo_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_returnTransactionId_fkey` FOREIGN KEY (`returnTransactionId`) REFERENCES `return_transaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_transactionDetailId_fkey` FOREIGN KEY (`transactionDetailId`) REFERENCES `transaction_details`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail_fifo` ADD CONSTRAINT `return_detail_fifo_returnDetailId_fkey` FOREIGN KEY (`returnDetailId`) REFERENCES `return_detail`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail_fifo` ADD CONSTRAINT `return_detail_fifo_transactionDetailFifoId_fkey` FOREIGN KEY (`transactionDetailFifoId`) REFERENCES `transaction_detail_fifo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail_fifo` ADD CONSTRAINT `return_detail_fifo_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
