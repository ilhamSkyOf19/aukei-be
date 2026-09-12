-- AlterTable
ALTER TABLE `detail_barang_masuk` ADD COLUMN `totalItem` INTEGER NOT NULL DEFAULT 0,
    MODIFY `jumlahBox` INTEGER NOT NULL DEFAULT 0;
