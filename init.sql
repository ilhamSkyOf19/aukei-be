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
    `kode` VARCHAR(191) NULL,
    `nama` VARCHAR(191) NOT NULL,
    `hargaBeliTerakhir` INTEGER NOT NULL DEFAULT 0,
    `hargaJual` INTEGER NOT NULL,
    `hargaModalRataRata` DECIMAL(15, 2) NOT NULL DEFAULT 0,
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
    `totalNilai` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `ownerAuthorId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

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
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `detail_barang_masuk_produkId_idx`(`produkId`),
    INDEX `detail_barang_masuk_barangMasukId_idx`(`barangMasukId`),
    UNIQUE INDEX `detail_barang_masuk_barangMasukId_produkId_key`(`barangMasukId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `jenis_keluar` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `jenis_keluar_nama_key`(`nama`),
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
    `totalNilai` BIGINT NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL DEFAULT 'DRAFT',
    `ownerAuthorId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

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
    `installmentId` INTEGER NOT NULL,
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
    `ongkir` DECIMAL(15, 2) NULL,
    `totalDiskon` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `totalBayar` DECIMAL(15, 2) NOT NULL,
    `totalDiBayar` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `metodePembayaran` ENUM('CASH', 'QRIS', 'TRANSFER', 'TEMPO') NULL,
    `status` ENUM('CART', 'BOOKING', 'COMPLETED', 'CANCELLED', 'DRAFT') NOT NULL DEFAULT 'DRAFT',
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
    `kodeProduk` VARCHAR(191) NULL,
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
    `status` ENUM('UNPAID', 'PAID', 'OVERDUE', 'PARTIAL') NOT NULL DEFAULT 'UNPAID',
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

-- CreateTable
CREATE TABLE `notifkasi_pengajuan_barang` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `barangMasukId` INTEGER NULL,
    `barangKeluarId` INTEGER NULL,
    `status` ENUM('DRAFT', 'PENDING', 'REJECTED', 'CANCELLED', 'POSTED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `notifkasi_pengajuan_barang_id_key`(`id`),
    UNIQUE INDEX `notifkasi_pengajuan_barang_barangMasukId_key`(`barangMasukId`),
    UNIQUE INDEX `notifkasi_pengajuan_barang_barangKeluarId_key`(`barangKeluarId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_transaction` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `transactionId` INTEGER NOT NULL,
    `createdById` INTEGER NOT NULL,
    `tanggalReturn` DATETIME(3) NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
    `keterangan` VARCHAR(300) NULL,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `totalRefundAll` BIGINT NOT NULL DEFAULT 0,

    UNIQUE INDEX `return_transaction_kodeReferensi_key`(`kodeReferensi`),
    INDEX `return_transaction_transactionId_idx`(`transactionId`),
    INDEX `return_transaction_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `return_detail` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `returnTransactionId` INTEGER NOT NULL,
    `transactionDetailId` INTEGER NOT NULL,
    `hargaBeliRetur` DECIMAL(15, 2) NOT NULL,
    `quantityReturn` INTEGER NOT NULL,
    `totalRefund` BIGINT NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `return_detail_returnTransactionId_idx`(`returnTransactionId`),
    INDEX `return_detail_transactionDetailId_idx`(`transactionDetailId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_pengajuan_return` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `keterangan` VARCHAR(100) NOT NULL,
    `authorId` INTEGER NOT NULL,
    `returnTransactionId` INTEGER NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `riwayat_pengajuan_return_id_key`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_opname` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kodeReferensi` VARCHAR(191) NOT NULL,
    `tanggalOpname` DATETIME(3) NOT NULL,
    `keterangan` VARCHAR(300) NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'DRAFT',
    `adminOpnameId` INTEGER NOT NULL,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `alasanReject` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `stock_opname_kodeReferensi_key`(`kodeReferensi`),
    INDEX `stock_opname_status_idx`(`status`),
    INDEX `stock_opname_tanggalOpname_idx`(`tanggalOpname`),
    INDEX `stock_opname_adminOpnameId_idx`(`adminOpnameId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_opname_detail` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stockOpnameId` INTEGER NOT NULL,
    `produkId` INTEGER NOT NULL,
    `stokSistem` INTEGER NOT NULL,
    `stokFisik` INTEGER NULL,
    `selisih` INTEGER NULL,
    `status` ENUM('BELUM_DI_HITUNG', 'SESUAI', 'SELISIH', 'SUDAH_DISESUAIKAN') NOT NULL DEFAULT 'BELUM_DI_HITUNG',
    `jenisPenyesuaian` ENUM('MASUK_KERUGIAN', 'TIDAK_MASUK_KERUGIAN') NULL,
    `hargaModalSatuan` DECIMAL(15, 2) NULL,
    `totalKerugian` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `keteranganPenyesuaian` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `stock_opname_detail_stockOpnameId_idx`(`stockOpnameId`),
    INDEX `stock_opname_detail_produkId_idx`(`produkId`),
    UNIQUE INDEX `stock_opname_detail_stockOpnameId_produkId_key`(`stockOpnameId`, `produkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `riwayat_stock_opname` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stockOpnameId` INTEGER NOT NULL,
    `authorId` INTEGER NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED') NOT NULL,
    `keterangan` VARCHAR(300) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `riwayat_stock_opname_stockOpnameId_idx`(`stockOpnameId`),
    INDEX `riwayat_stock_opname_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `produk` ADD CONSTRAINT `produk_kategoriId_fkey` FOREIGN KEY (`kategoriId`) REFERENCES `kategori_produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_masuk` ADD CONSTRAINT `barang_masuk_ownerAuthorId_fkey` FOREIGN KEY (`ownerAuthorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_masuk` ADD CONSTRAINT `detail_barang_masuk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_jenisKeluarId_fkey` FOREIGN KEY (`jenisKeluarId`) REFERENCES `jenis_keluar`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `barang_keluar` ADD CONSTRAINT `barang_keluar_ownerAuthorId_fkey` FOREIGN KEY (`ownerAuthorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `detail_barang_keluar` ADD CONSTRAINT `detail_barang_keluar_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_produk` ADD CONSTRAINT `notifikasi_produk_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_tempo` ADD CONSTRAINT `notifikasi_tempo_tempoId_fkey` FOREIGN KEY (`tempoId`) REFERENCES `tempos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifikasi_tempo` ADD CONSTRAINT `notifikasi_tempo_installmentId_fkey` FOREIGN KEY (`installmentId`) REFERENCES `tempo_installments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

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

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_barangMasukId_fkey` FOREIGN KEY (`barangMasukId`) REFERENCES `barang_masuk`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifkasi_pengajuan_barang` ADD CONSTRAINT `notifkasi_pengajuan_barang_barangKeluarId_fkey` FOREIGN KEY (`barangKeluarId`) REFERENCES `barang_keluar`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_transaction` ADD CONSTRAINT `return_transaction_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_returnTransactionId_fkey` FOREIGN KEY (`returnTransactionId`) REFERENCES `return_transaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `return_detail` ADD CONSTRAINT `return_detail_transactionDetailId_fkey` FOREIGN KEY (`transactionDetailId`) REFERENCES `transaction_details`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_return` ADD CONSTRAINT `riwayat_pengajuan_return_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_pengajuan_return` ADD CONSTRAINT `riwayat_pengajuan_return_returnTransactionId_fkey` FOREIGN KEY (`returnTransactionId`) REFERENCES `return_transaction`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname` ADD CONSTRAINT `stock_opname_adminOpnameId_fkey` FOREIGN KEY (`adminOpnameId`) REFERENCES `pengguna_internal`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname` ADD CONSTRAINT `stock_opname_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `pengguna_internal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname_detail` ADD CONSTRAINT `stock_opname_detail_stockOpnameId_fkey` FOREIGN KEY (`stockOpnameId`) REFERENCES `stock_opname`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_opname_detail` ADD CONSTRAINT `stock_opname_detail_produkId_fkey` FOREIGN KEY (`produkId`) REFERENCES `produk`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_stock_opname` ADD CONSTRAINT `riwayat_stock_opname_stockOpnameId_fkey` FOREIGN KEY (`stockOpnameId`) REFERENCES `stock_opname`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `riwayat_stock_opname` ADD CONSTRAINT `riwayat_stock_opname_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `pengguna_internal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

