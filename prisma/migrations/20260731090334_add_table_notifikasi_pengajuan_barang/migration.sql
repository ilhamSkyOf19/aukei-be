-- CreateTable
CREATE TABLE `notifkasi_pengajuan_barang` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `barangMasukId` INTEGER NULL,
    `barangKeluarId` INTEGER NULL,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notifkasi_pengajuan_barang_id_key`(`id`),
    UNIQUE INDEX `notifkasi_pengajuan_barang_barangMasukId_key`(`barangMasukId`),
    UNIQUE INDEX `notifkasi_pengajuan_barang_barangKeluarId_key`(`barangKeluarId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
