-- CreateTable
CREATE TABLE `riwayat_send_messages` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tempoId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `riwayat_send_messages_id_key`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `riwayat_send_messages` ADD CONSTRAINT `riwayat_send_messages_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
