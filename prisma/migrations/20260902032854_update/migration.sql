-- DropIndex
DROP INDEX `pelanggan_noWa_key` ON `pelanggan`;

-- CreateTable
CREATE TABLE `pajak` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ppn` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
