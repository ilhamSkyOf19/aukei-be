/*
  Warnings:

  - Added the required column `img` to the `produk` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `produk` ADD COLUMN `img` VARCHAR(191) NOT NULL;
