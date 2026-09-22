/*
  Warnings:

  - You are about to drop the `pembayaran_old` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE `pembayaran_old`;

-- CreateTable
CREATE TABLE `pembayaran_new` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `diBayar` DECIMAL(15, 2) NOT NULL,
    `kembalian` DECIMAL(15, 2) NOT NULL,
    `ongkir` DECIMAL(15, 2) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
