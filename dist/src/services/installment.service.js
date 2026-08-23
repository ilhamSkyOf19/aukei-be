"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstallmentServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
class InstallmentServices {
    // find by id
    static async findById(params) {
        const result = await prisma_1.default.tempoInstallment.findUnique({
            where: {
                id: params.id,
            },
            select: {
                id: true,
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                tanggalLunas: true,
                status: true,
                tempoId: true,
                tempo: {
                    select: {
                        jumlahCicilan: true,
                    },
                },
                tempoPayments: {
                    select: {
                        nominal: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        // is last
        const isLast = result.cicilanKe === result.tempo.jumlahCicilan;
        return {
            id: result.id,
            tempoId: result.tempoId,
            jatuhTempo: result.jatuhTempo,
            nominal: Number(result.nominal),
            cicilanKe: result.cicilanKe,
            status: result.status,
            tanggalLunas: result.tanggalLunas,
            isLast,
            diBayar: result.tempoPayments.reduce((acc, curr) => acc + Number(curr.nominal), 0),
        };
    }
    //   update status
    static async updateStatus(params) {
        const result = await (params.tx ?? prisma_1.default).tempoInstallment.update({
            where: {
                id: params.id,
            },
            data: {
                status: params.status,
                tanggalLunas: params.status === constant_types_1.INSTALLMENT_STATUS_TYPE.PAID ? new Date() : null,
            },
            select: {
                id: true,
                cicilanKe: true,
                jatuhTempo: true,
                nominal: true,
                tanggalLunas: true,
                status: true,
                tempoPayments: {
                    select: {
                        nominal: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        return {
            id: result.id,
            jatuhTempo: result.jatuhTempo,
            nominal: Number(result.nominal),
            cicilanKe: result.cicilanKe,
            status: result.status,
            tanggalLunas: result.tanggalLunas,
            diBayar: result.tempoPayments.reduce((acc, curr) => acc + Number(curr.nominal), 0),
        };
    }
    // find riwayat
    static async historyPayment(params) {
        // get params
        const { tempoId, query: { cicilanKe = 1, limit = 8, page = 1, sort }, } = params;
        const currentPage = page < 1 ? 1 : page;
        // cari installment berdasarkan tempo + cicilan
        const installment = await prisma_1.default.tempoInstallment.findFirst({
            where: {
                tempoId,
                cicilanKe,
            },
            select: {
                id: true,
                cicilanKe: true,
                status: true,
            },
        });
        if (!installment) {
            return null;
        }
        // total data payment
        const totalData = await prisma_1.default.tempoPayment.count({
            where: {
                tempoInstallmentId: installment.id,
            },
        });
        const totalPage = Math.max(1, Math.ceil(totalData / limit));
        // riwayat pembayaran
        const payments = await prisma_1.default.tempoPayment.findMany({
            where: {
                tempoInstallmentId: installment.id,
            },
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                tanggalBayar: sort === "asc" ? "asc" : "desc",
            },
            select: {
                id: true,
                nominal: true,
                tanggalBayar: true,
                keterangan: true,
                metodePembayaran: true,
                kasir: {
                    select: {
                        id: true,
                        nama: true,
                    },
                },
            },
        });
        return {
            data: {
                cicilanKe: installment.cicilanKe,
                status: installment.status,
                payments: payments.map((item) => ({
                    id: item.id,
                    kasir: item.kasir,
                    nominal: Number(item.nominal),
                    tanggalBayar: item.tanggalBayar,
                    keterangan: item.keterangan,
                    metodePembayaran: item.metodePembayaran,
                })),
            },
            meta: {
                currentPage,
                limit,
                totalData,
                totalPage,
            },
        };
    }
}
exports.InstallmentServices = InstallmentServices;
