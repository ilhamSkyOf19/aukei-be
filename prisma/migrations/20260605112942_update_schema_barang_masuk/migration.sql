/*
  Warnings:

  - Added the required column `jumlahStok` to the `detail_barang_masuk` table without a default value. This is not possible if the table is not empty.
  - Added the required column `hargaBeli` to the `produk` table without a default value. This is not possible if the table is not empty.
  - Added the required column `isiPerBox` to the `produk` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `detail_barang_masuk` DROP FOREIGN KEY `detail_barang_masuk_barangMasukId_fkey`;

-- AlterTable
ALTER TABLE `detail_barang_masuk` ADD COLUMN `jumlahStok` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `produk` ADD COLUMN `hargaBeli` INTEGER NOT NULL,
    ADD COLUMN `isiPerBox` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
