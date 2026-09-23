/*
  Warnings:

  - You are about to drop the column `kode` on the `shadow_features` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `shadow_features_kode_key` ON `shadow_features`;

-- AlterTable
ALTER TABLE `shadow_features` DROP COLUMN `kode`;
