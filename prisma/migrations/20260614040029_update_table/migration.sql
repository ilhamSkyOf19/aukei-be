/*
  Warnings:

  - You are about to drop the column `jatuhTempo` on the `tempos` table. All the data in the column will be lost.
  - You are about to drop the column `sisaTagihan` on the `tempos` table. All the data in the column will be lost.
  - You are about to drop the column `tanggalTempo` on the `tempos` table. All the data in the column will be lost.
  - You are about to drop the column `totalDibayar` on the `tempos` table. All the data in the column will be lost.
  - You are about to drop the column `totalHarga` on the `transactions` table. All the data in the column will be lost.
  - Added the required column `jumlahCicilan` to the `tempos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `tempos` DROP COLUMN `jatuhTempo`,
    DROP COLUMN `sisaTagihan`,
    DROP COLUMN `tanggalTempo`,
    DROP COLUMN `totalDibayar`,
    ADD COLUMN `jumlahCicilan` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `transactions` DROP COLUMN `totalHarga`;

-- CreateTable
CREATE TABLE `tempo_installments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tempoId` INTEGER NOT NULL,
    `cicilanKe` INTEGER NOT NULL,
    `jatuhTempo` DATETIME(3) NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('UNPAID', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'UNPAID',
    `tanggalLunas` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tempo_installments_tempoId_cicilanKe_key`(`tempoId`, `cicilanKe`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tempo_installments` ADD CONSTRAINT `tempo_installments_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
