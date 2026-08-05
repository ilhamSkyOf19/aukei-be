-- DropForeignKey
ALTER TABLE `return_detail` DROP FOREIGN KEY `return_detail_produkId_fkey`;

-- DropIndex
DROP INDEX `return_detail_produkId_idx` ON `return_detail`;

-- AlterTable
ALTER TABLE `return_detail` MODIFY `produkId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
