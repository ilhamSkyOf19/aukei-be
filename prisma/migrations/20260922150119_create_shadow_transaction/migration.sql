-- CreateTable
CREATE TABLE `shadow_features` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `type` ENUM('TRANSACTION_DISCOUNT') NOT NULL,
    `valueType` ENUM('PERCENTAGE', 'FIXED') NOT NULL,
    `nilai` DECIMAL(15, 2) NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 1,
    `isActive` BOOLEAN NOT NULL DEFAULT false,
    `activatedAt` DATETIME(3) NULL,
    `deactivatedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shadow_features_kode_key`(`kode`),
    INDEX `shadow_features_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowFeatureId` INTEGER NOT NULL,
    `transactionId` INTEGER NOT NULL,
    `originalTotalDiskon` DECIMAL(15, 2) NOT NULL,
    `originalTotalBayar` DECIMAL(15, 2) NOT NULL,
    `originalTotalDiBayar` DECIMAL(15, 2) NOT NULL,
    `shadowTotalDiskon` DECIMAL(15, 2) NOT NULL,
    `shadowTotalBayar` DECIMAL(15, 2) NOT NULL,
    `shadowTotalDiBayar` DECIMAL(15, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shadow_transactions_transactionId_idx`(`transactionId`),
    INDEX `shadow_transactions_shadowFeatureId_idx`(`shadowFeatureId`),
    UNIQUE INDEX `shadow_transactions_shadowFeatureId_transactionId_key`(`shadowFeatureId`, `transactionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_transaction_details` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowTransactionId` INTEGER NOT NULL,
    `transactionDetailId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `originalHargaJual` DECIMAL(15, 2) NOT NULL,
    `originalTotalHarga` DECIMAL(15, 2) NOT NULL,
    `originalDiskon` DECIMAL(15, 2) NOT NULL,
    `originalSubtotal` DECIMAL(15, 2) NOT NULL,
    `shadowHargaJual` DECIMAL(15, 2) NOT NULL,
    `shadowTotalHarga` DECIMAL(15, 2) NOT NULL,
    `shadowDiskon` DECIMAL(15, 2) NOT NULL,
    `shadowSubtotal` DECIMAL(15, 2) NOT NULL,
    `hpp` DECIMAL(15, 2) NULL,
    `shadowLaba` DECIMAL(15, 2) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shadow_transaction_details_transactionDetailId_idx`(`transactionDetailId`),
    INDEX `shadow_transaction_details_produkId_idx`(`produkId`),
    UNIQUE INDEX `shadow_transaction_details_shadowTransactionId_transactionDe_key`(`shadowTransactionId`, `transactionDetailId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_transaction_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowTransactionId` INTEGER NOT NULL,
    `transactionPaymentId` INTEGER NOT NULL,
    `jenis` ENUM('TEMPO_DP', 'BOOKING_DP', 'PELUNASAN', 'REFUND') NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `originalDibayar` DECIMAL(15, 2) NOT NULL,
    `originalKembalian` DECIMAL(15, 2) NOT NULL,
    `originalNominal` DECIMAL(15, 2) NOT NULL,
    `shadowDibayar` DECIMAL(15, 2) NOT NULL,
    `shadowKembalian` DECIMAL(15, 2) NOT NULL,
    `shadowNominal` DECIMAL(15, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shadow_transaction_payments_shadowTransactionId_idx`(`shadowTransactionId`),
    INDEX `shadow_transaction_payments_transactionPaymentId_idx`(`transactionPaymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_tempos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowTransactionId` INTEGER NOT NULL,
    `tempoId` INTEGER NOT NULL,
    `originalTotalTagihan` DECIMAL(15, 2) NOT NULL,
    `originalUangMuka` DECIMAL(15, 2) NOT NULL,
    `shadowTotalTagihan` DECIMAL(15, 2) NOT NULL,
    `shadowUangMuka` DECIMAL(15, 2) NOT NULL,
    `periode` INTEGER NOT NULL,
    `jumlahCicilan` INTEGER NOT NULL,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shadow_tempos_shadowTransactionId_key`(`shadowTransactionId`),
    INDEX `shadow_tempos_tempoId_idx`(`tempoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_tempo_installments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowTempoId` INTEGER NOT NULL,
    `tempoInstallmentId` INTEGER NOT NULL,
    `cicilanKe` INTEGER NOT NULL,
    `jatuhTempo` DATETIME(3) NOT NULL,
    `originalNominal` DECIMAL(15, 2) NOT NULL,
    `shadowNominal` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('UNPAID', 'PAID', 'OVERDUE', 'PARTIAL') NOT NULL,
    `tanggalLunas` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shadow_tempo_installments_tempoInstallmentId_idx`(`tempoInstallmentId`),
    UNIQUE INDEX `shadow_tempo_installments_shadowTempoId_tempoInstallmentId_key`(`shadowTempoId`, `tempoInstallmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shadow_tempo_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shadowTempoInstallmentId` INTEGER NOT NULL,
    `tempoPaymentId` INTEGER NOT NULL,
    `originalNominal` DECIMAL(15, 2) NOT NULL,
    `shadowNominal` DECIMAL(15, 2) NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `tanggalBayar` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shadow_tempo_payments_shadowTempoInstallmentId_idx`(`shadowTempoInstallmentId`),
    INDEX `shadow_tempo_payments_tempoPaymentId_idx`(`tempoPaymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `shadow_transactions` ADD CONSTRAINT `shadow_transactions_shadowFeatureId_fkey` FOREIGN KEY (`shadowFeatureId`) REFERENCES `shadow_features`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_transactions` ADD CONSTRAINT `shadow_transactions_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_transaction_details` ADD CONSTRAINT `shadow_transaction_details_shadowTransactionId_fkey` FOREIGN KEY (`shadowTransactionId`) REFERENCES `shadow_transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_transaction_details` ADD CONSTRAINT `shadow_transaction_details_transactionDetailId_fkey` FOREIGN KEY (`transactionDetailId`) REFERENCES `transaction_details`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_transaction_payments` ADD CONSTRAINT `shadow_transaction_payments_shadowTransactionId_fkey` FOREIGN KEY (`shadowTransactionId`) REFERENCES `shadow_transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_transaction_payments` ADD CONSTRAINT `shadow_transaction_payments_transactionPaymentId_fkey` FOREIGN KEY (`transactionPaymentId`) REFERENCES `transaction_payments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempos` ADD CONSTRAINT `shadow_tempos_shadowTransactionId_fkey` FOREIGN KEY (`shadowTransactionId`) REFERENCES `shadow_transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempos` ADD CONSTRAINT `shadow_tempos_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempo_installments` ADD CONSTRAINT `shadow_tempo_installments_shadowTempoId_fkey` FOREIGN KEY (`shadowTempoId`) REFERENCES `shadow_tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempo_installments` ADD CONSTRAINT `shadow_tempo_installments_tempoInstallmentId_fkey` FOREIGN KEY (`tempoInstallmentId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempo_payments` ADD CONSTRAINT `shadow_tempo_payments_shadowTempoInstallmentId_fkey` FOREIGN KEY (`shadowTempoInstallmentId`) REFERENCES `shadow_tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shadow_tempo_payments` ADD CONSTRAINT `shadow_tempo_payments_tempoPaymentId_fkey` FOREIGN KEY (`tempoPaymentId`) REFERENCES `tempo_payments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
