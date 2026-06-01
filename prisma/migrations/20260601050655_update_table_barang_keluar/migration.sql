/*
  Warnings:

  - You are about to drop the column `jumlahBox` on the `detail_barang_keluar` table. All the data in the column will be lost.
  - Added the required column `jumlahStok` to the `detail_barang_keluar` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `detail_barang_keluar` DROP COLUMN `jumlahBox`,
    ADD COLUMN `jumlahStok` INTEGER NOT NULL;
