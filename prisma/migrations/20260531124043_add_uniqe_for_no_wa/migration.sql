/*
  Warnings:

  - A unique constraint covering the columns `[noWa]` on the table `pelanggan` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `pelanggan_noWa_key` ON `pelanggan`(`noWa`);
