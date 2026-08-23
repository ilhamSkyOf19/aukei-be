"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoServices = void 0;
const date_fns_1 = require("date-fns");
const prisma_1 = __importDefault(require("../libs/prisma"));
const tempo_model_1 = require("../models/tempo.model");
const constant_types_1 = require("../types/constant.types");
class TempoServices {
    static getTotalPayment(payments) {
        return payments.reduce((sum, payment) => {
            return sum + Number(payment.nominal);
        }, 0);
    }
    // create
    static async create(data) {
        // get data
        const { installments, periode, jumlahCicilan, uangMuka, transactionId, totalTagihan, } = data;
        const status = installments.some((item) => item.status === constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE)
            ? constant_types_1.TEMPO_STATUS_TYPE.OVERDUE
            : constant_types_1.TEMPO_STATUS_TYPE.UNPAID;
        // call api
        const result = await prisma_1.default.tempo.create({
            data: {
                transactionId,
                periode,
                totalTagihan,
                jumlahCicilan,
                status,
                uangMuka: uangMuka || 0,
                installments: {
                    create: installments.map((item) => ({
                        cicilanKe: item.cicilanKe,
                        jatuhTempo: (0, date_fns_1.endOfDay)(item.jatuhTempo),
                        nominal: item.nominal,
                        status: item.status,
                    })),
                },
            },
            select: {
                id: true,
                transactionId: true,
                totalTagihan: true,
                periode: true,
                jumlahCicilan: true,
                uangMuka: true,
                status: true,
                installments: {
                    select: {
                        id: true,
                        cicilanKe: true,
                        jatuhTempo: true,
                        nominal: true,
                        status: true,
                        tanggalLunas: true,
                        createdAt: true,
                        updatedAt: true,
                        tempoPayments: {
                            select: {
                                id: true,
                                nominal: true,
                                tanggalBayar: true,
                                keterangan: true,
                                createdAt: true,
                                updatedAt: true,
                                kasir: {
                                    select: {
                                        id: true,
                                        nama: true,
                                    },
                                },
                            },
                        },
                    },
                },
                createdAt: true,
                updatedAt: true,
            },
        });
        // return
        return (0, tempo_model_1.toResponseTempo)({
            ...result,
            totalTagihan: Number(result.totalTagihan),
            uangMuka: Number(result.uangMuka || 0),
            status: result.status,
            installments: result.installments.map((item) => ({
                ...item,
                status: item.status,
                nominal: Number(item.nominal),
                payments: item.tempoPayments.map((item) => ({
                    ...item,
                    nominal: Number(item.nominal),
                })),
            })),
        });
    }
    // create non with installment
    static async createNonWithInstallment(data) {
        // get data
        const { periode, jumlahCicilan, uangMuka, transactionId, totalTagihan } = data;
        // call api
        const result = await prisma_1.default.tempo.create({
            data: {
                transactionId,
                periode,
                totalTagihan,
                jumlahCicilan,
                uangMuka: uangMuka || 0,
            },
            select: {
                id: true,
                transactionId: true,
                totalTagihan: true,
                periode: true,
                jumlahCicilan: true,
                uangMuka: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        // return
        return {
            ...result,
            totalTagihan: Number(result.totalTagihan),
            uangMuka: Number(result.uangMuka || 0),
            status: result.status,
        };
    }
    // // find with pelanggan
    static async statistik(params) {
        const result = await prisma_1.default.tempo.findMany({
            where: {
                ...(params.pelangganId !== undefined && {
                    transaction: {
                        pelangganId: params.pelangganId,
                    },
                }),
            },
            select: {
                transaction: {
                    select: {
                        pelangganId: true,
                    },
                },
                installments: {
                    select: {
                        status: true,
                        nominal: true,
                        tempoPayments: {
                            select: {
                                nominal: true,
                                metodePembayaran: true,
                            },
                        },
                    },
                },
            },
        });
        const totalPelanggan = new Set(result.map((item) => item.transaction.pelangganId)).size;
        const totalTransaksiKredit = result.length;
        const installments = result.flatMap((tempo) => tempo.installments.map((installment) => {
            const totalDibayar = installment.tempoPayments.reduce((sum, payment) => sum + Number(payment.nominal), 0);
            return {
                status: installment.status,
                nominal: Number(installment.nominal),
                totalDibayar,
                sisa: Math.max(0, Number(installment.nominal) - totalDibayar),
            };
        }));
        const totalTagihanSelesai = installments.reduce((sum, item) => sum + item.totalDibayar, 0);
        const totalTagihanBelumSelesai = installments.reduce((sum, item) => sum + item.sisa, 0);
        const totalTagihanJatuhTempo = installments.reduce((sum, item) => item.status === constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE ? sum + item.sisa : sum, 0);
        return {
            totalPelanggan,
            totalTransaksiKredit,
            totalTagihanBelumSelesai,
            totalTagihanSelesai,
            totalTagihanJatuhTempo,
        };
    }
    // find with pelanggan
    static async findWithPelanggan(query) {
        // get query
        const { limit = 8, page = 1, search, sort, status } = query;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        //  conditional
        const conditional = {
            transactions: {
                some: {
                    metodePembayaran: constant_types_1.PAYMENT_METHOD_TYPE.TEMPO,
                    tempo: {
                        ...(status && {
                            status,
                        }),
                    },
                },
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
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
            select: {
                id: true,
                nama: true,
                noWa: true,
                transactions: {
                    where: {
                        metodePembayaran: constant_types_1.PAYMENT_METHOD_TYPE.TEMPO,
                        tempo: {
                            ...(status && {
                                status,
                            }),
                        },
                    },
                    select: {
                        tempo: {
                            select: {
                                status: true,
                                totalTagihan: true,
                                installments: {
                                    select: {
                                        status: true,
                                        nominal: true,
                                        jatuhTempo: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        // check result
        if (!result)
            return null;
        const data = result.map((pelanggan) => {
            const tempos = pelanggan.transactions
                .map((transaction) => transaction.tempo)
                .filter((tempo) => tempo !== null);
            const totalTransaksiTempo = tempos.length;
            let tagihanBelumLunas = 0;
            let tagihanLunas = 0;
            let jatuhTempoTerdekat;
            const priority = {
                PAID: 0,
                UNPAID: 1,
                PARTIAL: 2,
                OVERDUE: 3,
            };
            let status = constant_types_1.TEMPO_STATUS_TYPE.PAID;
            for (const tempo of tempos) {
                for (const installment of tempo.installments) {
                    const nominal = Number(installment.nominal);
                    if (installment.status === "PAID") {
                        tagihanLunas += nominal;
                    }
                    else if (installment.status === "UNPAID" ||
                        installment.status === "OVERDUE") {
                        tagihanBelumLunas += nominal;
                    }
                }
                const nearestInstallment = tempo.installments.find((item) => item.status !== "PAID");
                if (nearestInstallment &&
                    (!jatuhTempoTerdekat ||
                        nearestInstallment.jatuhTempo < jatuhTempoTerdekat)) {
                    jatuhTempoTerdekat = nearestInstallment.jatuhTempo;
                }
                if (priority[tempo.status] > priority[status]) {
                    status = tempo.status;
                }
            }
            return {
                id: pelanggan.id,
                pelanggan: {
                    id: pelanggan.id,
                    nama: pelanggan.nama,
                    noWa: pelanggan.noWa,
                },
                totalTransaksiTempo,
                tagihanBelumLunas,
                tagihanLunas,
                jatuhTempoTerdekat,
                status,
            };
        });
        return {
            data: data,
            meta: {
                currentPage,
                limit,
                totalData,
                totalPage,
            },
        };
    }
    // find detail with id pelanggan
    static async findByPelangganId(params) {
        // get query
        const { query: { limit = 8, page = 1, search, sort, status }, pelangganId, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            transaction: {
                pelangganId,
                ...(search && {
                    nomorTransaksi: {
                        contains: search,
                    },
                }),
            },
            ...(status && {
                status: status === constant_types_1.TEMPO_STATUS_TYPE.PAID
                    ? constant_types_1.TEMPO_STATUS_TYPE.PAID
                    : {
                        in: [
                            constant_types_1.TEMPO_STATUS_TYPE.UNPAID,
                            constant_types_1.TEMPO_STATUS_TYPE.PARTIAL,
                            constant_types_1.TEMPO_STATUS_TYPE.OVERDUE,
                        ],
                    },
            }),
        };
        const totalData = await prisma_1.default.tempo.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.tempo.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
            select: {
                transaction: {
                    select: {
                        nomorTransaksi: true,
                    },
                },
                id: true,
                jumlahCicilan: true,
                periode: true,
                status: true,
                totalTagihan: true,
                uangMuka: true,
                createdAt: true,
                installments: {
                    select: {
                        status: true,
                        nominal: true,
                        jatuhTempo: true,
                        tempoPayments: {
                            select: {
                                id: true,
                                nominal: true,
                            },
                        },
                    },
                },
            },
        });
        if (!result)
            return null;
        const finalResult = result.map((item) => {
            const installments = item.installments.map((installment) => {
                const totalDibayar = installment.tempoPayments.reduce((sum, payment) => sum + Number(payment.nominal), 0);
                return {
                    status: installment.status,
                    nominal: Number(installment.nominal),
                    totalDibayar,
                    sisa: Math.max(0, Number(installment.nominal) - totalDibayar),
                };
            });
            const tagihanLunas = installments.reduce((sum, item) => sum + item.totalDibayar, 0);
            const tagihanBelumLunas = installments.reduce((sum, item) => sum + item.sisa, 0);
            let sisaCicilanBelumSelesai = 0;
            let jatuhTempoTerdekat;
            for (const installment of item.installments) {
                const nominal = Number(installment.nominal);
                if (installment.status !== "PAID") {
                    sisaCicilanBelumSelesai++;
                    if (!jatuhTempoTerdekat ||
                        installment.jatuhTempo < jatuhTempoTerdekat) {
                        jatuhTempoTerdekat = installment.jatuhTempo;
                    }
                }
            }
            return {
                id: item.id,
                nomorTransaksi: item.transaction.nomorTransaksi,
                tanggalTransaksi: item.createdAt,
                totalTagihan: Number(item.totalTagihan),
                jumlahCicilan: item.jumlahCicilan,
                sisaCicilanBelumSelesai,
                metodePembayaran: constant_types_1.PAYMENT_METHOD_TYPE.TEMPO,
                periode: item.periode,
                status: item.status,
                tenor: item.periode * item.jumlahCicilan,
                tagihanBelumLunas,
                tagihanLunas,
                jatuhTempoTerdekat,
            };
        });
        return {
            data: finalResult,
            meta: {
                currentPage,
                limit,
                totalData,
                totalPage,
            },
        };
    }
    // find with installments by tempo id
    static async findWithInstallmentsByTempoId(params) {
        const result = await prisma_1.default.tempo.findUnique({
            where: {
                id: params.tempoId,
            },
            select: {
                transaction: {
                    select: {
                        id: true,
                        transactionPayments: {
                            select: {
                                id: true,
                                metodePembayaran: true,
                                nominal: true,
                                dibayar: true,
                                createdAt: true,
                                jenis: true,
                                kasir: {
                                    select: {
                                        id: true,
                                        nama: true,
                                    },
                                },
                                kembalian: true,
                                keterangan: true,
                            },
                        },
                        nomorTransaksi: true,
                        pelanggan: {
                            select: {
                                id: true,
                                nama: true,
                                noWa: true,
                                isActive: true,
                            },
                        },
                    },
                },
                id: true,
                jumlahCicilan: true,
                periode: true,
                status: true,
                totalTagihan: true,
                uangMuka: true,
                createdAt: true,
                installments: {
                    select: {
                        id: true,
                        status: true,
                        nominal: true,
                        jatuhTempo: true,
                        cicilanKe: true,
                        tanggalLunas: true,
                        tempoPayments: {
                            select: {
                                nominal: true,
                                tanggalBayar: true,
                                keterangan: true,
                            },
                        },
                    },
                },
            },
        });
        if (!result)
            return null;
        let totalTagihanLunas = 0;
        let totalTagihanBelumLunas = 0;
        let sisaCicilanBelumSelesai = 0;
        const installments = [];
        for (const installment of result.installments) {
            const nominal = Number(installment.nominal);
            let totalDibayar = 0;
            for (const payment of installment.tempoPayments) {
                totalDibayar += Number(payment.nominal);
            }
            const sisa = Math.max(0, nominal - totalDibayar);
            totalTagihanLunas += totalDibayar;
            totalTagihanBelumLunas += sisa;
            if (installment.status !== constant_types_1.INSTALLMENT_STATUS_TYPE.PAID) {
                sisaCicilanBelumSelesai++;
            }
            installments.push({
                id: installment.id,
                cicilanKe: installment.cicilanKe,
                jatuhTempo: installment.jatuhTempo,
                tanggalLunas: installment.tanggalLunas,
                status: installment.status,
                nominal,
                diBayar: totalDibayar,
            });
        }
        let uangMuka = 0;
        const paymentTransactions = result.transaction.transactionPayments.map((item) => {
            if (item.jenis === constant_types_1.TRANSACTION_PAYMENT_STATUS_TYPE.BOOKING_DP ||
                item.jenis === constant_types_1.TRANSACTION_PAYMENT_STATUS_TYPE.TEMPO_DP) {
                uangMuka += Number(item.nominal);
            }
            return {
                id: item.id,
                kasir: item.kasir,
                keterangan: item.keterangan,
                metodePembayaran: item.metodePembayaran,
                jenis: item.jenis,
                createdAt: item.createdAt,
                nominal: Number(item.nominal),
                diBayar: Number(item.dibayar ?? 0),
                kembalian: Number(item.kembalian),
            };
        });
        return {
            transactionId: result.transaction.id,
            jumlahCicilan: result.jumlahCicilan,
            pelanggan: result.transaction.pelanggan,
            periode: result.periode,
            sisaCicilanBelumSelesai,
            statusTempo: result.status,
            tanggalTransaksi: result.createdAt,
            nomorTransaksi: result.transaction.nomorTransaksi,
            uangMuka,
            totalTagihan: Number(result.totalTagihan),
            totalTagihanLunas,
            sisaTagihan: totalTagihanBelumLunas,
            installments,
            paymentTransactions,
        };
    }
    // update status tfempo
    static async updateStatusTempo(params) {
        const result = await (params.tx ?? prisma_1.default).tempo.update({
            where: {
                id: params.id,
            },
            data: {
                status: params.status,
            },
            select: {
                id: true,
                status: true,
            },
        });
        if (!result)
            return null;
        return {
            id: result.id,
            status: result.status,
        };
    }
    // check total isntallment
    static async checkLunasAndUpdate(params) {
        return prisma_1.default.$transaction(async (tx) => {
            const tempo = await tx.tempo.findUnique({
                where: {
                    id: params.id,
                },
                select: {
                    installments: {
                        where: {
                            status: {
                                in: [
                                    constant_types_1.INSTALLMENT_STATUS_TYPE.UNPAID,
                                    constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE,
                                ],
                            },
                        },
                        select: {
                            id: true,
                        },
                    },
                },
            });
            // Tempo tidak ditemukan
            if (!tempo)
                return null;
            // Masih ada cicilan yang belum lunas
            if (tempo.installments.length > 0) {
                return false;
            }
            // Semua cicilan sudah lunas
            await tx.tempo.update({
                where: {
                    id: params.id,
                },
                data: {
                    status: constant_types_1.TEMPO_STATUS_TYPE.PAID,
                },
            });
            return true;
        });
    }
    // check status overdue in isntallmenst by tempo id
    static async checkOverdueByTempoId(params) {
        return await (params.tx ?? prisma_1.default).tempoInstallment.count({
            where: {
                tempoId: params.id,
                status: constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE,
            },
        });
    }
    // check all payment paid
    static async checkAllPaymentPaid(params) {
        const result = await (params.tx ?? prisma_1.default).tempoInstallment.count({
            where: {
                tempoId: params.id,
                status: {
                    in: [constant_types_1.INSTALLMENT_STATUS_TYPE.UNPAID, constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE],
                },
            },
        });
        return result === 0;
    }
}
exports.TempoServices = TempoServices;
