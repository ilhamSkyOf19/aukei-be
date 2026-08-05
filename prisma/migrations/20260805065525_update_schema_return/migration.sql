/*
  Warnings:

  - You are about to drop the `return_detail_fifo` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `return_detail_fifo` DROP FOREIGN KEY `return_detail_fifo_detailBarangMasukId_fkey`;

-- DropForeignKey
ALTER TABLE `return_detail_fifo` DROP FOREIGN KEY `return_detail_fifo_returnDetailId_fkey`;

-- DropForeignKey
ALTER TABLE `return_detail_fifo` DROP FOREIGN KEY `return_detail_fifo_transactionDetailFifoId_fkey`;

-- DropTable
DROP TABLE `return_detail_fifo`;
