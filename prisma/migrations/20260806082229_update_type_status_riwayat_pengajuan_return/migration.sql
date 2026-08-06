/*
  Warnings:

  - The values [POSTED] on the enum `riwayat_pengajuan_return_status` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterTable
ALTER TABLE `riwayat_pengajuan_return` MODIFY `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL;
