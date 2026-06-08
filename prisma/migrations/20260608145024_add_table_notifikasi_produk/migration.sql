-- CreateTable
CREATE TABLE `NotifikasiProduk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `judul` VARCHAR(191) NOT NULL,
    `keterangan` VARCHAR(191) NOT NULL,
    `produkId` INTEGER NOT NULL,
    `stok` INTEGER NULL,
    `jenisProduk` ENUM('STOK_MINIMUM', 'STOK_EMPTY', 'STOK_MINUS') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `NotifikasiProduk` ADD CONSTRAINT `NotifikasiProduk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
