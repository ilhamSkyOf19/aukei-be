-- CreateTable
CREATE TABLE `periode_shadow` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tahun` INTEGER NOT NULL,
    `nilai` INTEGER NOT NULL,

    UNIQUE INDEX `periode_shadow_tahun_key`(`tahun`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
