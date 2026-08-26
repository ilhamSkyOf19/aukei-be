-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
