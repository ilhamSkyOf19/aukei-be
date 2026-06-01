-- CreateTable
CREATE TABLE `barang_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalKeluar` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `barang_keluar_kodeReferensi_key`(`kodeReferensi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detail_barang_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `barangKeluarId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `jumlahBox` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_keluar_barangKeluarId_idx`(`barangKeluarId`),
    INDEX `detail_barang_keluar_produkId_idx`(`produkId`),
    UNIQUE INDEX `detail_barang_keluar_barangKeluarId_produkId_key`(`barangKeluarId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
