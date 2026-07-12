/*
  Warnings:

  - You are about to drop the column `author` on the `riwayat_pengajuan_barang` table. All the data in the column will be lost.
  - Added the required column `authorId` to the `riwayat_pengajuan_barang` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `riwayat_pengajuan_barang` DROP FOREIGN KEY `riwayat_pengajuan_barang_author_fkey`;

-- DropIndex
DROP INDEX `riwayat_pengajuan_barang_author_fkey` ON `riwayat_pengajuan_barang`;

-- AlterTable
ALTER TABLE `riwayat_pengajuan_barang` DROP COLUMN `author`,
    ADD COLUMN `authorId` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
