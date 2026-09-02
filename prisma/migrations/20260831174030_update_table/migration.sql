/*
  Warnings:

  - You are about to drop the `notifkasi_pengajuan_stock_opname` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `notifkasi_pengajuan_stock_opname` DROP FOREIGN KEY `notifkasi_pengajuan_stock_opname_authorId_fkey`;

-- DropForeignKey
ALTER TABLE `notifkasi_pengajuan_stock_opname` DROP FOREIGN KEY `notifkasi_pengajuan_stock_opname_stockOpnameId_fkey`;

-- DropTable
DROP TABLE `notifkasi_pengajuan_stock_opname`;
