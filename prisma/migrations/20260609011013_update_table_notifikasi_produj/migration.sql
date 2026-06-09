/*
  Warnings:

  - A unique constraint covering the columns `[produkId]` on the table `notifikasi_produk` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `notifikasi_produk_produkId_key` ON `notifikasi_produk`(`produkId`);
