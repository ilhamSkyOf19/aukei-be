"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatistikServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
const helpers_1 = require("../helpers/helpers");
const statistik_model_1 = require("../models/statistik.model");
const utils_1 = require("../utils/utils");
class StatistikServices {
    // statistik
    static async statistik(query) {
        const { startDate, endDate } = query;
        // =========================================================
        // TRANSACTION
        // =========================================================
        const conditional = {
            ...(startDate || endDate
                ? {
                    sortDate: {
                        ...(startDate && { gte: startDate }),
                        ...(endDate && { lte: endDate }),
                    },
                }
                : {}),
            status: {
                in: [
                    constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                    constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                ],
            },
        };
        const result = await prisma_1.default.transaction.findMany({
            where: conditional,
            select: {
                id: true,
                totalItem: true,
                totalBayar: true,
                metodePembayaran: true,
                status: true,
                details: {
                    select: {
                        id: true,
                        produkId: true,
                        quantity: true,
                        hpp: true,
                    },
                },
                tempo: {
                    select: {
                        installments: {
                            select: {
                                tempoPayments: {
                                    select: {
                                        nominal: true,
                                    },
                                },
                            },
                        },
                    },
                },
                transactionPayments: {
                    select: {
                        nominal: true,
                    },
                },
            },
        });
        // =========================================================
        // TRANSACTION IDS
        // =========================================================
        //
        // Transaksi sudah ditentukan berdasarkan sortDate.
        //
        // Retur nantinya dicari berdasarkan transactionId dari
        // transaksi-transaksi ini.
        //
        // Jadi tanggalReturn TIDAK digunakan sebagai filter di sini.
        //
        // =========================================================
        const transactionIds = result.map((item) => item.id);
        // =========================================================
        // RETURN APPROVED
        // =========================================================
        //
        // Hanya retur APPROVED yang memengaruhi statistik.
        //
        // totalRefundAll:
        //   sumber nilai refund aktual.
        //
        // quantityReturn:
        //   sumber jumlah item yang diretur.
        //
        // Retur diambil berdasarkan transactionId karena statistik
        // penjualan menggunakan transaksi sebagai dasar periode.
        //
        // =========================================================
        const resultReturn = transactionIds.length > 0
            ? await prisma_1.default.returnTransaction.findMany({
                where: {
                    status: constant_types_1.RETURN_STATUS.APPROVED,
                    transactionId: {
                        in: transactionIds,
                    },
                },
                select: {
                    id: true,
                    transactionId: true,
                    totalRefundAll: true,
                    details: {
                        select: {
                            transactionDetailId: true,
                            quantityReturn: true,
                        },
                    },
                },
            })
            : [];
        // =========================================================
        // BARANG KELUAR
        // =========================================================
        const resultBarangKeluar = await prisma_1.default.barangKeluar.findMany({
            where: {
                ...(startDate || endDate
                    ? {
                        tanggalKeluar: {
                            ...(startDate && {
                                gte: startDate,
                            }),
                            ...(endDate && {
                                lte: endDate,
                            }),
                        },
                    }
                    : {}),
                status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
            },
            select: {
                totalNilai: true,
                detailBarangKeluars: {
                    select: {
                        jumlahStok: true,
                    },
                },
                jenisKeluar: {
                    select: {
                        nama: true,
                    },
                },
            },
        });
        // =========================================================
        // HELPER PAYMENT
        // =========================================================
        const hitungTransactionPayment = (payments) => {
            let total = 0;
            for (const payment of payments) {
                total += Number(payment.nominal);
            }
            return total;
        };
        const hitungTempoPayment = (tempo) => {
            if (!tempo)
                return 0;
            let total = 0;
            for (const installment of tempo.installments) {
                for (const payment of installment.tempoPayments) {
                    total += Number(payment.nominal);
                }
            }
            return total;
        };
        // =========================================================
        // AGREGASI RETURN
        // =========================================================
        /**
         * Satu transaksi dapat memiliki beberapa ReturnTransaction.
         *
         * Contoh:
         *
         * Transaction ID = 10
         *
         * Return #1:
         * refund = 30.000
         * qty     = 1
         *
         * Return #2:
         * refund = 20.000
         * qty     = 2
         *
         * Hasil:
         *
         * totalRefund = 50.000
         * totalItemReturn = 3
         */
        const returnByTransaction = new Map();
        let totalRefund = 0;
        let totalItemDiretur = 0;
        for (const retur of resultReturn) {
            const refund = Number(retur.totalRefundAll);
            const existing = returnByTransaction.get(retur.transactionId);
            const returnStatistic = existing ?? {
                totalRefund: 0,
                totalItemReturn: 0,
                details: new Map(),
            };
            // -------------------------------------------------------
            // TOTAL REFUND
            // -------------------------------------------------------
            returnStatistic.totalRefund += refund;
            totalRefund += refund;
            // -------------------------------------------------------
            // DETAIL RETURN
            // -------------------------------------------------------
            for (const detail of retur.details) {
                const quantityReturn = detail.quantityReturn;
                returnStatistic.totalItemReturn += quantityReturn;
                totalItemDiretur += quantityReturn;
                returnStatistic.details.set(detail.transactionDetailId, (returnStatistic.details.get(detail.transactionDetailId) ?? 0) +
                    quantityReturn);
            }
            returnByTransaction.set(retur.transactionId, returnStatistic);
        }
        // =========================================================
        // KEUANGAN
        // =========================================================
        let totalKasMasuk = 0;
        // =========================================================
        // TRANSAKSI SELESAI
        // =========================================================
        let totalTransaksiSelesai = 0;
        /**
         * Omzet setelah dikurangi refund aktual.
         */
        let totalOmzetSelesai = 0;
        /**
         * HPP setelah disesuaikan dengan quantity retur.
         */
        let totalModalSelesai = 0;
        /**
         * Item terjual setelah dikurangi item retur.
         */
        let totalItemTerjual = 0;
        const produkIdsSelesaiSet = new Set();
        // =========================================================
        // BOOKING
        // =========================================================
        let totalBookingAktif = 0;
        let totalPotensiOmzetBooking = 0;
        let totalDpBooking = 0;
        let totalSisaTagihanBooking = 0;
        let totalItemBooking = 0;
        const produkIdsBookingSet = new Set();
        // =========================================================
        // PIUTANG
        // =========================================================
        let totalPiutang = 0;
        // =========================================================
        // SINGLE PASS TRANSACTION
        // =========================================================
        for (const trx of result) {
            const totalBayar = Number(trx.totalBayar);
            // =======================================================
            // PAYMENT TRANSACTION
            // =======================================================
            const transactionPaymentSum = hitungTransactionPayment(trx.transactionPayments);
            // =======================================================
            // PAYMENT TEMPO
            // =======================================================
            const tempoPaymentSum = hitungTempoPayment(trx.tempo);
            // =======================================================
            // TOTAL PAYMENT
            // =======================================================
            const totalPembayaran = transactionPaymentSum + tempoPaymentSum;
            // =======================================================
            // KAS MASUK KOTOR
            // =======================================================
            totalKasMasuk += totalPembayaran;
            // =======================================================
            // COMPLETED
            // =======================================================
            if (trx.status === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED) {
                totalTransaksiSelesai += 1;
                // -----------------------------------------------------
                // RETURN TRANSAKSI
                // -----------------------------------------------------
                const retur = returnByTransaction.get(trx.id);
                const totalRefundRetur = retur?.totalRefund ?? 0;
                const totalItemReturn = retur?.totalItemReturn ?? 0;
                // -----------------------------------------------------
                // OMZET BERSIH
                // -----------------------------------------------------
                //
                // totalBayar
                // -
                // totalRefundAll
                //
                // totalRefundAll adalah refund aktual setelah
                // kebijakan refund/custom refund.
                //
                // -----------------------------------------------------
                const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);
                totalOmzetSelesai += omzetNet;
                // -----------------------------------------------------
                // ITEM TERJUAL BERSIH
                // -----------------------------------------------------
                //
                // Contoh:
                //
                // terjual = 5
                // retur   = 1
                //
                // hasil = 4
                //
                // -----------------------------------------------------
                const totalItemNet = Math.max(trx.totalItem - totalItemReturn, 0);
                totalItemTerjual += totalItemNet;
                // -----------------------------------------------------
                // DETAIL TRANSAKSI
                // -----------------------------------------------------
                for (const detail of trx.details) {
                    // ---------------------------------------------------
                    // QUANTITY RETURN DETAIL
                    // ---------------------------------------------------
                    const quantityReturn = retur?.details.get(detail.id) ?? 0;
                    // ---------------------------------------------------
                    // QUANTITY NET
                    // ---------------------------------------------------
                    const quantityNet = Math.max(detail.quantity - quantityReturn, 0);
                    // ---------------------------------------------------
                    // PRODUK TERJUAL
                    // ---------------------------------------------------
                    //
                    // Jika seluruh quantity produk diretur:
                    //
                    // quantity = 5
                    // return   = 5
                    // net      = 0
                    //
                    // maka produk tidak dihitung sebagai produk terjual.
                    //
                    // ---------------------------------------------------
                    if (quantityNet > 0) {
                        produkIdsSelesaiSet.add(detail.produkId);
                    }
                    // ---------------------------------------------------
                    // HPP NET
                    // ---------------------------------------------------
                    //
                    // detail.hpp merupakan HPP historis seluruh quantity
                    // transaksi dan tidak berubah ketika terjadi retur.
                    //
                    // Karena retur tidak mengubah database hpp,
                    // statistik perlu menyesuaikan HPP berdasarkan
                    // quantity yang masih terjual.
                    //
                    // Rumus:
                    //
                    // HPP net =
                    // (HPP total × quantity net) / quantity transaksi
                    //
                    // Contoh:
                    //
                    // quantity = 3
                    // hpp      = 30.000
                    // return   = 1
                    //
                    // quantity net = 2
                    //
                    // HPP net =
                    // (30.000 × 2) / 3
                    // = 20.000
                    //
                    // ---------------------------------------------------
                    const hpp = Number(detail.hpp ?? 0);
                    const hppNet = detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;
                    totalModalSelesai += hppNet;
                }
            }
            // =======================================================
            // BOOKING
            // =======================================================
            else if (trx.status === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING) {
                totalBookingAktif += 1;
                totalPotensiOmzetBooking += totalBayar;
                totalDpBooking += transactionPaymentSum;
                totalSisaTagihanBooking += Math.max(totalBayar - transactionPaymentSum, 0);
                totalItemBooking += trx.totalItem;
                for (const detail of trx.details) {
                    produkIdsBookingSet.add(detail.produkId);
                }
            }
            // =======================================================
            // PIUTANG TEMPO
            // =======================================================
            if (trx.metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO) {
                const retur = returnByTransaction.get(trx.id);
                const totalRefundRetur = retur?.totalRefund ?? 0;
                // -----------------------------------------------------
                // TAGIHAN BERSIH
                // -----------------------------------------------------
                //
                // Total transaksi
                // -
                // refund aktual
                //
                // -----------------------------------------------------
                const totalTagihanBersih = Math.max(totalBayar - totalRefundRetur, 0);
                // -----------------------------------------------------
                // PIUTANG
                // -----------------------------------------------------
                //
                // Tagihan bersih
                // -
                // pembayaran yang sudah diterima
                //
                // -----------------------------------------------------
                totalPiutang += Math.max(totalTagihanBersih - totalPembayaran, 0);
            }
        }
        // =========================================================
        // PRODUK
        // =========================================================
        const totalProdukTerjual = produkIdsSelesaiSet.size;
        const totalProdukBooking = produkIdsBookingSet.size;
        // =========================================================
        // RATA-RATA TRANSAKSI
        // =========================================================
        const rataRataTransaksiSelesai = totalTransaksiSelesai > 0 ? totalOmzetSelesai / totalTransaksiSelesai : 0;
        // =========================================================
        // KAS MASUK BERSIH
        // =========================================================
        //
        // Payment masuk
        // -
        // refund aktual
        //
        // =========================================================
        const totalKasMasukBersih = totalKasMasuk - totalRefund;
        // =========================================================
        // BARANG KELUAR
        // =========================================================
        let totalKerugian = 0;
        let totalBarangRusak = 0;
        let totalBarangHilang = 0;
        for (const barang of resultBarangKeluar) {
            totalKerugian += Number(barang.totalNilai);
            const namaJenis = barang.jenisKeluar.nama.toLowerCase();
            if (namaJenis === "rusak") {
                totalBarangRusak += barang.detailBarangKeluars.reduce((prev, curr) => {
                    return prev + curr.jumlahStok;
                }, 0);
            }
            else if (namaJenis === "hilang") {
                totalBarangHilang += barang.detailBarangKeluars.reduce((prev, curr) => {
                    return prev + curr.jumlahStok;
                }, 0);
            }
        }
        // =========================================================
        // LABA BERSIH
        // =========================================================
        //
        // Kita TIDAK lagi menggunakan:
        //
        // detail.laba - totalRefund
        //
        // karena detail.laba adalah nilai historis yang tidak
        // berubah ketika terjadi retur.
        //
        // Sekarang laba dihitung ulang berdasarkan nilai bersih:
        //
        // omzet bersih
        // -
        // HPP bersih
        // =
        // laba kotor bersih
        //
        // kemudian:
        //
        // laba kotor bersih
        // -
        // kerugian barang
        // =
        // laba bersih
        //
        // =========================================================
        const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;
        const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;
        console.log({
            totalOmzetSelesai,
            totalModalSelesai,
            totalKerugian,
            totalLabaKotorSelesai,
            totalLabaSelesai,
        });
        // =========================================================
        // RESPONSE
        // =========================================================
        return {
            totalKasMasuk: totalKasMasukBersih,
            totalTransaksiSelesai,
            totalOmzetSelesai,
            rataRataTransaksiSelesai,
            totalModalSelesai,
            totalLabaSelesai,
            totalPiutang,
            totalProdukTerjual,
            totalItemTerjual,
            totalBookingAktif,
            totalPotensiOmzetBooking,
            totalDpBooking,
            totalSisaTagihanBooking,
            totalProdukBooking,
            totalItemBooking,
            totalKerugian,
            totalBarangRusak,
            totalBarangHilang,
            totalRefund,
            totalItemDiretur,
        };
    }
    static async ringkasanStatistikTransaction(query) {
        const { startDate, endDate, metodePembayaran, statusTempo, statusTransaction, } = query;
        // =========================================================
        // FILTER TRANSACTION
        // =========================================================
        const andConditions = [];
        // ---------------------------------------------------------
        // STATUS TEMPO
        // ---------------------------------------------------------
        if (statusTempo) {
            andConditions.push({
                tempo: {
                    status: statusTempo,
                },
            });
        }
        // ---------------------------------------------------------
        // METODE PEMBAYARAN
        // ---------------------------------------------------------
        if (metodePembayaran) {
            andConditions.push({
                metodePembayaran,
            });
        }
        // ---------------------------------------------------------
        // STATUS TRANSACTION
        // ---------------------------------------------------------
        if (statusTransaction) {
            andConditions.push({
                status: statusTransaction,
            });
        }
        // ---------------------------------------------------------
        // FILTER TANGGAL
        // ---------------------------------------------------------
        if (startDate || endDate) {
            const dateCondition = {
                ...(startDate && {
                    gte: startDate,
                }),
                ...(endDate && {
                    lte: endDate,
                }),
            };
            if (statusTransaction === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING) {
                // Booking menggunakan createdAt
                andConditions.push({
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                    createdAt: dateCondition,
                });
            }
            else if (statusTransaction) {
                // COMPLETED / CANCELLED / dll
                andConditions.push({
                    completedAt: dateCondition,
                });
            }
            else {
                // Semua status
                andConditions.push({
                    OR: [
                        {
                            status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                            createdAt: dateCondition,
                        },
                        {
                            status: {
                                not: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                            },
                            completedAt: dateCondition,
                        },
                    ],
                });
            }
        }
        const conditional = {
            AND: andConditions,
        };
        // =========================================================
        // TRANSACTION
        // =========================================================
        const result = await prisma_1.default.transaction.findMany({
            where: conditional,
            select: {
                id: true,
                nomorTransaksi: true,
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                    },
                },
                completedAt: true,
                totalItem: true,
                totalBayar: true,
                diBayar: true,
                kembalian: true,
                metodePembayaran: true,
                status: true,
                details: {
                    select: {
                        id: true,
                        produkId: true,
                        quantity: true,
                        hpp: true,
                        subtotal: true,
                    },
                },
                tempo: {
                    select: {
                        status: true,
                    },
                },
            },
        });
        // =========================================================
        // RETURN APPROVED
        // =========================================================
        //
        // Transaksi sudah difilter terlebih dahulu berdasarkan
        // parameter statistik.
        //
        // Setelah itu kita mengambil semua retur APPROVED yang
        // berhubungan dengan transaksi tersebut.
        //
        // TIDAK menggunakan tanggalReturn.
        //
        // =========================================================
        const transactionIds = result.map((transaction) => transaction.id);
        const resultReturn = transactionIds.length > 0
            ? await prisma_1.default.returnTransaction.findMany({
                where: {
                    status: constant_types_1.RETURN_STATUS.APPROVED,
                    transactionId: {
                        in: transactionIds,
                    },
                },
                select: {
                    transactionId: true,
                    totalRefundAll: true,
                    details: {
                        select: {
                            transactionDetailId: true,
                            quantityReturn: true,
                        },
                    },
                },
            })
            : [];
        const returnByTransaction = new Map();
        for (const retur of resultReturn) {
            const existing = returnByTransaction.get(retur.transactionId);
            const statistic = existing ?? {
                totalRefund: 0,
                totalItemReturn: 0,
                details: new Map(),
            };
            // -------------------------------------------------------
            // TOTAL REFUND
            // -------------------------------------------------------
            statistic.totalRefund += Number(retur.totalRefundAll);
            // -------------------------------------------------------
            // DETAIL RETURN
            // -------------------------------------------------------
            for (const detail of retur.details) {
                statistic.totalItemReturn += detail.quantityReturn;
                statistic.details.set(detail.transactionDetailId, (statistic.details.get(detail.transactionDetailId) ?? 0) +
                    detail.quantityReturn);
            }
            returnByTransaction.set(retur.transactionId, statistic);
        }
        // =========================================================
        // TOTAL TRANSAKSI
        // =========================================================
        const totalTransaksi = result.length;
        // =========================================================
        // STATISTIK
        // =========================================================
        let totalUangDiterima = 0;
        let totalUangKembalian = 0;
        let totalKasMasuk = 0;
        let totalOmzet = 0;
        let totalModal = 0;
        let totalPiutangTempo = 0;
        let totalNilaiBooking = 0;
        let totalBookingTerbayar = 0;
        let totalTransaksiBooking = 0;
        let totalItemTerjual = 0;
        const produkIds = new Set();
        // =========================================================
        // SINGLE PASS
        // =========================================================
        for (const transaction of result) {
            const totalBayar = Number(transaction.totalBayar);
            const diBayar = Number(transaction.diBayar);
            const kembalian = Number(transaction.kembalian);
            const kasMasuk = Math.max(diBayar - kembalian, 0);
            // =======================================================
            // RETURN
            // =======================================================
            const retur = returnByTransaction.get(transaction.id);
            /**
             * Hanya COMPLETED yang terkena dampak retur.
             *
             * Booking tidak dikurangi karena belum merupakan
             * transaksi penjualan selesai.
             */
            const totalRefundRetur = transaction.status === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                ? (retur?.totalRefund ?? 0)
                : 0;
            const totalItemReturn = transaction.status === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                ? (retur?.totalItemReturn ?? 0)
                : 0;
            // =======================================================
            // KEUANGAN
            // =======================================================
            totalUangDiterima += diBayar;
            totalUangKembalian += kembalian;
            totalKasMasuk += kasMasuk;
            // =======================================================
            // COMPLETED
            // =======================================================
            if (transaction.status === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED) {
                // -----------------------------------------------------
                // OMZET
                // -----------------------------------------------------
                //
                // Omzet transaksi dikurangi refund aktual.
                //
                // totalRefundAll adalah sumber nominal refund.
                //
                const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);
                totalOmzet += omzetNet;
                // -----------------------------------------------------
                // ITEM TERJUAL
                // -----------------------------------------------------
                const totalItemNet = Math.max(transaction.totalItem - totalItemReturn, 0);
                totalItemTerjual += totalItemNet;
                // -----------------------------------------------------
                // DETAIL
                // -----------------------------------------------------
                for (const detail of transaction.details) {
                    const quantityReturn = retur?.details.get(detail.id) ?? 0;
                    const quantityNet = Math.max(detail.quantity - quantityReturn, 0);
                    // ---------------------------------------------------
                    // PRODUK TERJUAL
                    // ---------------------------------------------------
                    if (quantityNet > 0) {
                        produkIds.add(detail.produkId);
                    }
                    // ---------------------------------------------------
                    // HPP NET
                    // ---------------------------------------------------
                    //
                    // HPP database adalah HPP historis seluruh quantity.
                    //
                    // Retur tidak mengubah nilai hpp di database.
                    //
                    // Maka HPP statistik disesuaikan dengan quantity net.
                    //
                    // ---------------------------------------------------
                    const hpp = Number(detail.hpp ?? 0);
                    const hppNet = detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;
                    totalModal += hppNet;
                }
            }
            // =======================================================
            // BOOKING
            // =======================================================
            if (transaction.status === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING) {
                totalTransaksiBooking++;
                totalNilaiBooking += totalBayar;
                totalBookingTerbayar += kasMasuk;
                totalItemTerjual += 0;
            }
            // =======================================================
            // PIUTANG TEMPO
            // =======================================================
            if (transaction.metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO &&
                (transaction.tempo?.status === constant_types_1.TEMPO_STATUS_TYPE.UNPAID ||
                    transaction.tempo?.status === constant_types_1.TEMPO_STATUS_TYPE.OVERDUE ||
                    transaction.tempo?.status === constant_types_1.TEMPO_STATUS_TYPE.PARTIAL)) {
                const totalTagihanBersih = Math.max(totalBayar - totalRefundRetur, 0);
                totalPiutangTempo += Math.max(totalTagihanBersih - kasMasuk, 0);
            }
        }
        // =========================================================
        // PRODUK
        // =========================================================
        const totalProdukTerjual = produkIds.size;
        // =========================================================
        // BOOKING BELUM TERBAYAR
        // =========================================================
        const totalBookingBelumTerbayar = Math.max(totalNilaiBooking - totalBookingTerbayar, 0);
        // =========================================================
        // RATA-RATA TRANSAKSI
        // =========================================================
        const totalRataRataTransaksi = totalTransaksi > 0 ? totalOmzet / totalTransaksi : 0;
        // =========================================================
        // PIUTANG KAS MASUK
        // =========================================================
        //
        // Omzet bersih
        // -
        // kas masuk
        //
        // =========================================================
        const totalPiutangKasMasuk = Math.max(totalOmzet - totalKasMasuk, 0);
        // =========================================================
        // RESPONSE
        // =========================================================
        return {
            totalTransaksi,
            totalOmzet,
            totalModal,
            /**
             * Laba tidak lagi mengambil detail.laba.
             *
             * Karena HPP sudah disesuaikan dengan retur,
             * laba harus dihitung dari:
             *
             * omzet bersih - HPP bersih
             */
            totalLaba: totalOmzet - totalModal,
            totalUangDiterima,
            totalUangKembalian,
            /**
             * Kas masuk transaksi masih merupakan kas yang
             * diterima berdasarkan diBayar - kembalian.
             *
             * Jika nanti ingin menyamakan 100% dengan statistik
             * global, bagian ini sebaiknya menggunakan
             * TransactionPayment + TempoPayment.
             */
            totalKasMasuk,
            totalPiutangTempo: metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO || !metodePembayaran
                ? totalPiutangTempo
                : undefined,
            totalPiutangKasMasuk,
            totalProdukTerjual,
            totalItemTerjual,
            totalRataRataTransaksi,
            totalBookingBelumTerbayar,
            totalBookingTerbayar,
            totalNilaiBooking,
            totalTransaksiBooking,
        };
    }
    // chart omzet
    static async chartOmzet(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            // =====================================================
            // TRANSACTION
            // =====================================================
            const transactions = await prisma_1.default.transaction.findMany({
                where: {
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                    completedAt: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                select: {
                    id: true,
                    totalBayar: true,
                },
            });
            // =====================================================
            // RETURN APPROVED
            // =====================================================
            const transactionIds = transactions.map((transaction) => transaction.id);
            const returns = transactionIds.length > 0
                ? await prisma_1.default.returnTransaction.findMany({
                    where: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                        transactionId: {
                            in: transactionIds,
                        },
                    },
                    select: {
                        transactionId: true,
                        totalRefundAll: true,
                    },
                })
                : [];
            // =====================================================
            // TOTAL REFUND PER TRANSACTION
            // =====================================================
            const refundByTransaction = new Map();
            for (const retur of returns) {
                refundByTransaction.set(retur.transactionId, (refundByTransaction.get(retur.transactionId) ?? 0) +
                    Number(retur.totalRefundAll));
            }
            // =====================================================
            // TOTAL OMZET
            // =====================================================
            const totalOmzet = transactions.reduce((total, transaction) => {
                const totalRefund = refundByTransaction.get(transaction.id) ?? 0;
                const omzetNet = Math.max(Number(transaction.totalBayar) - totalRefund, 0);
                return total + omzetNet;
            }, 0);
            return {
                date: period.date,
                value: totalOmzet,
            };
        }));
        return result;
    }
    // chart kas masuk (updated)
    static async chartKasMasuk(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            // =====================================================
            // TRANSACTION
            // =====================================================
            const transactions = await prisma_1.default.transaction.findMany({
                where: {
                    status: {
                        in: [
                            constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                            constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                        ],
                    },
                    sortDate: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                select: {
                    id: true,
                    // Payment transaksi langsung
                    transactionPayments: {
                        select: {
                            nominal: true,
                        },
                    },
                    // Payment tempo
                    tempo: {
                        select: {
                            installments: {
                                select: {
                                    tempoPayments: {
                                        select: {
                                            nominal: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
            // =====================================================
            // RETURN APPROVED
            // =====================================================
            //
            // Retur dicari berdasarkan transactionId.
            //
            // Tidak menggunakan tanggalReturn karena periode chart
            // mengikuti periode transaksi.
            //
            // Hanya retur APPROVED yang memengaruhi kas.
            //
            // =====================================================
            const transactionIds = transactions.map((transaction) => transaction.id);
            const returns = transactionIds.length > 0
                ? await prisma_1.default.returnTransaction.findMany({
                    where: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                        transactionId: {
                            in: transactionIds,
                        },
                    },
                    select: {
                        transactionId: true,
                        totalRefundAll: true,
                    },
                })
                : [];
            // =====================================================
            // TOTAL REFUND PER TRANSACTION
            // =====================================================
            //
            // Satu transaksi bisa mempunyai beberapa retur.
            //
            // Contoh:
            //
            // return #1 = 50.000
            // return #2 = 25.000
            //
            // total refund = 75.000
            //
            // =====================================================
            const refundByTransaction = new Map();
            for (const retur of returns) {
                const currentRefund = refundByTransaction.get(retur.transactionId) ?? 0;
                refundByTransaction.set(retur.transactionId, currentRefund + Number(retur.totalRefundAll));
            }
            // =====================================================
            // HITUNG KAS MASUK
            // =====================================================
            const totalKasMasuk = transactions.reduce((total, transaction) => {
                // -------------------------------------------------
                // TRANSACTION PAYMENT
                // -------------------------------------------------
                const totalTransactionPayment = transaction.transactionPayments.reduce((paymentTotal, payment) => paymentTotal + Number(payment.nominal), 0);
                // -------------------------------------------------
                // TEMPO PAYMENT
                // -------------------------------------------------
                const totalTempoPayment = transaction.tempo?.installments.reduce((installmentTotal, installment) => installmentTotal +
                    installment.tempoPayments.reduce((paymentTotal, payment) => paymentTotal + Number(payment.nominal), 0), 0) ?? 0;
                // -------------------------------------------------
                // TOTAL UANG YANG MASUK
                // -------------------------------------------------
                const totalPembayaran = totalTransactionPayment + totalTempoPayment;
                // -------------------------------------------------
                // REFUND
                // -------------------------------------------------
                const totalRefund = refundByTransaction.get(transaction.id) ?? 0;
                // -------------------------------------------------
                // KAS MASUK BERSIH
                // -------------------------------------------------
                //
                // Payment customer
                // -
                // refund aktual
                //
                // totalRefundAll digunakan karena ini adalah
                // nominal refund aktual setelah kebijakan refund.
                //
                // -------------------------------------------------
                const kasMasukBersih = Math.max(totalPembayaran - totalRefund, 0);
                return total + kasMasukBersih;
            }, 0);
            return {
                date: period.date,
                value: totalKasMasuk,
            };
        }));
        return result;
    }
    // (check)
    static async chartKerugian(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            const total = await prisma_1.default.barangKeluar.aggregate({
                where: {
                    status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
                    createdAt: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                _sum: {
                    totalNilai: true,
                },
            });
            return {
                date: period.date,
                value: Number(total._sum.totalNilai ?? 0),
            };
        }));
        return result;
    }
    // chart modal (check)
    static async chartModal(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            // =========================================================
            // TRANSAKSI COMPLETED
            // =========================================================
            const transactions = await prisma_1.default.transaction.findMany({
                where: {
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                    sortDate: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                select: {
                    id: true,
                    details: {
                        select: {
                            id: true,
                            quantity: true,
                            hpp: true,
                        },
                    },
                },
            });
            const transactionIds = transactions.map((transaction) => transaction.id);
            // =========================================================
            // RETURN
            // =========================================================
            const returns = transactionIds.length > 0
                ? await prisma_1.default.returnTransaction.findMany({
                    where: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                        transactionId: {
                            in: transactionIds,
                        },
                    },
                    select: {
                        transactionId: true,
                        details: {
                            select: {
                                transactionDetailId: true,
                                quantityReturn: true,
                            },
                        },
                    },
                })
                : [];
            // =========================================================
            // MAP RETURN
            // =========================================================
            const returnByTransaction = new Map();
            for (const retur of returns) {
                const detailMap = returnByTransaction.get(retur.transactionId) ??
                    new Map();
                for (const detail of retur.details) {
                    detailMap.set(detail.transactionDetailId, (detailMap.get(detail.transactionDetailId) ?? 0) +
                        detail.quantityReturn);
                }
                returnByTransaction.set(retur.transactionId, detailMap);
            }
            // =========================================================
            // HITUNG HPP NET
            // =========================================================
            let totalModal = 0;
            for (const transaction of transactions) {
                const returnDetails = returnByTransaction.get(transaction.id);
                for (const detail of transaction.details) {
                    const quantityReturn = returnDetails?.get(detail.id) ?? 0;
                    const quantityNet = Math.max(detail.quantity - quantityReturn, 0);
                    const hpp = Number(detail.hpp ?? 0);
                    const hppNet = detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;
                    totalModal += hppNet;
                }
            }
            return {
                date: period.date,
                value: totalModal,
            };
        }));
        return result;
    }
    // chart laba (updated)
    static async chartLaba(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            // =========================================================
            // TRANSAKSI COMPLETED
            // =========================================================
            const transactions = await prisma_1.default.transaction.findMany({
                where: {
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                    sortDate: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                select: {
                    id: true,
                    totalBayar: true,
                    details: {
                        select: {
                            id: true,
                            quantity: true,
                            hpp: true,
                        },
                    },
                },
            });
            const transactionIds = transactions.map((item) => item.id);
            // =========================================================
            // RETURN
            // =========================================================
            const returns = transactionIds.length > 0
                ? await prisma_1.default.returnTransaction.findMany({
                    where: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                        transactionId: {
                            in: transactionIds,
                        },
                    },
                    select: {
                        transactionId: true,
                        totalRefundAll: true,
                        details: {
                            select: {
                                transactionDetailId: true,
                                quantityReturn: true,
                            },
                        },
                    },
                })
                : [];
            // =========================================================
            // AGREGASI RETURN
            // =========================================================
            const returnByTransaction = new Map();
            for (const retur of returns) {
                const existing = returnByTransaction.get(retur.transactionId);
                const returnStatistic = existing ?? {
                    totalRefund: 0,
                    details: new Map(),
                };
                // Refund
                returnStatistic.totalRefund += Number(retur.totalRefundAll);
                // Quantity return
                for (const detail of retur.details) {
                    returnStatistic.details.set(detail.transactionDetailId, (returnStatistic.details.get(detail.transactionDetailId) ?? 0) +
                        detail.quantityReturn);
                }
                returnByTransaction.set(retur.transactionId, returnStatistic);
            }
            // =========================================================
            // HITUNG OMZET & MODAL NET
            // =========================================================
            let totalOmzetSelesai = 0;
            let totalModalSelesai = 0;
            for (const trx of transactions) {
                const totalBayar = Number(trx.totalBayar);
                const retur = returnByTransaction.get(trx.id);
                const totalRefundRetur = retur?.totalRefund ?? 0;
                // =======================================================
                // OMZET NET
                // =======================================================
                const omzetNet = Math.max(totalBayar - totalRefundRetur, 0);
                totalOmzetSelesai += omzetNet;
                // =======================================================
                // HPP NET
                // =======================================================
                for (const detail of trx.details) {
                    const quantityReturn = retur?.details.get(detail.id) ?? 0;
                    const quantityNet = Math.max(detail.quantity - quantityReturn, 0);
                    const hpp = Number(detail.hpp ?? 0);
                    const hppNet = detail.quantity > 0 ? (hpp * quantityNet) / detail.quantity : 0;
                    totalModalSelesai += hppNet;
                }
            }
            // =========================================================
            // BARANG KELUAR / KERUGIAN
            // =========================================================
            const resultBarangKeluar = await prisma_1.default.barangKeluar.aggregate({
                _sum: {
                    totalNilai: true,
                },
                where: {
                    status: constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
                    tanggalKeluar: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
            });
            const totalKerugian = Number(resultBarangKeluar._sum.totalNilai ?? 0);
            // =========================================================
            // LABA
            // =========================================================
            const totalLabaKotorSelesai = totalOmzetSelesai - totalModalSelesai;
            const totalLabaSelesai = totalLabaKotorSelesai - totalKerugian;
            return {
                date: period.date,
                value: totalLabaSelesai,
            };
        }));
        return result;
    }
    // chart produk
    static async chartProduk(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            const result = await prisma_1.default.transactionDetail.findMany({
                where: {
                    transaction: {
                        status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                        completedAt: {
                            gte: period.startDate,
                            lte: period.endDate,
                        },
                    },
                },
            });
            const produkUniqe = [...new Set(result.map((item) => item.produkId))];
            return {
                date: period.date,
                value: produkUniqe.length,
            };
        }));
        return result;
    }
    // chart barang rusak
    static async chartBarangRusak(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            const barangKeluar = await prisma_1.default.barangKeluar.findMany({
                where: {
                    createdAt: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                    jenisKeluar: {
                        nama: {
                            equals: "rusak",
                        },
                    },
                },
                select: {
                    detailBarangKeluars: {
                        select: {
                            jumlahStok: true,
                        },
                    },
                },
            });
            const total = barangKeluar.reduce((total, barang) => {
                return (total +
                    barang.detailBarangKeluars.reduce((subtotal, detail) => subtotal + detail.jumlahStok, 0));
            }, 0);
            return {
                date: period.date,
                value: total,
            };
        }));
        return result;
    }
    // chart barang hilang
    static async chartBarangHilang(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            const barangKeluar = await prisma_1.default.barangKeluar.findMany({
                where: {
                    createdAt: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                    jenisKeluar: {
                        nama: {
                            equals: "hilang",
                        },
                    },
                },
                select: {
                    detailBarangKeluars: {
                        select: {
                            jumlahStok: true,
                        },
                    },
                },
            });
            const total = barangKeluar.reduce((total, barang) => {
                return (total +
                    barang.detailBarangKeluars.reduce((subtotal, detail) => subtotal + detail.jumlahStok, 0));
            }, 0);
            return {
                date: period.date,
                value: total,
            };
        }));
        return result;
    }
    // chart item
    static async chartItem(startDate, endDate) {
        const periods = (0, helpers_1.getChartPeriods)(startDate, endDate);
        const result = await Promise.all(periods.map(async (period) => {
            // =========================================================
            // TRANSAKSI COMPLETED
            // =========================================================
            const transactions = await prisma_1.default.transaction.findMany({
                where: {
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                    sortDate: {
                        gte: period.startDate,
                        lte: period.endDate,
                    },
                },
                select: {
                    id: true,
                    totalItem: true,
                },
            });
            const transactionIds = transactions.map((transaction) => transaction.id);
            // =========================================================
            // RETURN
            // =========================================================
            const returns = transactionIds.length > 0
                ? await prisma_1.default.returnTransaction.findMany({
                    where: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                        transactionId: {
                            in: transactionIds,
                        },
                    },
                    select: {
                        transactionId: true,
                        details: {
                            select: {
                                quantityReturn: true,
                            },
                        },
                    },
                })
                : [];
            // =========================================================
            // HITUNG TOTAL ITEM RETURN
            // =========================================================
            const returnByTransaction = new Map();
            for (const retur of returns) {
                const totalItemReturn = retur.details.reduce((total, detail) => total + detail.quantityReturn, 0);
                returnByTransaction.set(retur.transactionId, (returnByTransaction.get(retur.transactionId) ?? 0) +
                    totalItemReturn);
            }
            // =========================================================
            // HITUNG ITEM NET
            // =========================================================
            let totalItem = 0;
            for (const transaction of transactions) {
                const totalItemReturn = returnByTransaction.get(transaction.id) ?? 0;
                const totalItemNet = Math.max(transaction.totalItem - totalItemReturn, 0);
                totalItem += totalItemNet;
            }
            return {
                date: period.date,
                value: totalItem,
            };
        }));
        return result;
    }
    // chart metode pembayaran
    static async chartMetodePembayaran(startDate, endDate) {
        const result = await prisma_1.default.transaction.groupBy({
            by: ["metodePembayaran"],
            where: {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                completedAt: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            _count: {
                id: true,
            },
        });
        const totalTransaksi = result.reduce((total, item) => total + item._count.id, 0);
        const countMap = new Map(result.map((item) => [item.metodePembayaran, item._count.id]));
        const finalResult = statistik_model_1.PAYMENT_METHODS.map((item) => {
            const value = countMap.get(item) ?? 0;
            return {
                label: item,
                value,
                persentase: totalTransaksi === 0
                    ? 0
                    : Number(((value / totalTransaksi) * 100).toFixed(2)),
            };
        });
        console.log("final", finalResult);
        return finalResult.map((item) => ({
            label: item.label,
            value: item.value,
            persentase: item.persentase,
        }));
    }
    // statistik top pelanggan
    static async statistikTopPelanggan(query, noLimit) {
        const { page = 1, limit = 10, search, startDate, endDate, sortTotalNilaiTransaksi, sortTotalTransaksi, } = query;
        const currentPage = page < 1 ? 1 : page;
        // =========================================================
        // TRANSACTION
        // =========================================================
        const conditional = {
            status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
            ...(startDate || endDate
                ? {
                    completedAt: {
                        ...(startDate && {
                            gte: startDate,
                        }),
                        ...(endDate && {
                            lte: endDate,
                        }),
                    },
                }
                : {}),
            ...(search
                ? {
                    pelanggan: {
                        OR: [
                            {
                                nama: {
                                    contains: search,
                                },
                            },
                            {
                                noWa: {
                                    contains: search,
                                },
                            },
                        ],
                    },
                }
                : {}),
        };
        const transactions = await prisma_1.default.transaction.findMany({
            where: conditional,
            select: {
                id: true,
                pelangganId: true,
                totalBayar: true,
            },
        });
        // =========================================================
        // RETURN APPROVED
        // =========================================================
        const transactionIds = transactions.map((item) => item.id);
        const returns = transactionIds.length > 0
            ? await prisma_1.default.returnTransaction.findMany({
                where: {
                    status: constant_types_1.RETURN_STATUS.APPROVED,
                    transactionId: {
                        in: transactionIds,
                    },
                },
                select: {
                    transactionId: true,
                    totalRefundAll: true,
                },
            })
            : [];
        // =========================================================
        // REFUND PER TRANSACTION
        // =========================================================
        const refundByTransaction = new Map();
        for (const retur of returns) {
            refundByTransaction.set(retur.transactionId, (refundByTransaction.get(retur.transactionId) ?? 0) +
                Number(retur.totalRefundAll));
        }
        // =========================================================
        // AGREGASI PELANGGAN
        // =========================================================
        const pelangganMap = new Map();
        for (const transaction of transactions) {
            if (!transaction.pelangganId) {
                continue;
            }
            const totalRefund = refundByTransaction.get(transaction.id) ?? 0;
            const totalNilaiTransaksi = Math.max(Number(transaction.totalBayar) - totalRefund, 0);
            const existing = pelangganMap.get(transaction.pelangganId);
            if (existing) {
                existing.totalTransaksi += 1;
                existing.totalNilaiTransaksi += totalNilaiTransaksi;
            }
            else {
                pelangganMap.set(transaction.pelangganId, {
                    pelangganId: transaction.pelangganId,
                    totalTransaksi: 1,
                    totalNilaiTransaksi,
                });
            }
        }
        // =========================================================
        // TOTAL DATA
        // =========================================================
        const totalData = pelangganMap.size;
        if (totalData === 0) {
            return null;
        }
        // =========================================================
        // RANKING TRANSAKSI
        // =========================================================
        const rankTransaksiMap = new Map();
        [...pelangganMap.values()]
            .sort((a, b) => b.totalTransaksi - a.totalTransaksi)
            .forEach((item, index) => {
            rankTransaksiMap.set(item.pelangganId, index + 1);
        });
        // =========================================================
        // RANKING NILAI TRANSAKSI
        // =========================================================
        const rankNilaiTransaksiMap = new Map();
        [...pelangganMap.values()]
            .sort((a, b) => b.totalNilaiTransaksi - a.totalNilaiTransaksi)
            .forEach((item, index) => {
            rankNilaiTransaksiMap.set(item.pelangganId, index + 1);
        });
        // =========================================================
        // SORT
        // =========================================================
        const sortedData = [...pelangganMap.values()].sort((a, b) => {
            if (sortTotalTransaksi) {
                return sortTotalTransaksi === "desc"
                    ? b.totalTransaksi - a.totalTransaksi
                    : a.totalTransaksi - b.totalTransaksi;
            }
            if (sortTotalNilaiTransaksi) {
                return sortTotalNilaiTransaksi === "desc"
                    ? b.totalNilaiTransaksi - a.totalNilaiTransaksi
                    : a.totalNilaiTransaksi - b.totalNilaiTransaksi;
            }
            return b.totalTransaksi - a.totalTransaksi;
        });
        // =========================================================
        // PAGINATION
        // =========================================================
        const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);
        const paginatedData = noLimit
            ? sortedData
            : sortedData.slice((currentPage - 1) * limit, currentPage * limit);
        // =========================================================
        // PELANGGAN
        // =========================================================
        const pelanggan = await prisma_1.default.pelanggan.findMany({
            where: {
                id: {
                    in: paginatedData.map((item) => item.pelangganId),
                },
            },
            select: {
                id: true,
                nama: true,
                noWa: true,
                isActive: true,
            },
        });
        const pelangganMapResponse = new Map(pelanggan.map((item) => [item.id, item]));
        // =========================================================
        // RESPONSE
        // =========================================================
        return {
            data: paginatedData.map((item) => {
                const pelanggan = pelangganMapResponse.get(item.pelangganId);
                return {
                    id: item.pelangganId,
                    nama: pelanggan?.nama ?? "-",
                    noWa: pelanggan?.noWa ?? "-",
                    isActive: pelanggan?.isActive ?? false,
                    totalTransaksi: item.totalTransaksi,
                    totalNilaiTransaksi: item.totalNilaiTransaksi,
                    rankTransaksi: rankTransaksiMap.get(item.pelangganId) ?? null,
                    rankNilaiTransaksi: rankNilaiTransaksiMap.get(item.pelangganId) ?? null,
                };
            }),
            meta: {
                totalData,
                totalPage,
                currentPage: noLimit ? 1 : currentPage,
                limit: noLimit ? totalData : limit,
            },
        };
    }
    // statistik top produk
    static async statistikTopProduk(query, noLimit) {
        const { page = 1, limit = 10, search, startDate, endDate, kategori, sortQty, sortOmzet, } = query;
        const currentPage = page < 1 ? 1 : page;
        // =========================================================
        // FILTER TRANSACTION DETAIL
        // =========================================================
        const conditional = {
            transaction: {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                ...(startDate || endDate
                    ? {
                        completedAt: {
                            ...(startDate && {
                                gte: startDate,
                            }),
                            ...(endDate && {
                                lte: endDate,
                            }),
                        },
                    }
                    : {}),
            },
            produk: {
                ...(kategori
                    ? {
                        kategoriId: kategori,
                    }
                    : {}),
                ...(search
                    ? {
                        OR: [
                            {
                                nama: {
                                    contains: search,
                                },
                            },
                            {
                                kode: {
                                    contains: search,
                                },
                            },
                        ],
                    }
                    : {}),
            },
        };
        // =========================================================
        // TRANSACTION DETAIL
        // =========================================================
        const transactionDetails = await prisma_1.default.transactionDetail.findMany({
            where: conditional,
            select: {
                id: true,
                produkId: true,
                quantity: true,
                subtotal: true,
                transaction: {
                    select: {
                        id: true,
                    },
                },
            },
        });
        if (transactionDetails.length === 0) {
            return null;
        }
        // =========================================================
        // TRANSACTION IDS
        // =========================================================
        const transactionIds = [
            ...new Set(transactionDetails.map((item) => item.transaction.id)),
        ];
        // =========================================================
        // RETURN APPROVED
        // =========================================================
        const returns = await prisma_1.default.returnTransaction.findMany({
            where: {
                status: constant_types_1.RETURN_STATUS.APPROVED,
                transactionId: {
                    in: transactionIds,
                },
            },
            select: {
                transactionId: true,
                totalRefundAll: true,
                details: {
                    select: {
                        transactionDetailId: true,
                        quantityReturn: true,
                        totalRefund: true,
                    },
                },
            },
        });
        const returnByTransaction = new Map();
        // =========================================================
        // AGREGASI RETURN
        // =========================================================
        for (const retur of returns) {
            let statistic = returnByTransaction.get(retur.transactionId);
            if (!statistic) {
                statistic = {
                    totalRefund: 0,
                    totalRefundDetailAll: 0,
                    details: new Map(),
                };
                returnByTransaction.set(retur.transactionId, statistic);
            }
            // -------------------------------------------------------
            // TOTAL REFUND
            // -------------------------------------------------------
            statistic.totalRefund += Number(retur.totalRefundAll);
            // -------------------------------------------------------
            // RETURN DETAIL
            // -------------------------------------------------------
            for (const detail of retur.details) {
                const refundDetail = Number(detail.totalRefund);
                statistic.totalRefundDetailAll += refundDetail;
                const existing = statistic.details.get(detail.transactionDetailId);
                if (existing) {
                    existing.quantityReturn += detail.quantityReturn;
                    existing.totalRefundDetail += refundDetail;
                }
                else {
                    statistic.details.set(detail.transactionDetailId, {
                        quantityReturn: detail.quantityReturn,
                        totalRefundDetail: refundDetail,
                    });
                }
            }
        }
        // =========================================================
        // AGREGASI PRODUK
        // =========================================================
        const produkMap = new Map();
        for (const detail of transactionDetails) {
            const retur = returnByTransaction.get(detail.transaction.id);
            // -------------------------------------------------------
            // QUANTITY RETURN
            // -------------------------------------------------------
            const returnDetail = retur?.details.get(detail.id);
            const quantityReturn = returnDetail?.quantityReturn ?? 0;
            // -------------------------------------------------------
            // QUANTITY NET
            // -------------------------------------------------------
            const quantityNet = Math.max(detail.quantity - quantityReturn, 0);
            // -------------------------------------------------------
            // SUBTOTAL
            // -------------------------------------------------------
            const subtotal = Number(detail.subtotal);
            // -------------------------------------------------------
            // ALOKASI REFUND
            // -------------------------------------------------------
            let refundAllocated = 0;
            if (retur && returnDetail && retur.totalRefundDetailAll > 0) {
                refundAllocated =
                    (returnDetail.totalRefundDetail / retur.totalRefundDetailAll) *
                        retur.totalRefund;
            }
            // -------------------------------------------------------
            // OMZET NET
            // -------------------------------------------------------
            const omzetNet = Math.max(subtotal - refundAllocated, 0);
            // -------------------------------------------------------
            // SIMPAN / TAMBAHKAN PRODUK
            // -------------------------------------------------------
            const existing = produkMap.get(detail.produkId);
            if (existing) {
                existing.totalQty += quantityNet;
                existing.totalOmzet += omzetNet;
            }
            else {
                produkMap.set(detail.produkId, {
                    produkId: detail.produkId,
                    totalQty: quantityNet,
                    totalOmzet: omzetNet,
                });
            }
        }
        // =========================================================
        // TOTAL DATA
        // =========================================================
        const totalData = produkMap.size;
        if (totalData === 0) {
            return null;
        }
        const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);
        // =========================================================
        // RANK QTY
        // Ranking produk secara keseluruhan
        // =========================================================
        const rankQtyMap = new Map();
        [...produkMap.values()]
            .sort((a, b) => b.totalQty - a.totalQty)
            .forEach((item, index) => {
            rankQtyMap.set(item.produkId, index + 1);
        });
        // =========================================================
        // RANK OMZET
        // Ranking produk secara keseluruhan
        // =========================================================
        const rankOmzetMap = new Map();
        [...produkMap.values()]
            .sort((a, b) => b.totalOmzet - a.totalOmzet)
            .forEach((item, index) => {
            rankOmzetMap.set(item.produkId, index + 1);
        });
        // =========================================================
        // AMBIL DATA PRODUK + KATEGORI
        // =========================================================
        const produkKategori = await prisma_1.default.produk.findMany({
            where: {
                id: {
                    in: [...produkMap.keys()],
                },
            },
            select: {
                id: true,
                nama: true,
                kode: true,
                img: true,
                kategori: {
                    select: {
                        id: true,
                        nama: true,
                    },
                },
            },
        });
        const produkMapResponse = new Map(produkKategori.map((item) => [item.id, item]));
        // =========================================================
        // MAP PRODUK -> KATEGORI
        // =========================================================
        const kategoriByProduk = new Map();
        for (const produk of produkKategori) {
            kategoriByProduk.set(produk.id, produk.kategori.id);
        }
        // =========================================================
        // GROUP PRODUK BERDASARKAN KATEGORI
        // =========================================================
        const produkByKategori = new Map();
        for (const produk of produkMap.values()) {
            const kategoriId = kategoriByProduk.get(produk.produkId);
            if (kategoriId === undefined) {
                continue;
            }
            const existing = produkByKategori.get(kategoriId) ?? [];
            existing.push(produk);
            produkByKategori.set(kategoriId, existing);
        }
        // =========================================================
        // RANK PRODUK DI DALAM KATEGORI
        //
        // Contoh:
        //
        // Elektronik:
        // iPhone   -> #1
        // Samsung  -> #2
        // Xiaomi   -> #3
        //
        // Fashion:
        // Kaos     -> #1
        // Celana   -> #2
        //
        // Jadi setiap kategori memiliki #1 sendiri.
        // =========================================================
        const rankKategoriMap = new Map();
        for (const produkList of produkByKategori.values()) {
            const topProduk = produkList.sort((a, b) => b.totalQty - a.totalQty)[0];
            if (topProduk) {
                rankKategoriMap.set(topProduk.produkId, 1);
            }
        }
        // =========================================================
        // SORT DATA
        // =========================================================
        const sortedData = [...produkMap.values()].sort((a, b) => {
            if (sortQty) {
                return sortQty === "desc"
                    ? b.totalQty - a.totalQty
                    : a.totalQty - b.totalQty;
            }
            if (sortOmzet) {
                return sortOmzet === "desc"
                    ? b.totalOmzet - a.totalOmzet
                    : a.totalOmzet - b.totalOmzet;
            }
            return b.totalQty - a.totalQty;
        });
        // =========================================================
        // PAGINATION
        // =========================================================
        const paginatedData = noLimit
            ? sortedData
            : sortedData.slice((currentPage - 1) * limit, currentPage * limit);
        // =========================================================
        // TOTAL OMZET
        // =========================================================
        const totalOmzet = [...produkMap.values()].reduce((total, item) => total + item.totalOmzet, 0);
        // =========================================================
        // RESPONSE
        // =========================================================
        return {
            data: paginatedData.map((item) => {
                const produk = produkMapResponse.get(item.produkId);
                const persentaseOmzet = totalOmzet > 0
                    ? Number(((item.totalOmzet / totalOmzet) * 100).toFixed(2))
                    : 0;
                return {
                    id: item.produkId,
                    nama: produk?.nama ?? "-",
                    kode: produk?.kode ?? "-",
                    kategori: produk?.kategori?.nama ?? "-",
                    img: produk?.img
                        ? (0, utils_1.generateImgUrl)({
                            filename: produk.img,
                            folderPath: "produk",
                        })
                        : "-",
                    totalTerjual: item.totalQty,
                    totalOmzet: item.totalOmzet,
                    // Ranking seluruh produk
                    rankQty: rankQtyMap.get(item.produkId) ?? null,
                    // Ranking seluruh produk berdasarkan omzet
                    rankOmzet: rankOmzetMap.get(item.produkId) ?? null,
                    // Ranking produk di dalam kategorinya
                    rankKategori: rankKategoriMap.get(item.produkId) ?? null,
                    value: persentaseOmzet,
                };
            }),
            meta: {
                totalData,
                totalPage,
                currentPage: noLimit ? 1 : currentPage,
                limit: noLimit ? totalData : limit,
            },
        };
    }
    // statistik pantauan stok
    static async statistikPantauanStok(query) {
        const { kategori } = query;
        const conditional = {
            ...(kategori && {
                kategoriId: kategori,
            }),
        };
        const result = await prisma_1.default.produk.findMany({
            where: conditional,
            select: {
                stok: true,
                stokMinimum: true,
            },
        });
        if (result.length === 0) {
            return null;
        }
        let produkRestock = 0;
        let totalItemRestock = 0;
        for (const produk of result) {
            if (produk.stok <= produk.stokMinimum) {
                produkRestock++;
                totalItemRestock += produk.stokMinimum - produk.stok;
            }
        }
        return {
            produkRestock,
            totalItemRestock,
        };
    }
}
exports.StatistikServices = StatistikServices;
