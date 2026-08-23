"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotifikasiTempoServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
class NotifikasiTempoServices {
    // create
    // static async create(
    //   req: CreateNotifikasiProdukType,
    // ): Promise<ResponseNotifikasiProdukType | null> {
    //   const { jenisNotifikasiProduk, produkId } = req;
    //   const result = await prisma.notifikasiProduk.create({
    //     data: {
    //       jenisNotifikasiProduk,
    //       produkId,
    //     },
    //     select: {
    //       id: true,
    //       jenisNotifikasiProduk: true,
    //       createdAt: true,
    //       updatedAt: true,
    //       produk: {
    //         select: {
    //           id: true,
    //           nama: true,
    //           kode: true,
    //         },
    //       },
    //     },
    //   });
    //   return toResponseNotifikasiProdukType({
    //     ...result,
    //     jenisNotifikasiProduk:
    //       result.jenisNotifikasiProduk as JENIS_NOTIFIKASI_PRODUK_TYPE,
    //     produk: result.produk,
    //   });
    // }
    // push notifikasi
    static async pushNotifikasiTempo(req) {
        return await prisma_1.default.$transaction(async (tx) => {
            return await Promise.all(req.map(async (item) => {
                const result = await tx.notifikasiTempo.create({
                    data: {
                        tempoId: item.tempoId,
                        installmentId: item.installmentId,
                    },
                    select: {
                        tempoId: true,
                        tempo: {
                            select: {
                                transaction: {
                                    select: {
                                        pelanggan: {
                                            select: {
                                                id: true,
                                                nama: true,
                                                noWa: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        installment: {
                            select: {
                                cicilanKe: true,
                                jatuhTempo: true,
                                nominal: true,
                                status: true,
                            },
                        },
                    },
                });
                return {
                    tempoId: result.tempoId,
                    status: result.installment.status,
                    cicilanKe: result.installment.cicilanKe,
                    jatuhTempo: result.installment.jatuhTempo,
                    nominal: Number(result.installment.nominal),
                    pelanggan: result.tempo.transaction.pelanggan,
                };
            }));
        });
    }
    // find all
    static async findAll(query) {
        // get query
        const { limit = 8, page = 1, search, sort } = query;
        // current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            installment: {
                status: {
                    in: [constant_types_1.INSTALLMENT_STATUS_TYPE.UNPAID, constant_types_1.INSTALLMENT_STATUS_TYPE.OVERDUE],
                },
            },
            tempo: {
                ...(search && {
                    transaction: {
                        pelanggan: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                }),
            },
        };
        // total data
        const totalData = await prisma_1.default.notifikasiTempo.count({
            where: conditional,
        });
        // total page
        const totalPage = Math.ceil(totalData / limit);
        // result
        const result = await prisma_1.default.notifikasiTempo.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: sort ? sort : "asc",
            },
            select: {
                installment: {
                    select: {
                        cicilanKe: true,
                        jatuhTempo: true,
                        nominal: true,
                        tempoId: true,
                        status: true,
                    },
                },
                tempo: {
                    select: {
                        transaction: {
                            select: {
                                pelanggan: {
                                    select: {
                                        id: true,
                                        nama: true,
                                        noWa: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });
        // return
        return {
            data: result.map((item) => ({
                tempoId: item.installment.tempoId,
                status: item.installment.status,
                pelanggan: item.tempo.transaction.pelanggan,
                cicilanKe: item.installment.cicilanKe,
                jatuhTempo: item.installment.jatuhTempo,
                nominal: Number(item.installment.nominal),
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // delete notifikasi by installment id
    static async deleteByInstallmentId(installmentId, tx) {
        await (tx ?? prisma_1.default).notifikasiTempo.deleteMany({
            where: {
                installmentId: installmentId,
            },
        });
    }
}
exports.NotifikasiTempoServices = NotifikasiTempoServices;
