/*
  Warnings:

  - Added the required column `quantityDamaged` to the `return_detail` table without a default value. This is not possible if the table is not empty.
  - Added the required column `quantityGood` to the `return_detail` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `return_detail` ADD COLUMN `quantityDamaged` INTEGER NOT NULL,
    ADD COLUMN `quantityGood` INTEGER NOT NULL;
