/*
  Warnings:

  - You are about to alter the column `status` on the `barang_keluar` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(2))` to `Enum(EnumId(2))`.
  - You are about to alter the column `status` on the `barang_masuk` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(1))` to `Enum(EnumId(2))`.

*/
-- AlterTable
ALTER TABLE `barang_keluar` MODIFY `status` ENUM('DRAFT', 'POSTED') NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE `barang_masuk` MODIFY `status` ENUM('DRAFT', 'POSTED') NOT NULL DEFAULT 'DRAFT';
