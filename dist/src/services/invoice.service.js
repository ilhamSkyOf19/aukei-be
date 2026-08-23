"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
const helpers_1 = require("../helpers/helpers");
const terbilang_1 = require("../helpers/terbilang");
const response_type_1 = require("../types/response.type");
class InvoiceServices {
    static async findInvoiceByTransactionId(params) {
        const transaction = await prisma_1.default.transaction.findUnique({
            where: {
                id: params.transactionId,
            },
            select: {
                nomorTransaksi: true,
                metodePembayaran: true,
                completedAt: true,
                tanggalBooking: true,
                status: true,
                pelanggan: {
                    select: {
                        nama: true,
                        noWa: true,
                    },
                },
                kasir: {
                    select: {
                        nama: true,
                    },
                },
                transactionPayments: {
                    take: 1,
                    orderBy: {
                        id: "desc",
                    },
                    select: {
                        dibayar: true,
                        kembalian: true,
                    },
                },
                details: {
                    orderBy: {
                        id: "asc",
                    },
                    select: {
                        kodeProduk: true,
                        namaProduk: true,
                        quantity: true,
                        hargaJual: true,
                        totalHarga: true,
                        diskon: true,
                    },
                },
                tempo: {
                    select: {
                        status: true,
                    },
                },
            },
        });
        if (!transaction) {
            return null;
        }
        let dibayar = 0;
        let kembalian = 0;
        for (const payment of transaction.transactionPayments) {
            dibayar += Number(payment.dibayar);
            kembalian += Number(payment.kembalian);
        }
        const items = transaction.details.flatMap((item, index) => ({
            no: index + 1,
            kodeBarang: item.kodeProduk,
            namaBarang: item.namaProduk,
            qty: item.quantity,
            harga: Number(item.hargaJual),
            diskon: Number(item.diskon),
            jumlah: Number(item.totalHarga),
        }));
        const summary = transaction.details.reduce((acc, item) => {
            acc.totalQty += item.quantity;
            acc.grandTotal += Number(item.totalHarga) - Number(item.diskon);
            return acc;
        }, {
            totalQty: 0,
            grandTotal: 0,
        });
        return {
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: {
                noTransaksi: transaction.nomorTransaksi ?? "-",
                tglPenjualan: (0, helpers_1.formatTanggalPanjang)(transaction.completedAt ?? transaction.tanggalBooking ?? new Date()),
                jenisTransaksi: transaction.status,
            },
            customer: {
                nama: transaction.pelanggan?.nama ?? "-",
                noWa: transaction.pelanggan?.noWa ?? "-",
            },
            kasir: {
                nama: transaction.kasir.nama ?? "-",
            },
            items,
            payment: {
                method: transaction.metodePembayaran,
                lunas: transaction.metodePembayaran === "TEMPO"
                    ? transaction?.tempo?.status === "PAID"
                        ? true
                        : false
                    : undefined,
                dibayar: dibayar,
            },
            summary: {
                totalQty: summary.totalQty,
                grandTotal: summary.grandTotal,
                pembayaran: dibayar,
                terbilangText: (0, terbilang_1.terbilang)(summary.grandTotal),
                kembalian: kembalian,
            },
        };
    }
    static async findTempoScheduleByTransactionId(params) {
        const transaction = await prisma_1.default.transaction.findUnique({
            where: {
                id: params.transactionId,
            },
            select: {
                nomorTransaksi: true,
                completedAt: true,
                tanggalBooking: true,
                metodePembayaran: true,
                pelanggan: {
                    select: {
                        nama: true,
                        noWa: true,
                    },
                },
                kasir: {
                    select: {
                        nama: true,
                    },
                },
                tempo: {
                    select: {
                        totalTagihan: true,
                        uangMuka: true,
                        periode: true,
                        jumlahCicilan: true,
                        status: true,
                        installments: {
                            orderBy: {
                                cicilanKe: "asc",
                            },
                            select: {
                                cicilanKe: true,
                                jatuhTempo: true,
                                nominal: true,
                                status: true,
                                tanggalLunas: true,
                            },
                        },
                    },
                },
            },
        });
        if (!transaction?.tempo) {
            return null;
        }
        const tempo = transaction.tempo;
        const periodeWeeks = tempo.periode / 7;
        const tenorWeeks = (tempo.periode * tempo.jumlahCicilan) / 7;
        const tenorDays = tenorWeeks * 7;
        return {
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: {
                noTransaksi: transaction.nomorTransaksi ?? "-",
                tglPenjualan: (0, helpers_1.formatTanggalPanjang)(transaction.completedAt ?? transaction.tanggalBooking ?? new Date()),
                totalTagihan: Number(tempo.totalTagihan),
                uangMuka: Number(tempo.uangMuka),
                sisaTagihan: Number(tempo.totalTagihan) - Number(tempo.uangMuka),
                periodeWeeks,
                periodeDays: tempo.periode,
                jumlahCicilan: tempo.jumlahCicilan,
                tenorWeeks,
                tenorDays,
            },
            customer: {
                nama: transaction.pelanggan?.nama ?? "-",
                noWa: transaction.pelanggan?.noWa ?? "-",
            },
            kasir: {
                nama: transaction.kasir.nama,
            },
            items: tempo.installments.map((item, index) => ({
                no: index + 1,
                cicilanKe: item.cicilanKe,
                jatuhTempo: (0, helpers_1.formatTanggalPanjang)(item.jatuhTempo),
                nominal: Number(item.nominal),
                status: item.status === "PAID" ? "LUNAS" : "BELUM_LUNAS",
                tanggalLunas: item.status === "PAID" && item.tanggalLunas
                    ? (0, helpers_1.formatTanggalPanjang)(item.tanggalLunas)
                    : undefined,
            })),
        };
    }
    static async findInvoiceTempoPayment(params) {
        const where = {
            tempoInstallmentId: params.installmentId,
        };
        const payments = await prisma_1.default.tempoPayment.findMany({
            where,
            orderBy: {
                tanggalBayar: "asc",
            },
            include: {
                kasir: {
                    select: {
                        nama: true,
                    },
                },
                installment: {
                    include: {
                        tempo: {
                            include: {
                                transaction: {
                                    select: {
                                        nomorTransaksi: true,
                                        completedAt: true,
                                        pelanggan: {
                                            select: {
                                                nama: true,
                                                noWa: true,
                                            },
                                        },
                                    },
                                },
                                installments: {
                                    select: {
                                        id: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (payments.length === 0) {
            throw new response_type_1.AppError("Data pembayaran tidak ditemukan.");
        }
        const installmentIds = [
            ...new Set(payments.map((item) => item.tempoInstallmentId)),
        ];
        if (installmentIds.length > 1) {
            throw new response_type_1.AppError("Pembayaran yang dipilih harus berasal dari cicilan yang sama.");
        }
        const first = payments[0];
        const installment = first.installment;
        const tempo = installment.tempo;
        const transaction = tempo.transaction;
        const totalPembayaran = payments.reduce((sum, item) => sum + Number(item.nominal), 0);
        const totalSudahDibayar = await prisma_1.default.tempoPayment.aggregate({
            where: {
                tempoInstallmentId: installment.id,
            },
            _sum: {
                nominal: true,
            },
        });
        const sudahDibayar = Number(totalSudahDibayar._sum.nominal ?? 0);
        return {
            company: {
                name: constant_types_1.COMPANY_INFO.name,
                address: constant_types_1.COMPANY_INFO.address,
                phone: constant_types_1.COMPANY_INFO.phone,
            },
            meta: {
                noTransaksi: transaction.nomorTransaksi ?? "-",
                tglPenjualan: (0, helpers_1.formatTanggalPanjang)(transaction.completedAt),
            },
            customer: {
                nama: transaction.pelanggan?.nama ?? "-",
                noWa: transaction.pelanggan?.noWa ?? "-",
            },
            kasir: {
                nama: first.kasir.nama,
            },
            installment: {
                status: installment.status === "PAID" ? "LUNAS" : "BELUM_LUNAS",
                cicilanKe: installment.cicilanKe,
                jatuhTempo: (0, helpers_1.formatTanggalPanjang)(installment.jatuhTempo),
                tagihan: Number(installment.nominal),
            },
            payments: payments.map((item, index) => ({
                no: index + 1,
                tanggal: (0, helpers_1.formatTanggalPanjang)(item.tanggalBayar),
                metodePembayaran: item.metodePembayaran,
                dibayar: Number(item.nominal),
            })),
            summary: {
                totalPembayaran,
                sisaTagihan: Number(installment.nominal) - sudahDibayar,
            },
        };
    }
}
exports.InvoiceServices = InvoiceServices;
