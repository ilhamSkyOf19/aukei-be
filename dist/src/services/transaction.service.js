"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionServices = void 0;
const dayjs_1 = __importDefault(require("dayjs"));
const prisma_1 = __importDefault(require("../libs/prisma"));
const transaction_model_1 = require("../models/transaction.model");
const constant_types_1 = require("../types/constant.types");
const utils_1 = require("../utils/utils");
const client_1 = require("../../generated/prisma/client");
class TransactionServices {
    static mapTransactionDetails(details) {
        return details.map((item) => ({
            ...item,
            hpp: Number(item.hpp),
            laba: Number(item.laba),
            produk: {
                ...item.produk,
                img: (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                }),
                nama: item.namaProduk,
                kode: item.kodeProduk,
            },
            quantity: Number(item.quantity),
            harga: Number(item.hargaJual),
            hargaJual: Number(item.hargaJual),
            totalHarga: Number(item.totalHarga),
            diskon: Number(item.diskon),
            subtotal: Number(item.subtotal),
            totalRetur: item.returnDetails.reduce((prev, curr) => prev + curr.quantityReturn, 0),
        }));
    }
    // create
    static async create(params) {
        const { req: { details, fifoUpdates, fifoDetails, metodePembayaran, nomorTransaksi, pelangganId, totalBayar, totalDiskon, totalItem, kasirId, id, status, payment, }, } = params;
        const transactionStatus = status ?? constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED;
        const shouldUpdateStock = transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED;
        const shouldProcessFifo = transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED;
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const now = new Date();
        const result = await prisma_1.default.$transaction(async (tx) => {
            //
            // update batch fifo
            //
            if (shouldProcessFifo) {
                for (const item of fifoUpdates) {
                    await tx.detailBarangMasuk.update({
                        where: {
                            id: item.batchId,
                        },
                        data: {
                            sisaStok: {
                                decrement: item.quantity,
                            },
                        },
                    });
                }
            }
            //
            // update cache stok
            //
            if (shouldUpdateStock) {
                for (const item of details) {
                    await tx.produk.update({
                        where: {
                            id: item.produkId,
                        },
                        data: {
                            stok: {
                                decrement: item.quantity,
                            },
                        },
                    });
                }
            }
            let transaction;
            //
            // UPDATE
            //
            if (id) {
                await tx.transactionDetailFifo.deleteMany({
                    where: {
                        transactionDetail: {
                            transactionId: id,
                        },
                    },
                });
                transaction = await tx.transaction.update({
                    where: {
                        id,
                    },
                    data: {
                        pelangganId,
                        kasirId,
                        nomorTransaksi: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,
                        totalItem,
                        totalBayar,
                        totalDiskon,
                        metodePembayaran,
                        status: transactionStatus,
                        sortDate: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING ||
                            transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                            ? now
                            : null,
                        tanggalBooking: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING
                            ? now
                            : null,
                        completedAt: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                            ? now
                            : null,
                        totalDiBayar: {
                            increment: payment?.dibayar ?? 0,
                        },
                        details: {
                            deleteMany: {},
                            create: details.map((item) => ({
                                produkId: item.produkId,
                                namaProduk: item.namaProduk,
                                kodeProduk: item.kodeProduk,
                                quantity: item.quantity,
                                hargaJual: item.hargaJual,
                                totalHarga: item.totalHarga,
                                diskon: item.diskon,
                                subtotal: item.subtotal,
                                hpp: item.hpp,
                                laba: item.laba,
                            })),
                        },
                    },
                    include: {
                        details: true,
                    },
                });
            }
            //
            // CREATE
            //
            else {
                transaction = await tx.transaction.create({
                    data: {
                        pelangganId,
                        kasirId,
                        nomorTransaksi: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}-${nomorTransaksi}`,
                        totalItem,
                        totalBayar,
                        totalDiskon,
                        metodePembayaran,
                        status: transactionStatus,
                        sortDate: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING ||
                            transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                            ? now
                            : null,
                        tanggalBooking: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING
                            ? now
                            : null,
                        completedAt: transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED
                            ? now
                            : null,
                        details: {
                            create: details.map((item) => ({
                                produkId: item.produkId,
                                namaProduk: item.namaProduk,
                                kodeProduk: item.kodeProduk,
                                quantity: item.quantity,
                                hargaJual: item.hargaJual,
                                totalHarga: item.totalHarga,
                                diskon: item.diskon,
                                subtotal: item.subtotal,
                                hpp: item.hpp,
                                laba: item.laba,
                            })),
                        },
                    },
                    include: {
                        details: true,
                    },
                });
            }
            //
            // create fifo history
            //
            if (shouldProcessFifo) {
                for (const detail of transaction.details) {
                    const fifos = fifoDetails.filter((item) => item.produkId === detail.produkId);
                    if (fifos.length) {
                        await tx.transactionDetailFifo.createMany({
                            data: fifos.map((fifo) => ({
                                transactionDetailId: detail.id,
                                detailBarangMasukId: fifo.detailBarangMasukId,
                                quantity: fifo.quantity,
                                hargaBeli: fifo.hargaBeli,
                                subtotalHpp: fifo.subtotalHpp,
                            })),
                        });
                    }
                }
            }
            // create payment
            if (payment) {
                const nominal = payment.dibayar - payment.kembalian;
                const jenis = transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING
                    ? constant_types_1.TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP
                    : metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO
                        ? constant_types_1.TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP
                        : constant_types_1.TRANSACTION_PAYMENT_STATUS_TYPE.PELUNASAN;
                const keterangan = transactionStatus === constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING ||
                    metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO
                    ? "Pembayaran Uang DP"
                    : "Transaksi selesai";
                const createPayment = await tx.transactionPayment.create({
                    data: {
                        transactionId: transaction.id,
                        kasirId: kasirId ?? 0,
                        metodePembayaran: payment.metodePembayaran ?? constant_types_1.PAYMENT_METHOD_TYPE.CASH,
                        dibayar: payment.dibayar,
                        kembalian: payment.kembalian,
                        nominal,
                        jenis,
                        keterangan,
                    },
                });
                await tx.transaction.update({
                    where: {
                        id: transaction.id,
                    },
                    data: {
                        totalDiBayar: {
                            increment: createPayment.nominal,
                        },
                    },
                });
            }
            return tx.transaction.findUnique({
                where: {
                    id: transaction.id,
                },
                select: {
                    ...this.selectFull,
                },
            });
        });
        if (!result)
            return null;
        const { details: _details, pelanggan: _pelanggan, tempo: _tempo, totalDiskon: _totalDiskon, totalBayar: _totalBayar, ...rest } = result;
        const responseDetails = this.mapTransactionDetails(_details);
        const pelanggan = { ..._pelanggan, noWa: _pelanggan.noWa };
        const responseTempo = _tempo
            ? {
                id: _tempo.id,
                periode: _tempo.periode,
                uangMuka: Number(_tempo.uangMuka),
                totalTagihan: Number(_tempo.totalTagihan),
                jumlahCicilan: _tempo.jumlahCicilan,
                status: _tempo.status,
                installments: _tempo.installments.map((item) => ({
                    id: item.id,
                    cicilanKe: item.cicilanKe,
                    jatuhTempo: item.jatuhTempo,
                    nominal: Number(item.nominal),
                    status: item.status,
                })),
            }
            : null;
        return (0, transaction_model_1.toResponseTransaction)({
            ...rest,
            tanggalBooking: result.tanggalBooking,
            totalDiskon: Number(_totalDiskon),
            totalBayar: Number(_totalBayar),
            metodePembayaran: result.metodePembayaran,
            details: responseDetails,
            pelanggan,
            tempo: responseTempo,
            status: result.status,
            totalDiBayar: Number(result.totalDiBayar),
            paymentTransactions: result.transactionPayments
                ? result.transactionPayments.map((item) => ({
                    id: item.id,
                    kasir: item.kasir,
                    keterangan: item.keterangan,
                    metodePembayaran: item.metodePembayaran,
                    jenis: item.jenis,
                    createdAt: item.createdAt,
                    nominal: Number(item.nominal),
                    diBayar: Number(item.dibayar ?? 0),
                    kembalian: Number(item.kembalian),
                }))
                : undefined,
        });
    }
    static async findLastTodayTransaction() {
        // call db
        const today = (0, dayjs_1.default)().format("YYYYMMDD");
        const result = await prisma_1.default.transaction.findFirst({
            where: {
                nomorTransaksi: {
                    startsWith: `${constant_types_1.KODE_REFERENSI_PREFIX.BRAND}-${constant_types_1.KODE_REFERENSI_PREFIX.TRANSAKSI}-${today}`,
                },
                status: {
                    not: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
                },
            },
            orderBy: {
                sortDate: "desc",
            },
            select: {
                nomorTransaksi: true,
            },
        });
        if (!result)
            return {
                lastNumber: 0,
            };
        const lastKodeReferensi = result.nomorTransaksi;
        const getLasNumber = lastKodeReferensi?.split("-").pop();
        return {
            lastNumber: Number(getLasNumber),
        };
    }
    //   find transaction by id
    static async findById(id) {
        // call db
        const result = await prisma_1.default.transaction.findUnique({
            where: {
                id,
            },
            select: this.selectFull,
        });
        if (!result)
            return null;
        const { details: _details, pelanggan: _pelanggan, tempo: _tempo, totalDiskon: _totalDiskon, totalBayar: _totalBayar, ...rest } = result;
        const responseDetails = this.mapTransactionDetails(_details);
        const pelanggan = {
            ..._pelanggan,
            noWa: _pelanggan.noWa,
        };
        const responseTempo = _tempo
            ? {
                id: _tempo.id,
                periode: _tempo.periode,
                totalTagihan: Number(_tempo.totalTagihan),
                jumlahCicilan: _tempo.jumlahCicilan,
                uangMuka: Number(_tempo.uangMuka),
                status: _tempo.status,
                installments: _tempo.installments.map((item) => ({
                    id: item.id,
                    cicilanKe: item.cicilanKe,
                    jatuhTempo: item.jatuhTempo,
                    nominal: Number(item.nominal),
                    status: item.status,
                })),
            }
            : null;
        return (0, transaction_model_1.toResponseTransaction)({
            ...rest,
            tanggalBooking: result.tanggalBooking,
            totalDiskon: Number(_totalDiskon),
            totalBayar: Number(_totalBayar),
            metodePembayaran: result.metodePembayaran,
            details: responseDetails,
            pelanggan,
            tempo: responseTempo,
            status: result.status,
            totalDiBayar: Number(result.totalDiBayar),
            paymentTransactions: result.transactionPayments
                ? result.transactionPayments.map((item) => ({
                    id: item.id,
                    kasir: item.kasir,
                    keterangan: item.keterangan,
                    metodePembayaran: item.metodePembayaran,
                    jenis: item.jenis,
                    createdAt: item.createdAt,
                    nominal: Number(item.nominal),
                    diBayar: Number(item.dibayar ?? 0),
                    kembalian: Number(item.kembalian),
                }))
                : undefined,
        });
    }
    static async findAllByPelanggan(params) {
        const { pelangganId, query: { limit = 8, page = 1, search, sort, startDate, endDate, metodePembayaran, }, } = params;
        const currentPage = Math.max(1, page);
        const andConditions = [
            {
                pelangganId,
            },
            {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
            },
        ];
        if (metodePembayaran) {
            andConditions.push({
                metodePembayaran,
            });
        }
        if (search) {
            andConditions.push({
                OR: [
                    {
                        nomorTransaksi: {
                            contains: search,
                        },
                    },
                    {
                        pelanggan: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            });
        }
        if (startDate || endDate) {
            andConditions.push({
                completedAt: {
                    ...(startDate && { gte: startDate }),
                    ...(endDate && { lte: endDate }),
                },
            });
        }
        const where = {
            AND: andConditions,
        };
        const totalData = await prisma_1.default.transaction.count({
            where,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.transaction.findMany({
            where,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                completedAt: (sort ?? "desc"),
            },
            select: {
                id: true,
                nomorTransaksi: true,
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                        isActive: true,
                    },
                },
                completedAt: true,
                totalItem: true,
                totalBayar: true,
                metodePembayaran: true,
                status: true,
                tempo: {
                    select: {
                        status: true,
                    },
                },
                details: {
                    select: {
                        produkId: true,
                    },
                },
            },
        });
        const totalTransaksi = result.length;
        const totalOmzet = result.reduce((acc, trx) => acc + Number(trx.totalBayar), 0);
        const totalRataRataTransaksi = totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;
        const totalItemTerjual = result.reduce((acc, trx) => acc + trx.totalItem, 0);
        const totalProdukTerjual = new Set(result.flatMap((trx) => trx.details.map((detail) => detail.produkId))).size;
        return {
            data: {
                pelanggan: result[0].pelanggan,
                statistik: {
                    totalTransaksi,
                    totalOmzet,
                    totalRataRataTransaksi,
                    totalProdukTerjual,
                    totalItemTerjual,
                },
                transaksi: result.map((item) => ({
                    id: item.id,
                    nomorTransaksi: item.nomorTransaksi,
                    pelanggan: item.pelanggan,
                    metodePembayaran: item.metodePembayaran,
                    totalBayar: Number(item.totalBayar),
                    totalItem: item.totalItem,
                    completedAt: item.completedAt,
                    status: item.status,
                    statusTempo: item.tempo?.status,
                })),
            },
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // find struk today by pelanggan id
    static async findTodayByPelanggan(params) {
        // call api
        const result = await prisma_1.default.transaction.findMany({
            where: {
                pelangganId: params.pelangganId,
                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                createdAt: {
                    gte: new Date(new Date().setHours(0, 0, 0, 0)),
                    lte: new Date(new Date().setHours(23, 59, 59, 999)),
                },
            },
            select: {
                kodeTransaksi: true,
                totalBayar: true,
            },
        });
        if (!result)
            return null;
        return result.map((item) => ({
            kode: item.kodeTransaksi,
            total: Number(item.totalBayar),
        }));
    }
    // check existing by id
    static async checkExistingById(id) {
        // call api
        const result = await prisma_1.default.transaction.count({
            where: {
                id,
            },
        });
        return result > 0 ? true : false;
    }
    // check existing by pelanggan id
    static async checkExistingByPelangganId(params) {
        // call api
        const result = await prisma_1.default.transaction.count({
            where: {
                pelangganId: params.pelangganId,
            },
        });
        return result > 0 ? true : false;
    }
    // riwayat transaksi
    static async findRiwayatTransaction(query) {
        const { metodePembayaran, endDate, limit = 8, page = 1, search, sort, startDate, } = query;
        // =====================================================
        // CURRENT PAGE
        // =====================================================
        const currentPage = page < 1 ? 1 : page;
        // =====================================================
        // DATE
        // =====================================================
        // =====================================================
        // CONDITIONAL
        // =====================================================
        const andConditions = [];
        // =====================================================
        // METODE PEMBAYARAN
        // =====================================================
        if (metodePembayaran) {
            andConditions.push({
                metodePembayaran,
            });
        }
        // =====================================================
        // SEARCH
        // =====================================================
        if (search) {
            andConditions.push({
                OR: [
                    {
                        pelanggan: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                    {
                        nomorTransaksi: {
                            contains: search,
                        },
                    },
                ],
            });
        }
        // =====================================================
        // FILTER TANGGAL
        // =====================================================
        if (startDate || endDate) {
            const completedDate = {
                ...(startDate && {
                    gte: startDate,
                }),
                ...(endDate && {
                    lte: endDate,
                }),
            };
            andConditions.push({
                status: {
                    not: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                },
                completedAt: completedDate,
            });
        }
        // =====================================================
        // WHERE
        // =====================================================
        const conditional = {
            AND: andConditions,
        };
        // =====================================================
        // GET TRANSACTIONS
        // =====================================================
        const transactions = await prisma_1.default.transaction.findMany({
            where: conditional,
            select: {
                id: true,
                nomorTransaksi: true,
                completedAt: true,
                tanggalBooking: true,
                sortDate: true,
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                    },
                },
                kasir: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                    },
                },
                totalItem: true,
                totalBayar: true,
                metodePembayaran: true,
                status: true,
                tempo: {
                    select: {
                        status: true,
                    },
                },
            },
            // Transaksi terbaru berada di depan
            orderBy: {
                sortDate: sort ? sort : "desc",
            },
        });
        // =====================================================
        // GROUP BY PELANGGAN
        // =====================================================
        const latestByPelanggan = new Map();
        for (const transaction of transactions) {
            const pelangganId = transaction.pelanggan?.id;
            if (!pelangganId) {
                continue;
            }
            // Karena sudah diurutkan berdasarkan sortDate,
            // transaksi pertama adalah transaksi yang dipilih
            // untuk pelanggan tersebut.
            if (!latestByPelanggan.has(pelangganId)) {
                latestByPelanggan.set(pelangganId, transaction);
            }
        }
        // =====================================================
        // HASIL GROUP
        // =====================================================
        const groupedResult = Array.from(latestByPelanggan.values());
        // =====================================================
        // SORT HASIL AKHIR
        // =====================================================
        groupedResult.sort((a, b) => {
            const dateA = a.sortDate?.getTime() ?? 0;
            const dateB = b.sortDate?.getTime() ?? 0;
            return sort === "asc" ? dateA - dateB : dateB - dateA;
        });
        // =====================================================
        // TOTAL DATA
        // =====================================================
        const totalData = groupedResult.length;
        const totalPage = Math.ceil(totalData / limit);
        // =====================================================
        // PAGINATION
        // =====================================================
        const startIndex = (currentPage - 1) * limit;
        const result = groupedResult.slice(startIndex, startIndex + limit);
        // =====================================================
        // NO DATA
        // =====================================================
        if (result.length === 0) {
            return null;
        }
        // =====================================================
        // RESPONSE
        // =====================================================
        return {
            data: result.map((item) => ({
                id: item.id,
                nomorTransaksi: item.nomorTransaksi,
                metodePembayaran: item.metodePembayaran,
                pelanggan: item.pelanggan,
                kasir: item.kasir,
                totalBayar: Number(item.totalBayar),
                totalItem: item.totalItem,
                status: item.status,
                completedAt: item.completedAt,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // riwayat transaksi
    static async findBookingWithPelanggan(query) {
        const { limit = 8, page = 1, search, sort } = query;
        const currentPage = page < 1 ? 1 : page;
        //
        // kondisi transaksi booking
        //
        const transactionWhere = {
            status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
        };
        //
        // kondisi pelanggan
        //
        const conditional = {
            transactions: {
                some: transactionWhere,
            },
            ...(search && {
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
            }),
        };
        const totalData = await prisma_1.default.pelanggan.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.pelanggan.findMany({
            where: conditional,
            take: limit,
            skip: (currentPage - 1) * limit,
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
            select: {
                id: true,
                nama: true,
                noWa: true,
                transactions: {
                    where: transactionWhere,
                    select: {
                        totalItem: true,
                        status: true,
                        details: {
                            select: {
                                quantity: true,
                            },
                        },
                    },
                },
            },
        });
        const data = result.map((pelanggan) => {
            let totalItemBooking = pelanggan.transactions.reduce((total, trx) => total + trx.totalItem, 0);
            return {
                id: pelanggan.id,
                pelanggan: {
                    id: pelanggan.id,
                    nama: pelanggan.nama,
                    noWa: pelanggan.noWa,
                },
                totalTransaksiBooking: pelanggan.transactions.length,
                totalItemBooking,
                status: result?.[0].transactions?.[0]
                    ?.status,
            };
        });
        return {
            data,
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // statistik transaksi booking
    static async statistikTransaksiBooking(params) {
        const result = await prisma_1.default.transaction.findMany({
            where: {
                ...(params.pelangganId && { pelangganId: params.pelangganId }),
                status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
            },
            select: {
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                        isActive: true,
                    },
                },
                totalItem: true,
                totalBayar: true,
                totalDiBayar: true,
                details: {
                    select: {
                        quantity: true,
                    },
                },
            },
        });
        let totalItemBooking = 0;
        let estimasiOmzet = 0;
        let kasMasuk = 0;
        let sisaPembayaran = 0;
        for (const transaction of result) {
            totalItemBooking += transaction.totalItem;
            estimasiOmzet += Number(transaction.totalBayar);
            kasMasuk += Number(transaction.totalDiBayar);
            sisaPembayaran += Math.max(0, Number(transaction.totalBayar) - Number(transaction.totalDiBayar));
        }
        return {
            totalBooking: result.length,
            totalItemBooking,
            estimasiOmzet,
            kasMasuk,
            sisaPembayaran,
        };
    }
    static async findRiwayatTransaksiBookingByPelanggan(params) {
        const { pelangganId, query: { limit = 8, page = 1, search, sort, startDate, endDate, metodePembayaran, statusTempo, }, } = params;
        const currentPage = page < 1 ? 1 : page;
        const andConditions = [
            {
                pelangganId,
            },
            {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
            },
        ];
        // Metode pembayaran
        if (metodePembayaran) {
            andConditions.push({
                metodePembayaran,
            });
        }
        // Status tempo
        if (metodePembayaran === constant_types_1.PAYMENT_METHOD_TYPE.TEMPO && statusTempo) {
            andConditions.push({
                tempo: {
                    status: statusTempo,
                },
            });
        }
        // Search
        if (search) {
            andConditions.push({
                OR: [
                    {
                        nomorTransaksi: {
                            contains: search,
                        },
                    },
                    {
                        pelanggan: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            });
        }
        // Filter tanggal booking
        if (startDate || endDate) {
            andConditions.push({
                tanggalBooking: {
                    ...(startDate && {
                        gte: startDate,
                    }),
                    ...(endDate && {
                        lte: endDate,
                    }),
                },
            });
        }
        const where = {
            AND: andConditions,
        };
        const totalData = await prisma_1.default.transaction.count({
            where,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.transaction.findMany({
            where,
            take: limit,
            skip: (currentPage - 1) * limit,
            orderBy: {
                sortDate: (sort ?? "asc"),
            },
            select: {
                id: true,
                nomorTransaksi: true,
                completedAt: true,
                tanggalBooking: true,
                totalItem: true,
                totalBayar: true,
                metodePembayaran: true,
                totalDiBayar: true,
                details: {
                    select: {
                        quantity: true,
                    },
                },
                tempo: {
                    select: {
                        status: true,
                    },
                },
            },
        });
        return {
            data: {
                transaksi: result.map((item) => ({
                    id: item.id,
                    nomorTransaksi: item.nomorTransaksi,
                    completedAt: item.completedAt,
                    tanggalBooking: item.tanggalBooking,
                    totalItem: item.totalItem,
                    totalDiBayar: Number(item.totalDiBayar),
                    totalBayar: Number(item.totalBayar),
                    metodePembayaran: item.metodePembayaran,
                    statusTempo: item.tempo?.status,
                })),
            },
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // update total bayar and diskon
    static async updateTotalBayarAndDiskon(params) {
        const { transactionId, totalBayar, totalDiskon } = params;
        const result = await prisma_1.default.transaction.update({
            where: {
                id: transactionId,
            },
            data: {
                totalBayar,
                totalDiskon,
            },
            select: {
                id: true,
            },
        });
        return !!result.id;
    }
    static async kebutuhanBarang(transactionId) {
        const where = {
            transaction: {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                ...(transactionId !== undefined && {
                    id: transactionId,
                }),
            },
        };
        const bookingDetails = await prisma_1.default.transactionDetail.groupBy({
            by: ["produkId"],
            where,
            _sum: {
                quantity: true,
            },
        });
        if (!bookingDetails.length) {
            return [];
        }
        const produkIds = bookingDetails.map((item) => item.produkId);
        const produks = await prisma_1.default.produk.findMany({
            where: {
                id: {
                    in: produkIds,
                },
            },
            select: {
                id: true,
                nama: true,
                kode: true,
                stok: true,
            },
        });
        if (!produks.length) {
            return [];
        }
        const produkMap = new Map(produks.map((produk) => [produk.id, produk]));
        return bookingDetails
            .map((detail) => {
            const produk = produkMap.get(detail.produkId);
            if (!produk) {
                return null;
            }
            const stokBooking = detail._sum.quantity ?? 0;
            const stokTersedia = produk.stok;
            const totalKebutuhanStok = Math.max(stokBooking - stokTersedia, 0);
            return {
                produk: {
                    id: produk.id,
                    nama: produk.nama,
                    kode: produk.kode,
                    stokBooking,
                    stokTersedia,
                    totalKebutuhanStok,
                },
                siapKirim: stokTersedia >= stokBooking,
            };
        })
            .filter((item) => item !== null)
            .sort((a, b) => b.produk.totalKebutuhanStok - a.produk.totalKebutuhanStok);
    }
    // statistik kebutuhan barang
    static async kebutuhanBarangWithMeta(query, noLimit) {
        const { kategori, search, sort = "desc", page = 1, limit = 10 } = query;
        const currentPage = Math.max(page, 1);
        const offset = (currentPage - 1) * limit;
        const where = client_1.Prisma.sql `
    WHERE 1 = 1
    ${kategori ? client_1.Prisma.sql `AND p.kategoriId = ${kategori}` : client_1.Prisma.empty}
    ${search
            ? client_1.Prisma.sql `
            AND (
              p.nama LIKE ${`%${search}%`}
              OR p.kode LIKE ${`%${search}%`}
              OR k.nama LIKE ${`%${search}%`}
            )
          `
            : client_1.Prisma.empty}
  `;
        const orderBy = sort === "asc"
            ? client_1.Prisma.sql `ORDER BY totalKebutuhanStok ASC`
            : client_1.Prisma.sql `ORDER BY totalKebutuhanStok DESC`;
        const pagination = noLimit
            ? client_1.Prisma.empty
            : client_1.Prisma.sql `
        LIMIT ${limit}
        OFFSET ${offset}
      `;
        const data = await prisma_1.default.$queryRaw(client_1.Prisma.sql `
  SELECT
    p.id,
    p.nama,
    p.kode,

    SUM(td.quantity) AS stokBooking,

    p.stok AS stokTersedia,

    GREATEST(
      SUM(td.quantity) - p.stok,
      0
    ) AS totalKebutuhanStok,

    p.img,
    p.stokMinimum,
    p.isActive,
    k.nama AS kategori

  FROM transaction_details td

  INNER JOIN transactions t
    ON t.id = td.transactionId

  INNER JOIN produk p
    ON p.id = td.produkId

  LEFT JOIN kategori_produk k
    ON k.id = p.kategoriId

  ${where}

  AND t.status = ${constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING}

  GROUP BY
    p.id,
    p.nama,
    p.kode,
    p.stok,
    p.img,
    p.stokMinimum,
    p.isActive,
    k.nama

  ${orderBy}

  ${pagination}
`);
        const [{ total }] = await prisma_1.default.$queryRaw(client_1.Prisma.sql `
      SELECT COUNT(*) AS total
      FROM (
        SELECT p.id
        FROM transaction_details td
        INNER JOIN produk p
          ON p.id = td.produkId
        LEFT JOIN kategori_produk k
          ON k.id = p.kategoriId

        ${where}

        GROUP BY p.id
      ) t
    `);
        const totalData = Number(total);
        const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);
        return {
            data: data.map((item) => ({
                ...item,
                img: (0, utils_1.generateImgUrl)({
                    filename: item?.img ?? "",
                    folderPath: "produk",
                }),
                kategori: item.kategori ?? "",
                stokBooking: Number(item.stokBooking),
                stokTersedia: Number(item.stokTersedia),
                totalKebutuhanStok: Number(item.totalKebutuhanStok),
            })),
            meta: {
                currentPage: noLimit ? 1 : currentPage,
                limit: noLimit ? totalData : limit,
                totalData,
                totalPage,
            },
        };
    }
    // find transaction
    static async findTransactionForReturn(params) {
        const result = await prisma_1.default.transaction.findUnique({
            where: {
                id: params.id,
            },
            select: {
                id: true,
                status: true,
                nomorTransaksi: true,
                details: {
                    select: {
                        id: true,
                        produkId: true,
                        quantity: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        return {
            ...result,
            nomorTransaksi: result.nomorTransaksi ?? "",
            status: result.status,
            details: result.details.map((item) => ({
                ...item,
                produkId: Number(item.produkId),
                quantity: Number(item.quantity),
            })),
        };
    }
    static async findDetailForReturBarang(id) {
        const result = await prisma_1.default.transaction.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                nomorTransaksi: true,
                completedAt: true,
                status: true,
                kasir: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        isActive: true,
                        role: true,
                    },
                },
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                        isActive: true,
                    },
                },
                details: {
                    select: {
                        hpp: true,
                        laba: true,
                        id: true,
                        produk: {
                            select: {
                                id: true,
                                img: true,
                            },
                        },
                        namaProduk: true,
                        kodeProduk: true,
                        hargaJual: true,
                        quantity: true,
                        totalHarga: true,
                        diskon: true,
                        subtotal: true,
                        returnDetails: {
                            where: {
                                returnTransaction: {
                                    status: constant_types_1.RETURN_STATUS.APPROVED,
                                },
                            },
                            select: {
                                quantityReturn: true,
                            },
                        },
                    },
                },
            },
        });
        if (!result)
            return null;
        const { details: _details, kasir, pelanggan, ...rest } = result;
        const responseDetails = this.mapTransactionDetails(_details);
        return {
            ...rest,
            status: result.status,
            kasir,
            pelanggan,
            details: responseDetails,
        };
    }
    // find transaksi by pelanggan id
    static async findAllByPelangganForExport(params) {
        const { pelangganId, query: { startDate, endDate }, } = params;
        const andConditions = [
            {
                pelangganId,
            },
            {
                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
            },
        ];
        if (startDate || endDate) {
            andConditions.push({
                completedAt: {
                    ...(startDate && { gte: startDate }),
                    ...(endDate && { lte: endDate }),
                },
            });
        }
        const where = {
            AND: andConditions,
        };
        const totalData = await prisma_1.default.transaction.count({
            where,
        });
        const result = await prisma_1.default.transaction.findMany({
            where,
            select: {
                id: true,
                nomorTransaksi: true,
                pelanggan: {
                    select: {
                        id: true,
                        nama: true,
                        noWa: true,
                        isActive: true,
                    },
                },
                completedAt: true,
                totalItem: true,
                totalBayar: true,
                metodePembayaran: true,
                status: true,
                tempo: {
                    select: {
                        status: true,
                    },
                },
                details: {
                    select: {
                        produkId: true,
                    },
                },
            },
        });
        const totalTransaksi = result.length;
        const totalOmzet = result.reduce((acc, trx) => acc + Number(trx.totalBayar), 0);
        const totalRataRataTransaksi = totalTransaksi === 0 ? 0 : totalOmzet / totalTransaksi;
        const totalItemTerjual = result.reduce((acc, trx) => acc + trx.totalItem, 0);
        const totalProdukTerjual = new Set(result.flatMap((trx) => trx.details.map((detail) => detail.produkId))).size;
        return {
            data: {
                pelanggan: result[0].pelanggan,
                statistik: {
                    totalTransaksi,
                    totalOmzet,
                    totalRataRataTransaksi,
                    totalProdukTerjual,
                    totalItemTerjual,
                },
                transaksi: result.map((item) => ({
                    id: item.id,
                    nomorTransaksi: item.nomorTransaksi,
                    pelanggan: item.pelanggan,
                    metodePembayaran: item.metodePembayaran,
                    totalBayar: Number(item.totalBayar),
                    totalItem: item.totalItem,
                    completedAt: item.completedAt,
                    status: item.status,
                    statusTempo: item.tempo?.status,
                })),
            },
        };
    }
}
exports.TransactionServices = TransactionServices;
// private static select = {
//   id: true,
//   nomorTransaksi: true,
//   completedAt: true,
//   pelanggan: {
//     select: {
//       id: true,
//       nama: true,
//       noWa: true,
//     },
//   },
//   kasir: {
//     select: {
//       id: true,
//       nama: true,
//     },
//   },
//   details: {
//     select: {
//       id: true,
//       produk: {
//         select: {
//           id: true,
//           img: true,
//         },
//       },
//       hpp: true,
//       laba: true,
//       hppStatus: true,
//       hargaBeliEstimasi: true,
//       namaProduk: true,
//       kodeProduk: true,
//       hargaJual: true,
//       quantity: true,
//       totalHarga: true,
//       diskon: true,
//       subtotal: true,
//     },
//   },
//   totalItem: true,
//   totalBayar: true,
//   diBayar: true,
//   totalDiskon: true,
//   metodePembayaran: true,
//   createdAt: true,
//   updatedAt: true,
//   status: true,
//   tempo: {
//     select: {
//       id: true,
//     },
//   },
// };
TransactionServices.selectFull = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    tanggalBooking: true,
    transactionPayments: {
        select: {
            id: true,
            dibayar: true,
            kembalian: true,
            jenis: true,
            keterangan: true,
            metodePembayaran: true,
            nominal: true,
            createdAt: true,
            kasir: {
                select: {
                    id: true,
                    nama: true,
                },
            },
        },
    },
    pelanggan: {
        select: {
            id: true,
            nama: true,
            noWa: true,
            isActive: true,
        },
    },
    kasir: {
        select: {
            id: true,
            nama: true,
            username: true,
            isActive: true,
        },
    },
    details: {
        select: {
            hpp: true,
            laba: true,
            id: true,
            produk: {
                select: {
                    id: true,
                    img: true,
                },
            },
            namaProduk: true,
            kodeProduk: true,
            hargaJual: true,
            quantity: true,
            totalHarga: true,
            diskon: true,
            subtotal: true,
            returnDetails: {
                where: {
                    returnTransaction: {
                        status: constant_types_1.RETURN_STATUS.APPROVED,
                    },
                },
                select: {
                    quantityReturn: true,
                },
            },
        },
    },
    totalItem: true,
    totalBayar: true,
    totalDiskon: true,
    metodePembayaran: true,
    createdAt: true,
    updatedAt: true,
    status: true,
    totalDiBayar: true,
    tempo: {
        select: {
            id: true,
            periode: true,
            totalTagihan: true,
            uangMuka: true,
            jumlahCicilan: true,
            status: true,
            installments: {
                select: {
                    id: true,
                    cicilanKe: true,
                    jatuhTempo: true,
                    nominal: true,
                    status: true,
                },
            },
        },
    },
};
