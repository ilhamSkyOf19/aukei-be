-- AlterTable
ALTER TABLE `tempo_installments` MODIFY `status` ENUM('UNPAID', 'PAID', 'OVERDUE', 'PARTIAL') NOT NULL DEFAULT 'UNPAID';
