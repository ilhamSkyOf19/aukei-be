/*
  Warnings:

  - You are about to drop the column `jumlahStok` on the `detail_barang_masuk` table. All the data in the column will be lost.
  - You are about to drop the column `sisaStok` on the `detail_barang_masuk` table. All the data in the column will be lost.
  - You are about to drop the `detail_barang_keluar_batch` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `jeniskeluar` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `transaction_detail_fifo` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `barang_keluar` DROP FOREIGN KEY `barang_keluar_jenisKeluarId_fkey`;

-- DropForeignKey
ALTER TABLE `detail_barang_keluar_batch` DROP FOREIGN KEY `detail_barang_keluar_batch_detailBarangKeluarId_fkey`;

-- DropForeignKey
ALTER TABLE `detail_barang_keluar_batch` DROP FOREIGN KEY `detail_barang_keluar_batch_detailBarangMasukId_fkey`;

-- DropForeignKey
ALTER TABLE `detail_barang_masuk` DROP FOREIGN KEY `detail_barang_masuk_produkId_fkey`;

-- DropForeignKey
ALTER TABLE `transaction_detail_fifo` DROP FOREIGN KEY `transaction_detail_fifo_detailBarangMasukId_fkey`;

-- DropForeignKey
ALTER TABLE `transaction_detail_fifo` DROP FOREIGN KEY `transaction_detail_fifo_transactionDetailId_fkey`;

-- DropIndex
DROP INDEX `barang_keluar_jenisKeluarId_fkey` ON `barang_keluar`;

-- DropIndex
DROP INDEX `detail_barang_masuk_produkId_sisaStok_idx` ON `detail_barang_masuk`;

-- AlterTable
ALTER TABLE `detail_barang_masuk` DROP COLUMN `jumlahStok`,
    DROP COLUMN `sisaStok`;

-- DropTable
DROP TABLE `detail_barang_keluar_batch`;

-- DropTable
DROP TABLE `jeniskeluar`;

-- DropTable
DROP TABLE `transaction_detail_fifo`;

-- CreateTable
CREATE TABLE `jenis_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `jenis_keluar_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `detail_barang_masuk_produkId_idx` ON `detail_barang_masuk`(`produkId`);

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_jenisKeluarId_fkey` FOREIGN KEY (`jenisKeluarId`) REFERENCES `jenis_keluar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

