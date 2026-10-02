-- AlterTable
ALTER TABLE `periode_shadow` ADD COLUMN `lastGenerate` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `shadow_features` ADD COLUMN `isShowNavigation` BOOLEAN NOT NULL DEFAULT false;
