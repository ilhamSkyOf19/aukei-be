/*
  Warnings:

  - Added the required column `jenisKeluarId` to the `barang_keluar` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `barang_keluar` ADD COLUMN `jenisKeluarId` INTEGER NOT NULL;

-- CreateTable
CREATE TABLE `JenisKeluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `JenisKeluar_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_jenisKeluarId_fkey` FOREIGN KEY (`jenisKeluarId`) REFERENCES `JenisKeluar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
