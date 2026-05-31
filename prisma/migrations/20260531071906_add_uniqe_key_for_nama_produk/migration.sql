/*
  Warnings:

  - A unique constraint covering the columns `[nama]` on the table `produk` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `produk_nama_key` ON `produk`(`nama`);
