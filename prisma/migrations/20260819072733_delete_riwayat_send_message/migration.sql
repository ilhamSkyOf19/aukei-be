/*
  Warnings:

  - You are about to drop the `riwayat_send_messages` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `riwayat_send_messages` DROP FOREIGN KEY `riwayat_send_messages_tempoId_fkey`;

-- DropTable
DROP TABLE `riwayat_send_messages`;
