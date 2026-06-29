/*
  Warnings:

  - You are about to alter the column `status` on the `transactions` table. The data in that column could be lost. The data in that column will be cast from `Enum(EnumId(7))` to `Enum(EnumId(5))`.

*/
-- AlterTable
ALTER TABLE `transactions` MODIFY `status` ENUM('CART', 'COMPLETED') NOT NULL DEFAULT 'CART';
