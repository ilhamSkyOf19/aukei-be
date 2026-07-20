/*
  Warnings:

  - You are about to drop the column `tempoId` on the `tempo_payments` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `tempo_payments` DROP FOREIGN KEY `tempo_payments_tempoId_fkey`;

-- DropIndex
DROP INDEX `tempo_payments_tempoId_fkey` ON `tempo_payments`;

-- AlterTable
ALTER TABLE `tempo_payments` DROP COLUMN `tempoId`;
