/*
  Warnings:

  - Added the required column `uangMuka` to the `tempos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempos` ADD COLUMN `uangMuka` DECIMAL(15, 2) NOT NULL;
