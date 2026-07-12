/*
  Warnings:

  - You are about to drop the `detailbarangkeluarbatch` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `detailbarangkeluarbatch` DROP FOREIGN KEY `DetailBarangKeluarBatch_detailBarangKeluarId_fkey`;

-- DropForeignKey
ALTER TABLE `detailbarangkeluarbatch` DROP FOREIGN KEY `DetailBarangKeluarBatch_detailBarangMasukId_fkey`;

-- AlterTable
ALTER TABLE `barang_keluar` MODIFY `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'POSTED') NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE `barang_masuk` MODIFY `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'POSTED') NOT NULL DEFAULT 'DRAFT';

-- DropTable
DROP TABLE `detailbarangkeluarbatch`;

-- CreateTable
CREATE TABLE `detail_barang_keluar_batch` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `detailBarangKeluarId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_keluar_batch_detailBarangKeluarId_idx`(`detailBarangKeluarId`),
    INDEX `detail_barang_keluar_batch_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_pengajuan_barang` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `kasirId` INTEGER NOT NULL,
    `barangMasukId` INTEGER NULL,
    `barangKeluarId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `riwayat_pengajuan_barang_id_key`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar_batch` ADD CONSTRAINT `detail_barang_keluar_batch_detailBarangKeluarId_fkey` FOREIGN KEY (`detailBarangKeluarId`) REFERENCES `detail_barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar_batch` ADD CONSTRAINT `detail_barang_keluar_batch_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
