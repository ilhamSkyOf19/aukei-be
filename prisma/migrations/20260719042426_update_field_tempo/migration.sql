/*
  Warnings:

  - You are about to drop the column `jumlahCicilan` on the `tempos` table. All the data in the column will be lost.
  - Added the required column `periode` to the `tempos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempos` DROP COLUMN `jumlahCicilan`,
    ADD COLUMN `periode` INTEGER NOT NULL;
