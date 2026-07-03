/*
  Warnings:

  - A unique constraint covering the columns `[transactionId,produkId]` on the table `transaction_details` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `transaction_details_transactionId_produkId_key` ON `transaction_details`(`transactionId`, `produkId`);
