/*
  Warnings:

  - You are about to drop the column `subTotal` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the column `total` on the `transactions` table. All the data in the column will be lost.
  - Added the required column `totalBayar` to the `transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `subTotal`,
    DROP COLUMN `total`,
    ADD COLUMN `totalBayar` DECIMAL(15, 2) NOT NULL;
