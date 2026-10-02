/*
  Warnings:

  - You are about to drop the column `originalTotalBayar` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `originalTotalDiBayar` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `originalTotalDiskon` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `shadowTotalBayar` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `shadowTotalDiBayar` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `shadowTotalDiskon` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `shadow_transactions` table. All the data in the column will be lost.
  - You are about to drop the `shadow_tempo_installments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `shadow_tempo_payments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `shadow_tempos` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `shadow_transaction_details` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `shadow_transaction_payments` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `shadow_tempo_installments` DROP FOREIGN KEY `shadow_tempo_installments_shadowTempoId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_tempo_installments` DROP FOREIGN KEY `shadow_tempo_installments_tempoInstallmentId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_tempo_payments` DROP FOREIGN KEY `shadow_tempo_payments_shadowTempoInstallmentId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_tempo_payments` DROP FOREIGN KEY `shadow_tempo_payments_tempoPaymentId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_tempos` DROP FOREIGN KEY `shadow_tempos_shadowTransactionId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_tempos` DROP FOREIGN KEY `shadow_tempos_tempoId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_transaction_details` DROP FOREIGN KEY `shadow_transaction_details_shadowTransactionId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_transaction_details` DROP FOREIGN KEY `shadow_transaction_details_transactionDetailId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_transaction_payments` DROP FOREIGN KEY `shadow_transaction_payments_shadowTransactionId_fkey`;

-- DropForeignKey
ALTER TABLE `shadow_transaction_payments` DROP FOREIGN KEY `shadow_transaction_payments_transactionPaymentId_fkey`;

-- AlterTable
ALTER TABLE `shadow_transactions` DROP COLUMN `originalTotalBayar`,
    DROP COLUMN `originalTotalDiBayar`,
    DROP COLUMN `originalTotalDiskon`,
    DROP COLUMN `shadowTotalBayar`,
    DROP COLUMN `shadowTotalDiBayar`,
    DROP COLUMN `shadowTotalDiskon`,
    DROP COLUMN `updatedAt`;

-- DropTable
DROP TABLE `shadow_tempo_installments`;

-- DropTable
DROP TABLE `shadow_tempo_payments`;

-- DropTable
DROP TABLE `shadow_tempos`;

-- DropTable
DROP TABLE `shadow_transaction_details`;

-- DropTable
DROP TABLE `shadow_transaction_payments`;
