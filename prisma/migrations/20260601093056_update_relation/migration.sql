-- DropForeignKey
ALTER TABLE `detail_barang_masuk` DROP FOREIGN KEY `detail_barang_masuk_barangMasukId_fkey`;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
