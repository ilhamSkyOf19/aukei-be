-- CreateTable
CREATE TABLE `DetailBarangKeluarBatch` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `detailBarangKeluarId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DetailBarangKeluarBatch_detailBarangKeluarId_idx`(`detailBarangKeluarId`),
    INDEX `DetailBarangKeluarBatch_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `DetailBarangKeluarBatch` ADD CONSTRAINT `DetailBarangKeluarBatch_detailBarangKeluarId_fkey` FOREIGN KEY (`detailBarangKeluarId`) REFERENCES `detail_barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DetailBarangKeluarBatch` ADD CONSTRAINT `DetailBarangKeluarBatch_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
