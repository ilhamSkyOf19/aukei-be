-- DropForeignKey
ALTER TABLE `detail_barang_keluar` DROP FOREIGN KEY `detail_barang_keluar_barangKeluarId_fkey`;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
