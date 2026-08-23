/*
  Warnings:

  - You are about to drop the column `quantityDamaged` on the `return_detail` table. All the data in the column will be lost.
  - Added the required column `hargaBeliRetur` to the `return_detail` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `produk` MODIFY `kode` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `return_detail` DROP COLUMN `quantityDamaged`,
    ADD COLUMN `hargaBeliRetur` DECIMAL(15, 2) NOT NULL;

-- AlterTable
ALTER TABLE `transactions` ADD COLUMN `ongkir` DECIMAL(15, 2) NULL;
