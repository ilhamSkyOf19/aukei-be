/*
  Warnings:

  - You are about to drop the column `produkId` on the `return_detail` table. All the data in the column will be lost.
  - You are about to drop the column `totalRefund` on the `return_transaction` table. All the data in the column will be lost.
  - You are about to drop the column `verificationNote` on the `return_transaction` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `return_detail` DROP FOREIGN KEY `return_detail_produkId_fkey`;

-- DropIndex
DROP INDEX `return_detail_produkId_fkey` ON `return_detail`;

-- AlterTable
ALTER TABLE `return_detail` DROP COLUMN `produkId`,
    ADD COLUMN `totalRefund` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `return_transaction` DROP COLUMN `totalRefund`,
    DROP COLUMN `verificationNote`;

-- CreateTable
CREATE TABLE `riwayat_pengajuan_return` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `returnTransactionId` INTEGER NULL,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `riwayat_pengajuan_return_id_key`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_return` ADD CONSTRAINT `riwayat_pengajuan_return_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_return` ADD CONSTRAINT `riwayat_pengajuan_return_returnTransactionId_fkey` FOREIGN KEY (`returnTransactionId`) REFERENCES `return_transaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
