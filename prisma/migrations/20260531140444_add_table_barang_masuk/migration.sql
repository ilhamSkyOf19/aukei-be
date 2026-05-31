-- DropIndex
DROP INDEX `produk_nama_key` ON `produk`;

-- CreateTable
CREATE TABLE `barang_masuk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalMasuk` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `barang_masuk_kodeReferensi_key`(`kodeReferensi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detail_barang_masuk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `barangMasukId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `jumlahBox` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_masuk_barangMasukId_idx`(`barangMasukId`),
    INDEX `detail_barang_masuk_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
