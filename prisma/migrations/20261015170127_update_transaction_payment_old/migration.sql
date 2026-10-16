/*
  Warnings:

  - A unique constraint covering the columns `[transactionId]` on the table `transaction_payment_old` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `transaction_payment_old_transactionId_key` ON `transaction_payment_old`(`transactionId`);
