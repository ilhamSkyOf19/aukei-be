/*
  Warnings:

  - Added the required column `status` to the `riwayat_pengajuan_barang` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `riwayat_pengajuan_barang` ADD COLUMN `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL;
