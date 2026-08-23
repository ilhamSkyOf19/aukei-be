"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiwayatPengajuanReturnServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
const response_type_1 = require("../types/response.type");
class RiwayatPengajuanReturnServices {
    // create
    static async create(req) {
        const result = await prisma_1.default.riwayatPengajuanReturn.create({
            data: req,
            select: {
                id: true,
                keterangan: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                returnTransactionId: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        const { status, author: { role, ...responseAuthor }, ...response } = result;
        return {
            ...response,
            status: result.status,
            author: {
                ...responseAuthor,
                role: result.author.role,
            },
        };
    }
    // delete
    static async deleteLastRiwayat(params) {
        const result = await prisma_1.default.$transaction(async (tx) => {
            const findLastRiwayat = await tx.riwayatPengajuanReturn.findFirst({
                where: {
                    returnTransactionId: params.returnTransactionId,
                },
                orderBy: {
                    createdAt: "desc",
                },
                select: {
                    id: true,
                },
            });
            if (!findLastRiwayat)
                throw new response_type_1.AppError("Riwayat pengajuan return tidak ditemukan", 404, [
                    "not_found",
                ]);
            const result = await tx.riwayatPengajuanReturn.delete({
                where: {
                    id: findLastRiwayat.id,
                },
                select: {
                    id: true,
                    keterangan: true,
                    author: {
                        select: {
                            id: true,
                            nama: true,
                            role: true,
                        },
                    },
                    returnTransactionId: true,
                    status: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            return result;
        });
        const { status, author: { role, ...responseAuthor }, ...response } = result;
        return {
            ...response,
            status: result.status,
            author: {
                ...responseAuthor,
                role: result.author.role,
            },
        };
    }
    // find all by role
    static async findAll(params) {
        // get query
        const { query: { limit = 8, page = 1, sort }, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            returnTransactionId: params.returnTransactionId,
            status: {
                in: [
                    constant_types_1.RETURN_STATUS.APPROVED,
                    constant_types_1.RETURN_STATUS.REJECTED,
                    constant_types_1.RETURN_STATUS.PENDING,
                ],
            },
        };
        // get total data
        const totalData = await prisma_1.default.riwayatPengajuanReturn.count({
            where: conditional,
        });
        // get total page
        const totalPage = Math.ceil(totalData / limit);
        // get data
        const result = await prisma_1.default.riwayatPengajuanReturn.findMany({
            where: conditional,
            orderBy: {
                createdAt: sort ? sort : "desc",
            },
            skip: (currentPage - 1) * limit,
            take: limit,
            select: {
                id: true,
                keterangan: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                returnTransactionId: true,
                status: true,
                createdAt: true,
                updatedAt: true,
            },
        });
        return {
            data: result.map((item) => ({
                ...item,
                status: item.status,
                author: {
                    ...item.author,
                    role: item.author.role,
                },
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // find all by role for higlight
    static async findAllForHighlight(params) {
        // role
        const { role, limit } = params;
        const result = await prisma_1.default.riwayatPengajuanReturn.findMany({
            where: {
                returnTransaction: {
                    createdBy: {
                        role: {
                            notIn: [constant_types_1.ROLE_INTERNAL_TYPE.OWNER],
                        },
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                keterangan: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                status: true,
                createdAt: true,
                updatedAt: true,
                returnTransaction: {
                    select: {
                        id: true,
                        transaction: {
                            select: {
                                id: true,
                                pelangganId: true,
                            },
                        },
                    },
                },
            },
        });
        // Ambil hanya riwayat TERBARU untuk setiap returnTransaction
        const latestByReturnTransaction = new Map();
        for (const item of result) {
            if (!latestByReturnTransaction.has(item.returnTransaction.id)) {
                latestByReturnTransaction.set(item.returnTransaction.id, item);
            }
        }
        const filtered = [...latestByReturnTransaction.values()]
            .filter((item) => {
            if (role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER) {
                return item.status === constant_types_1.RETURN_STATUS.PENDING;
            }
            return (item.status === constant_types_1.RETURN_STATUS.APPROVED ||
                item.status === constant_types_1.RETURN_STATUS.REJECTED);
        })
            .slice(0, limit ?? 4);
        return filtered.map((item) => ({
            id: item.id,
            createdAt: item.createdAt,
            keterangan: item.keterangan,
            pelangganId: item.returnTransaction.transaction.pelangganId,
            transactionId: item.returnTransaction.transaction.id,
            updatedAt: item.updatedAt,
            returnTransactionId: item.returnTransaction.id,
            status: item.status,
            author: {
                ...item.author,
                role: item.author.role,
            },
        }));
    }
    // find all for notifikasi
    static async findAllForNotifikasi(params) {
        // role
        const { role, query: { limit = 8, page = 1, search, sort }, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            returnTransaction: {
                createdBy: {
                    role: {
                        notIn: [constant_types_1.ROLE_INTERNAL_TYPE.OWNER],
                    },
                },
            },
            ...(search && {
                author: {
                    nama: {
                        contains: search,
                    },
                },
            }),
        };
        // get total data
        const totalData = await prisma_1.default.riwayatPengajuanReturn.count({
            where: conditional,
        });
        // get total page
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.riwayatPengajuanReturn.findMany({
            where: conditional,
            orderBy: {
                createdAt: sort ? sort : "desc",
            },
            select: {
                id: true,
                keterangan: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        role: true,
                    },
                },
                status: true,
                createdAt: true,
                updatedAt: true,
                returnTransaction: {
                    select: {
                        id: true,
                        transaction: {
                            select: {
                                id: true,
                                pelangganId: true,
                            },
                        },
                    },
                },
            },
        });
        // Ambil hanya riwayat TERBARU untuk setiap returnTransaction
        const latestByReturnTransaction = new Map();
        for (const item of result) {
            if (!latestByReturnTransaction.has(item.returnTransaction.id)) {
                latestByReturnTransaction.set(item.returnTransaction.id, item);
            }
        }
        const filtered = [...latestByReturnTransaction.values()]
            .filter((item) => {
            if (role === constant_types_1.ROLE_INTERNAL_TYPE.OWNER) {
                return item.status === constant_types_1.RETURN_STATUS.PENDING;
            }
            return (item.status === constant_types_1.RETURN_STATUS.APPROVED ||
                item.status === constant_types_1.RETURN_STATUS.REJECTED ||
                item.status === constant_types_1.RETURN_STATUS.PENDING);
        })
            .slice(0, limit ?? 4);
        return {
            data: filtered.map((item) => ({
                id: item.id,
                createdAt: item.createdAt,
                keterangan: item.keterangan,
                pelangganId: item.returnTransaction.transaction.pelangganId,
                transactionId: item.returnTransaction.transaction.id,
                updatedAt: item.updatedAt,
                returnTransactionId: item.returnTransaction.id,
                status: item.status,
                author: {
                    ...item.author,
                    role: item.author.role,
                },
            })),
            meta: {
                currentPage,
                limit,
                totalData,
                totalPage,
            },
        };
    }
}
exports.RiwayatPengajuanReturnServices = RiwayatPengajuanReturnServices;
