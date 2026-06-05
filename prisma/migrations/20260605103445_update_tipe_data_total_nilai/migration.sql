/*
  Warnings:

  - Made the column `totalNilai` on table `barang_masuk` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE `barang_masuk` MODIFY `totalNilai` INTEGER NOT NULL DEFAULT 0;
