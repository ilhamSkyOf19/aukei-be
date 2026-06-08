/*
  Warnings:

  - Added the required column `hargaBeli` to the `detail_barang_keluar` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `barang_keluar` ADD COLUMN `totalNilai` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `detail_barang_keluar` ADD COLUMN `hargaBeli` INTEGER NOT NULL;
