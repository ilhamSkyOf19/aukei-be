/*
  Warnings:

  - You are about to drop the column `sessionId` on the `refresh_tokens` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `refresh_tokens_sessionId_idx` ON `refresh_tokens`;

-- AlterTable
ALTER TABLE `refresh_tokens` DROP COLUMN `sessionId`;

-- CreateIndex
CREATE INDEX `refresh_tokens_expiresAt_idx` ON `refresh_tokens`(`expiresAt`);
