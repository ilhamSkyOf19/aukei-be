/*
  Warnings:

  - You are about to drop the `notifikasiproduk` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `notifikasiproduk` DROP FOREIGN KEY `NotifikasiProduk_produkId_fkey`;

-- DropTable
DROP TABLE `notifikasiproduk`;

-- CreateTable
CREATE TABLE `notifikasi_produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(191) NOT NULL,
    `keterangan` VARCHAR(191) NOT NULL,
    `produkId` INTEGER NOT NULL,
    `stok` INTEGER NULL,
    `jenisProduk` ENUM('STOK_MINIMUM', 'STOK_EMPTY', 'STOK_MINUS') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `notifikasi_produk_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notifikasi_produk` ADD CONSTRAINT `notifikasi_produk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
