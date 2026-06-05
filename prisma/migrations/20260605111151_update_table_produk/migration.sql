/*
  Warnings:

  - Added the required column `hargaJual` to the `produk` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `produk` ADD COLUMN `hargaJual` INTEGER NOT NULL;
