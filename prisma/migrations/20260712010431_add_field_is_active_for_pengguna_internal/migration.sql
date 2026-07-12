/*
  Warnings:

  - Added the required column `isActive` to the `pengguna_internal` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `pengguna_internal` ADD COLUMN `isActive` BOOLEAN NOT NULL;
