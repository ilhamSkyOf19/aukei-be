"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PelangganServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const pelanggan_model_1 = require("../models/pelanggan.model");
const constant_types_1 = require("../types/constant.types");
class PelangganServices {
    static async create(req) {
        const result = await prisma_1.default.pelanggan.create({
            data: {
                nama: req.nama,
                noWa: req.noWa,
            },
        });
        return (0, pelanggan_model_1.toResponsePelanggan)(result);
    }
    static async update(params) {
        const { id, req } = params;
        const result = await prisma_1.default.pelanggan.update({
            where: {
                id,
            },
            data: req,
        });
        return (0, pelanggan_model_1.toResponsePelanggan)(result);
    }
    // is update active
    static async updateActive(params) {
        const result = await prisma_1.default.pelanggan.update({
            where: {
                id: params.id,
            },
            data: {
                isActive: params.status,
            },
            select: PelangganServices.select,
        });
        if (!result)
            return null;
        return (0, pelanggan_model_1.toResponsePelanggan)(result);
    }
    static async findById(id) {
        const result = await prisma_1.default.pelanggan.findUnique({
            where: {
                id,
            },
        });
        if (!result)
            return null;
        return (0, pelanggan_model_1.toResponsePelanggan)(result);
    }
    static async findAll(query) {
        const { page = 1, limit = 8, search, sort } = query;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            isActive: true,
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
                createdAt: true,
                updatedAt: true,
                isActive: true,
            },
        });
        return {
            data: result.map((item) => (0, pelanggan_model_1.toResponsePelanggan)(item)),
            meta: {
                currentPage,
                limit,
                totalPage,
                totalData,
            },
        };
    }
    static async findAllWithRiwayat(query) {
        const { page = 1, limit = 8, search, sort } = query;
        const currentPage = Math.max(page, 1);
        const conditional = {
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
                createdAt: true,
                updatedAt: true,
                isActive: true,
                transactions: {
                    select: {
                        status: true,
                        tempo: {
                            select: {
                                status: true,
                            },
                        },
                    },
                },
            },
        });
        return {
            data: result.map((pelanggan) => {
                const statistik = pelanggan.transactions.reduce((acc, transaction) => {
                    if (transaction.status === "BOOKING") {
                        acc.booking++;
                    }
                    if (!transaction.tempo) {
                        return acc;
                    }
                    switch (transaction.tempo.status) {
                        case "PARTIAL":
                        case "UNPAID":
                            acc.kredit.berjalan++;
                            break;
                        case "PAID":
                            acc.kredit.selesai++;
                            break;
                        case "OVERDUE":
                            acc.kredit.terlambat++;
                            break;
                    }
                    return acc;
                }, {
                    booking: 0,
                    kredit: {
                        berjalan: 0,
                        selesai: 0,
                        terlambat: 0,
                    },
                });
                const hasKredit = statistik.kredit.berjalan > 0 ||
                    statistik.kredit.selesai > 0 ||
                    statistik.kredit.terlambat > 0;
                return {
                    id: pelanggan.id,
                    nama: pelanggan.nama,
                    noWa: pelanggan.noWa,
                    createdAt: pelanggan.createdAt,
                    updatedAt: pelanggan.updatedAt,
                    isActive: pelanggan.isActive,
                    totalTransaction: pelanggan.transactions.length,
                    booking: statistik.booking,
                    kredit: hasKredit ? statistik.kredit : undefined,
                };
            }),
            meta: {
                currentPage,
                limit,
                totalPage,
                totalData,
            },
        };
    }
    // find all for keranjang
    static async findAllForKerangan(query) {
        const { page = 1, search } = query;
        const currentPage = page < 1 ? 1 : page;
        console.log(search);
        const conditional = {
            AND: [
                {
                    transactions: {
                        some: {
                            status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
                        },
                    },
                },
                ...(search
                    ? [
                        {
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
                    ]
                    : []),
            ],
        };
        const totalData = await prisma_1.default.pelanggan.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / 8);
        const result = await prisma_1.default.pelanggan.findMany({
            where: conditional,
            skip: (currentPage - 1) * 8,
            take: 8,
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                nama: true,
                noWa: true,
                transactions: {
                    where: {
                        status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
                    },
                    select: {
                        updatedAt: true,
                        _count: {
                            select: {
                                details: true,
                            },
                        },
                    },
                },
            },
        });
        return {
            data: result.map((item) => (0, pelanggan_model_1.toResponsePelangganForKeranjang)({
                id: item.id,
                nama: item.nama,
                updatedAtCart: item.transactions[0].updatedAt,
                noWa: item.noWa,
                totalItem: item.transactions[0]._count.details,
            })),
            meta: {
                currentPage,
                limit: 8,
                totalPage,
                totalData,
            },
        };
    }
    // find by no wa
    static async findByNoWa(noWa) {
        const result = await prisma_1.default.pelanggan.findUnique({
            where: {
                noWa,
            },
        });
        if (!result)
            return null;
        return (0, pelanggan_model_1.toResponsePelanggan)(result);
    }
    static async checkManyByIds(ids) {
        const result = await prisma_1.default.pelanggan.count({
            where: {
                id: {
                    in: ids,
                },
            },
        });
        if (!result)
            return false;
        return true;
    }
    static async delete(id) {
        const result = await prisma_1.default.pelanggan.delete({
            where: {
                id,
            },
        });
        return result ? true : false;
    }
    // delete many
    static async deleteMany(ids) {
        const result = await prisma_1.default.pelanggan.deleteMany({
            where: {
                id: {
                    in: ids,
                },
            },
        });
        // check result
        if (!result)
            return false;
        return true;
    }
}
exports.PelangganServices = PelangganServices;
PelangganServices.select = {
    id: true,
    nama: true,
    noWa: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
};
