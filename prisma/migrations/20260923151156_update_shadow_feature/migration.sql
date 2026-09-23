/*
  Warnings:

  - You are about to drop the column `version` on the `shadow_features` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `shadow_features` DROP COLUMN `version`,
    MODIFY `nama` VARCHAR(191) NULL;
