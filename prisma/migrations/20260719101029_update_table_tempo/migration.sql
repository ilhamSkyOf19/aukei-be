/*
  Warnings:

  - You are about to drop the column `tenor` on the `tempos` table. All the data in the column will be lost.
  - Added the required column `jumlahCicilan` to the `tempos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempos` DROP COLUMN `tenor`,
    ADD COLUMN `jumlahCicilan` INTEGER NOT NULL;
