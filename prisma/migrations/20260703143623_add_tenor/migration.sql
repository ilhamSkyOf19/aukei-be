/*
  Warnings:

  - Added the required column `tenor` to the `tempos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempos` ADD COLUMN `tenor` INTEGER NOT NULL;
