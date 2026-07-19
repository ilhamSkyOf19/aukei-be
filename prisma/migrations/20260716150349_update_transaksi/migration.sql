/*
  Warnings:

  - You are about to drop the column `hargaBeliEstimasi` on the `transaction_details` table. All the data in the column will be lost.
  - You are about to drop the column `hppStatus` on the `transaction_details` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `barang_keluar` ADD COLUMN `penggunaInternalId` INTEGER NULL;

-- AlterTable
ALTER TABLE `barang_masuk` ADD COLUMN `penggunaInternalId` INTEGER NULL;

-- AlterTable
ALTER TABLE `transaction_details` DROP COLUMN `hargaBeliEstimasi`,
    DROP COLUMN `hppStatus`;

-- AddForeignKey
ALTER TABLE `barang_masuk` ADD CONSTRAINT `barang_masuk_penggunaInternalId_fkey` FOREIGN KEY (`penggunaInternalId`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_penggunaInternalId_fkey` FOREIGN KEY (`penggunaInternalId`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
