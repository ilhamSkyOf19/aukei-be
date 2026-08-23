"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotifikasiPengajuanBarangServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const constant_types_1 = require("../types/constant.types");
class NotifikasiPengajuanBarangServices {
    // push notifikasi barang masuk
    static async upsertBarangMasuk(req) {
        const { authorId, keterangan, status, barangMasukId } = req;
        const result = await prisma_1.default.notifkasiPengajuanBarang.upsert({
            where: {
                barangMasukId: barangMasukId,
            },
            create: {
                barangMasukId,
                authorId,
                status,
                keterangan,
            },
            update: {
                authorId,
                status,
                keterangan,
            },
            select: {
                id: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                barangMasukId: true,
                updatedAt: true,
                keterangan: true,
                status: true,
            },
        });
        if (!result)
            return null;
        // return
        return {
            ...result,
            status: result.status,
            author: {
                ...result.author,
                role: result.author.role,
            },
        };
    }
    // push notifikasi barang keluar
    static async upsertBarangKeluar(req) {
        const { authorId, keterangan, status, barangKeluarId } = req;
        const result = await prisma_1.default.notifkasiPengajuanBarang.upsert({
            where: {
                barangKeluarId,
            },
            create: {
                barangKeluarId,
                authorId,
                status,
                keterangan,
            },
            update: {
                authorId,
                status,
                keterangan,
            },
            select: {
                id: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                barangKeluarId: true,
                updatedAt: true,
                keterangan: true,
                status: true,
            },
        });
        if (!result)
            return null;
        // return
        return {
            ...result,
            status: result.status,
            author: {
                ...result.author,
                role: result.author.role,
            },
        };
    }
    // find all
    static async findAll(params) {
        // get params
        const { query: { limit = 8, page = 1, search, sort }, role, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            status: role === constant_types_1.ROLE_INTERNAL_TYPE.KASIR
                ? {
                    in: [
                        constant_types_1.STATUS_INVENTORI_TYPE.POSTED,
                        constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
                    ],
                }
                : constant_types_1.STATUS_INVENTORI_TYPE.PENDING,
            ...(search && {
                OR: [
                    {
                        author: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            }),
        };
        // get total data
        const totalData = await prisma_1.default.notifkasiPengajuanBarang.count({
            where: conditional,
        });
        // get total page
        const totalPage = Math.ceil(totalData / limit);
        // result
        const result = await prisma_1.default.notifkasiPengajuanBarang.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            orderBy: {
                createdAt: sort ? sort : "desc",
            },
            select: {
                id: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                barangKeluarId: true,
                barangMasukId: true,
                updatedAt: true,
                keterangan: true,
                status: true,
            },
        });
        // return
        return {
            data: result.map((item) => ({
                ...item,
                author: {
                    ...item.author,
                    role: item.author.role,
                },
                status: item.status,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
}
exports.NotifikasiPengajuanBarangServices = NotifikasiPengajuanBarangServices;
