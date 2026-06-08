/*
  Warnings:

  - You are about to drop the column `jenisProduk` on the `notifikasi_produk` table. All the data in the column will be lost.
  - Added the required column `jenisNotifikasiProduk` to the `notifikasi_produk` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `notifikasi_produk` DROP COLUMN `jenisProduk`,
    ADD COLUMN `jenisNotifikasiProduk` ENUM('STOK_MINIMUM', 'STOK_EMPTY', 'STOK_MINUS') NOT NULL;
