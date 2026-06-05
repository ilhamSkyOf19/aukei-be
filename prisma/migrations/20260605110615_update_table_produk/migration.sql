/*
  Warnings:

  - You are about to drop the column `hargaBeli` on the `produk` table. All the data in the column will be lost.
  - You are about to drop the column `hargaJual` on the `produk` table. All the data in the column will be lost.
  - You are about to drop the column `isiPerBox` on the `produk` table. All the data in the column will be lost.
  - Added the required column `hargaBeli` to the `detail_barang_masuk` table without a default value. This is not possible if the table is not empty.
  - Added the required column `isiPerBox` to the `detail_barang_masuk` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `detail_barang_masuk` DROP FOREIGN KEY `detail_barang_masuk_barangMasukId_fkey`;

-- AlterTable
ALTER TABLE `detail_barang_masuk` ADD COLUMN `hargaBeli` INTEGER NOT NULL,
    ADD COLUMN `isiPerBox` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `produk` DROP COLUMN `hargaBeli`,
    DROP COLUMN `hargaJual`,
    DROP COLUMN `isiPerBox`,
    MODIFY `stok` INTEGER NOT NULL DEFAULT 0,
    MODIFY `stokMinimum` INTEGER NOT NULL DEFAULT 0;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
