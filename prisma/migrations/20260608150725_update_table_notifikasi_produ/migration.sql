/*
  Warnings:

  - Made the column `stok` on table `notifikasi_produk` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE `notifikasi_produk` MODIFY `stok` INTEGER NOT NULL;
