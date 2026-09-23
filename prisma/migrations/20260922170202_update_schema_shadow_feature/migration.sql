/*
  Warnings:

  - You are about to drop the column `type` on the `shadow_features` table. All the data in the column will be lost.
  - You are about to drop the column `valueType` on the `shadow_features` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `shadow_features` DROP COLUMN `type`,
    DROP COLUMN `valueType`;
