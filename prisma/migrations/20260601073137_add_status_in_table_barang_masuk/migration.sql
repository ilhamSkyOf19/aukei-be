-- AlterTable
ALTER TABLE `barang_masuk` ADD COLUMN `status` ENUM('DRAF', 'POSTED') NOT NULL DEFAULT 'DRAF';
