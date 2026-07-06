/*
  Warnings:

  - You are about to drop the column `hargaBeli` on the `produk` table. All the data in the column will be lost.
  - Added the required column `jumlahStok` to the `detail_barang_masuk` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sisaStok` to the `detail_barang_masuk` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `detail_barang_masuk` ADD COLUMN `jumlahStok` INTEGER NOT NULL,
    ADD COLUMN `sisaStok` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `produk` DROP COLUMN `hargaBeli`,
    ADD COLUMN `hargaBeliTerakhir` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `transaction_details` ADD COLUMN `hpp` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `laba` DECIMAL(15, 2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `transaction_detail_fifo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionDetailId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `hargaBeli` INTEGER NOT NULL,
    `subtotalHpp` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `transaction_detail_fifo_transactionDetailId_idx`(`transactionDetailId`),
    INDEX `transaction_detail_fifo_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `detail_barang_masuk_produkId_sisaStok_idx` ON `detail_barang_masuk`(`produkId`, `sisaStok`);

-- AddForeignKey
ALTER TABLE `transaction_detail_fifo` ADD CONSTRAINT `transaction_detail_fifo_transactionDetailId_fkey` FOREIGN KEY (`transactionDetailId`) REFERENCES `transaction_details`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_detail_fifo` ADD CONSTRAINT `transaction_detail_fifo_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
