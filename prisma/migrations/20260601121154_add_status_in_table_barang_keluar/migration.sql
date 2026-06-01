-- AlterTable
ALTER TABLE `barang_keluar` ADD COLUMN `status` ENUM('DRAF', 'POSTED') NOT NULL DEFAULT 'DRAF';
