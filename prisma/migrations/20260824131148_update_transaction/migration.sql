/*
  Warnings:

  - You are about to drop the column `totalBayar` on the `transactions` table. All the data in the column will be lost.
  - Added the required column `subTotal` to the `transactions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total` to the `transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `totalBayar`,
    ADD COLUMN `subTotal` DECIMAL(15, 2) NOT NULL,
    ADD COLUMN `total` DECIMAL(15, 2) NOT NULL;
