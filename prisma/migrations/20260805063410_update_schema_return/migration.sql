/*
  Warnings:

  - You are about to drop the column `subtotalRefund` on the `return_detail` table. All the data in the column will be lost.
  - You are about to drop the column `subtotalModal` on the `return_detail_fifo` table. All the data in the column will be lost.
  - Added the required column `allocatedQuantity` to the `return_detail_fifo` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `return_detail` DROP COLUMN `subtotalRefund`;

-- AlterTable
ALTER TABLE `return_detail_fifo` DROP COLUMN `subtotalModal`,
    ADD COLUMN `allocatedQuantity` INTEGER NOT NULL;
