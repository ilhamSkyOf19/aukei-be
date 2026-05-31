/*
  Warnings:

  - A unique constraint covering the columns `[barangMasukId,produkId]` on the table `detail_barang_masuk` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `detail_barang_masuk_barangMasukId_produkId_key` ON `detail_barang_masuk`(`barangMasukId`, `produkId`);
