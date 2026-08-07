/*
  Warnings:

  - You are about to drop the column `penggunaInternalId` on the `barang_keluar` table. All the data in the column will be lost.
  - You are about to drop the column `penggunaInternalId` on the `barang_masuk` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `barang_keluar` DROP FOREIGN KEY `barang_keluar_penggunaInternalId_fkey`;

-- DropForeignKey
ALTER TABLE `barang_masuk` DROP FOREIGN KEY `barang_masuk_penggunaInternalId_fkey`;

-- DropIndex
DROP INDEX `barang_keluar_penggunaInternalId_fkey` ON `barang_keluar`;

-- DropIndex
DROP INDEX `barang_masuk_penggunaInternalId_fkey` ON `barang_masuk`;

-- AlterTable
ALTER TABLE `barang_keluar` DROP COLUMN `penggunaInternalId`;

-- AlterTable
ALTER TABLE `barang_masuk` DROP COLUMN `penggunaInternalId`;

-- AlterTable
ALTER TABLE `return_transaction` ADD COLUMN `totalRefundAll` BIGINT NOT NULL DEFAULT 0;
