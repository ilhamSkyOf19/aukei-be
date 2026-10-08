/*
  Warnings:

  - You are about to drop the column `created_at` on the `activation_code` table. All the data in the column will be lost.
  - You are about to drop the column `expired_at` on the `activation_code` table. All the data in the column will be lost.
  - You are about to drop the column `pengguna_id` on the `activation_code` table. All the data in the column will be lost.
  - You are about to drop the column `reset_token` on the `activation_code` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `activation_code` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[penggunaId]` on the table `activation_code` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `expiredAt` to the `activation_code` table without a default value. This is not possible if the table is not empty.
  - Added the required column `penggunaId` to the `activation_code` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `activation_code` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `activation_code` DROP FOREIGN KEY `activation_code_pengguna_id_fkey`;

-- DropIndex
DROP INDEX `activation_code_pengguna_id_key` ON `activation_code`;

-- AlterTable
ALTER TABLE `activation_code` DROP COLUMN `created_at`,
    DROP COLUMN `expired_at`,
    DROP COLUMN `pengguna_id`,
    DROP COLUMN `reset_token`,
    DROP COLUMN `updated_at`,
    ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `expiredAt` DATETIME(3) NOT NULL,
    ADD COLUMN `penggunaId` INTEGER NOT NULL,
    ADD COLUMN `resetToken` VARCHAR(191) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `activation_code_penggunaId_key` ON `activation_code`(`penggunaId`);

-- AddForeignKey
ALTER TABLE `activation_code` ADD CONSTRAINT `activation_code_penggunaId_fkey` FOREIGN KEY (`penggunaId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
