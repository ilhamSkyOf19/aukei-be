-- AlterTable
ALTER TABLE `barang_keluar` ADD COLUMN `ownerAuthorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `barang_masuk` ADD COLUMN `ownerAuthorId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `barang_masuk` ADD CONSTRAINT `barang_masuk_ownerAuthorId_fkey` FOREIGN KEY (`ownerAuthorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_ownerAuthorId_fkey` FOREIGN KEY (`ownerAuthorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
