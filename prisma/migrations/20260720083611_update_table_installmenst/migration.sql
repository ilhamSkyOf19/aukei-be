/*
  Warnings:

  - Added the required column `tempoInstallmentId` to the `tempo_payments` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `tempo_payments` DROP FOREIGN KEY `tempo_payments_tempoId_fkey`;

-- DropIndex
DROP INDEX `tempo_payments_tempoId_fkey` ON `tempo_payments`;

-- AlterTable
ALTER TABLE `tempo_payments` ADD COLUMN `tempoInstallmentId` INTEGER NOT NULL,
    MODIFY `tempoId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_tempoInstallmentId_fkey` FOREIGN KEY (`tempoInstallmentId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
