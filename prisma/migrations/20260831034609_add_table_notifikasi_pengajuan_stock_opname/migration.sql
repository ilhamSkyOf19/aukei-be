-- CreateTable
CREATE TABLE `notifkasi_pengajuan_stock_opname` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(300) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `stockOpnameId` INTEGER NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notifkasi_pengajuan_stock_opname_stockOpnameId_key`(`stockOpnameId`),
    INDEX `notifkasi_pengajuan_stock_opname_authorId_idx`(`authorId`),
    INDEX `notifkasi_pengajuan_stock_opname_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_stock_opname` ADD CONSTRAINT `notifkasi_pengajuan_stock_opname_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_stock_opname` ADD CONSTRAINT `notifkasi_pengajuan_stock_opname_stockOpnameId_fkey` FOREIGN KEY (`stockOpnameId`) REFERENCES `stock_opname`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
