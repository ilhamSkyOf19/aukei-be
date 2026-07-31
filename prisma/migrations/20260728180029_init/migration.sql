-- CreateTable
CREATE TABLE `pengguna_internal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `role` ENUM('OWNER', 'KASIR') NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pengguna_internal_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pelanggan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `noWa` VARCHAR(15) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pelanggan_noWa_key`(`noWa`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kategori_produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `keterangan` VARCHAR(100) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `kategori_produk_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kategoriId` INTEGER NOT NULL,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `hargaBeliTerakhir` INTEGER NOT NULL DEFAULT 0,
    `hargaJual` INTEGER NOT NULL,
    `stok` INTEGER NOT NULL DEFAULT 0,
    `isiPerBox` INTEGER NOT NULL,
    `stokMinimum` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `img` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `produk_kode_key`(`kode`),
    INDEX `produk_kategoriId_idx`(`kategoriId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `barang_masuk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalMasuk` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `postedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `totalNilai` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `penggunaInternalId` INTEGER NULL,

    UNIQUE INDEX `barang_masuk_kodeReferensi_key`(`kodeReferensi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detail_barang_masuk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `barangMasukId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `hargaBeli` INTEGER NOT NULL,
    `isiPerBox` INTEGER NOT NULL,
    `jumlahBox` INTEGER NOT NULL,
    `jumlahStok` INTEGER NOT NULL,
    `sisaStok` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_masuk_produkId_sisaStok_idx`(`produkId`, `sisaStok`),
    INDEX `detail_barang_masuk_barangMasukId_idx`(`barangMasukId`),
    UNIQUE INDEX `detail_barang_masuk_barangMasukId_produkId_key`(`barangMasukId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `JenisKeluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `JenisKeluar_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `barang_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalKeluar` DATETIME(3) NOT NULL,
    `jenisKeluarId` INTEGER NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `postedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `totalNilai` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `penggunaInternalId` INTEGER NULL,

    UNIQUE INDEX `barang_keluar_kodeReferensi_key`(`kodeReferensi`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detail_barang_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `barangKeluarId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `jumlahStok` INTEGER NOT NULL,
    `hargaModalSatuan` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_keluar_barangKeluarId_idx`(`barangKeluarId`),
    INDEX `detail_barang_keluar_produkId_idx`(`produkId`),
    UNIQUE INDEX `detail_barang_keluar_barangKeluarId_produkId_key`(`barangKeluarId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `detail_barang_keluar_batch` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `detailBarangKeluarId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_keluar_batch_detailBarangKeluarId_idx`(`detailBarangKeluarId`),
    INDEX `detail_barang_keluar_batch_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifikasi_produk` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `produkId` INTEGER NOT NULL,
    `jenisNotifikasiProduk` ENUM('STOK_MINIMUM', 'STOK_EMPTY', 'STOK_MINUS') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notifikasi_produk_produkId_key`(`produkId`),
    INDEX `notifikasi_produk_produkId_idx`(`produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifikasi_tempo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tempoId` INTEGER NOT NULL,
    `installmentsId` INTEGER NOT NULL,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `notifikasi_tempo_tempoId_idx`(`tempoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nomorTransaksi` VARCHAR(191) NULL,
    `pelangganId` INTEGER NOT NULL,
    `kasirId` INTEGER NOT NULL,
    `totalItem` INTEGER NOT NULL,
    `totalDiskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `totalBayar` DECIMAL(15, 2) NOT NULL,
    `totalDiBayar` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NULL,
    `status` ENUM('CART', 'BOOKING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'CART',
    `completedAt` DATETIME(3) NULL,
    `sortDate` DATETIME(3) NULL,
    `tanggalBooking` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `transactions_nomorTransaksi_key`(`nomorTransaksi`),
    INDEX `transactions_status_completedAt_idx`(`status`, `completedAt`),
    INDEX `transactions_status_tanggalBooking_idx`(`status`, `tanggalBooking`),
    INDEX `transactions_sortDate_idx`(`sortDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaction_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `kasirId` INTEGER NOT NULL,
    `jenis` ENUM('TEMPO_DP', 'BOOKING_DP', 'PELUNASAN', 'REFUND') NOT NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `dibayar` DECIMAL(15, 2) NOT NULL,
    `kembalian` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `keterangan` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `transaction_payments_transactionId_idx`(`transactionId`),
    INDEX `transaction_payments_kasirId_idx`(`kasirId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaction_details` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `namaProduk` VARCHAR(191) NOT NULL,
    `kodeProduk` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `hargaJual` DECIMAL(15, 2) NOT NULL,
    `totalHarga` DECIMAL(15, 2) NOT NULL,
    `diskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `hpp` DECIMAL(15, 2) NULL,
    `laba` DECIMAL(15, 2) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `transaction_details_transactionId_produkId_key`(`transactionId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `transaction_detail_fifo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionDetailId` INTEGER NOT NULL,
    `detailBarangMasukId` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `hargaBeli` INTEGER NOT NULL,
    `subtotalHpp` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `transaction_detail_fifo_transactionDetailId_idx`(`transactionDetailId`),
    INDEX `transaction_detail_fifo_detailBarangMasukId_idx`(`detailBarangMasukId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tempos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transactionId` INTEGER NOT NULL,
    `totalTagihan` DECIMAL(15, 2) NOT NULL,
    `uangMuka` DECIMAL(15, 2) NOT NULL,
    `periode` INTEGER NOT NULL,
    `jumlahCicilan` INTEGER NOT NULL,
    `status` ENUM('UNPAID', 'PARTIAL', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'UNPAID',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tempos_transactionId_key`(`transactionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tempo_installments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tempoId` INTEGER NOT NULL,
    `cicilanKe` INTEGER NOT NULL,
    `jatuhTempo` DATETIME(3) NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `status` ENUM('UNPAID', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'UNPAID',
    `tanggalLunas` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `tempo_installments_tempoId_cicilanKe_key`(`tempoId`, `cicilanKe`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tempo_payments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kasirId` INTEGER NOT NULL,
    `tempoInstallmentId` INTEGER NOT NULL,
    `nominal` DECIMAL(15, 2) NOT NULL,
    `tanggalBayar` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `keterangan` VARCHAR(191) NULL,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_pengajuan_barang` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `barangMasukId` INTEGER NULL,
    `barangKeluarId` INTEGER NULL,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `riwayat_pengajuan_barang_id_key`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `produk` ADD CONSTRAINT `produk_kategoriId_fkey` FOREIGN KEY (`kategoriId`) REFERENCES `kategori_produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_masuk` ADD CONSTRAINT `barang_masuk_penggunaInternalId_fkey` FOREIGN KEY (`penggunaInternalId`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_jenisKeluarId_fkey` FOREIGN KEY (`jenisKeluarId`) REFERENCES `JenisKeluar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_penggunaInternalId_fkey` FOREIGN KEY (`penggunaInternalId`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar_batch` ADD CONSTRAINT `detail_barang_keluar_batch_detailBarangKeluarId_fkey` FOREIGN KEY (`detailBarangKeluarId`) REFERENCES `detail_barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar_batch` ADD CONSTRAINT `detail_barang_keluar_batch_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_produk` ADD CONSTRAINT `notifikasi_produk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_tempo` ADD CONSTRAINT `notifikasi_tempo_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_tempo` ADD CONSTRAINT `notifikasi_tempo_installmentsId_fkey` FOREIGN KEY (`installmentsId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_pelangganId_fkey` FOREIGN KEY (`pelangganId`) REFERENCES `pelanggan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_payments` ADD CONSTRAINT `transaction_payments_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_payments` ADD CONSTRAINT `transaction_payments_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_details` ADD CONSTRAINT `transaction_details_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_details` ADD CONSTRAINT `transaction_details_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_detail_fifo` ADD CONSTRAINT `transaction_detail_fifo_transactionDetailId_fkey` FOREIGN KEY (`transactionDetailId`) REFERENCES `transaction_details`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_detail_fifo` ADD CONSTRAINT `transaction_detail_fifo_detailBarangMasukId_fkey` FOREIGN KEY (`detailBarangMasukId`) REFERENCES `detail_barang_masuk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempos` ADD CONSTRAINT `tempos_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempo_installments` ADD CONSTRAINT `tempo_installments_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_kasirId_fkey` FOREIGN KEY (`kasirId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tempo_payments` ADD CONSTRAINT `tempo_payments_tempoInstallmentId_fkey` FOREIGN KEY (`tempoInstallmentId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_barang` ADD CONSTRAINT `riwayat_pengajuan_barang_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
