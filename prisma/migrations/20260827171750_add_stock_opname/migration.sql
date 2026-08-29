-- CreateTable
CREATE TABLE `stock_opname` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalOpname` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'DRAFT',
    `adminOpnameId` INTEGER NOT NULL,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `alasanReject` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `stock_opname_kodeReferensi_key`(`kodeReferensi`),
    INDEX `stock_opname_status_idx`(`status`),
    INDEX `stock_opname_tanggalOpname_idx`(`tanggalOpname`),
    INDEX `stock_opname_adminOpnameId_idx`(`adminOpnameId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_opname_detail` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stockOpnameId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `stokSistem` INTEGER NOT NULL,
    `stokFisik` INTEGER NULL,
    `selisih` INTEGER NULL,
    `status` ENUM('BELUM_DI_HITUNG', 'SESUAI', 'SELISIH', 'SUDAH_DISESUAIKAN') NOT NULL DEFAULT 'BELUM_DI_HITUNG',
    `jenisPenyesuaian` ENUM('MASUK_KERUGIAN', 'TIDAK_MASUK_KERUGIAN') NULL,
    `hargaModalSatuan` DECIMAL(15, 2) NULL,
    `totalKerugian` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `keteranganPenyesuaian` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `stock_opname_detail_stockOpnameId_idx`(`stockOpnameId`),
    INDEX `stock_opname_detail_produkId_idx`(`produkId`),
    UNIQUE INDEX `stock_opname_detail_stockOpnameId_produkId_key`(`stockOpnameId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_stock_opname` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stockOpnameId` INTEGER NOT NULL,
    `authorId` INTEGER NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL,
    `keterangan` VARCHAR(300) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `riwayat_stock_opname_stockOpnameId_idx`(`stockOpnameId`),
    INDEX `riwayat_stock_opname_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stock_opname` ADD CONSTRAINT `stock_opname_adminOpnameId_fkey` FOREIGN KEY (`adminOpnameId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname` ADD CONSTRAINT `stock_opname_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname_detail` ADD CONSTRAINT `stock_opname_detail_stockOpnameId_fkey` FOREIGN KEY (`stockOpnameId`) REFERENCES `stock_opname`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname_detail` ADD CONSTRAINT `stock_opname_detail_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_stock_opname` ADD CONSTRAINT `riwayat_stock_opname_stockOpnameId_fkey` FOREIGN KEY (`stockOpnameId`) REFERENCES `stock_opname`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_stock_opname` ADD CONSTRAINT `riwayat_stock_opname_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
