/*
  Warnings:

  - You are about to alter the column `ppn` on the `pajak` table. The data in that column could be lost. The data in that column will be cast from `Int` to `Decimal(5,2)`.

*/
-- AlterTable
ALTER TABLE `pajak` MODIFY `ppn` DECIMAL(5, 2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `produk` ADD COLUMN `hargaPpn` DECIMAL(15, 2) NOT NULL DEFAULT 0;
