"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PengajuanBarangServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const pengajuanBarang_model_1 = require("../models/pengajuanBarang.model");
const constant_types_1 = require("../types/constant.types");
class PengajuanBarangServices {
    static async createRiwayat(params) {
        // get params
        const { barangKeluarId, barangMasukId, authorId, keterangan, status } = params;
        // prisma
        const result = await prisma_1.default.riwayatPengajuanBarang.create({
            data: {
                keterangan,
                barangMasukId,
                barangKeluarId,
                authorId,
                status,
            },
            select: {
                id: true,
                keterangan: true,
                barangMasuk: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                barangKeluar: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                createdAt: true,
                updatedAt: true,
            },
        });
        // status
        const responseStatus = ((result.barangKeluar?.status ||
            result.barangMasuk?.status) ??
            "PENDING");
        return (0, pengajuanBarang_model_1.toResponsePengajuanBarangType)({
            ...result,
            barangMasukId: result.barangMasuk?.id,
            barangKeluarId: result.barangKeluar?.id,
            status: responseStatus,
            author: {
                ...result.author,
                role: result.author.role,
            },
        });
    }
    //   rejected
    static async rejected(params) {
        // get params
        const { barangKeluarId, barangMasukId, authorId, keterangan } = params;
        // prisma
        const result = await prisma_1.default.riwayatPengajuanBarang.create({
            data: {
                keterangan,
                barangMasukId,
                barangKeluarId,
                authorId,
                status: constant_types_1.STATUS_INVENTORI_TYPE.REJECTED,
            },
            select: {
                id: true,
                keterangan: true,
                barangMasuk: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                barangKeluar: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        role: true,
                    },
                },
                createdAt: true,
                updatedAt: true,
            },
        });
        // status
        const status = ((result.barangKeluar?.status ||
            result.barangMasuk?.status) ??
            "PENDING");
        return (0, pengajuanBarang_model_1.toResponsePengajuanBarangType)({
            ...result,
            barangMasukId: result.barangMasuk?.id,
            barangKeluarId: result.barangKeluar?.id,
            status,
            author: {
                ...result.author,
                role: result.author.role,
            },
        });
    }
    // riwayat pengajuan barang with id
    static async findAll(params) {
        const { query: { limit = 8, page = 1, search, sort }, barangKeluarId, barangMasukId, } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            ...(barangMasukId && {
                barangMasukId,
            }),
            ...(barangKeluarId && {
                barangKeluarId,
            }),
        };
        // total data
        const totalData = await prisma_1.default.riwayatPengajuanBarang.count({
            where: conditional,
        });
        // total page
        const totalPage = Math.ceil(totalData / limit);
        // result
        const result = await prisma_1.default.riwayatPengajuanBarang.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            select: {
                id: true,
                keterangan: true,
                status: true,
                author: {
                    select: {
                        id: true,
                        nama: true,
                        username: true,
                        isActive: true,
                        role: true,
                    },
                },
                barangMasuk: {
                    select: {
                        id: true,
                    },
                },
                barangKeluar: {
                    select: {
                        id: true,
                    },
                },
                createdAt: true,
                updatedAt: true,
            },
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
        });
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
                currentPage,
                limit,
                totalData,
                totalPage,
            },
        };
    }
    // delete last create data status posted
    static async deleteLastDataPosted(params) {
        const { barangMasukId, barangKeluarId } = params;
        const or = [];
        if (barangMasukId) {
            or.push({
                barangMasuk: {
                    id: barangMasukId,
                },
                status: {
                    in: [constant_types_1.STATUS_INVENTORI_TYPE.POSTED, constant_types_1.STATUS_INVENTORI_TYPE.PENDING],
                },
            });
        }
        if (barangKeluarId) {
            or.push({
                barangKeluar: {
                    id: barangKeluarId,
                },
                status: {
                    in: [constant_types_1.STATUS_INVENTORI_TYPE.POSTED, constant_types_1.STATUS_INVENTORI_TYPE.PENDING],
                },
            });
        }
        const result = await prisma_1.default.$transaction(async (tx) => {
            const findLastCreateData = await tx.riwayatPengajuanBarang.findMany({
                where: {
                    OR: or,
                },
                orderBy: {
                    createdAt: "desc",
                },
                take: 2,
                select: {
                    id: true,
                    keterangan: true,
                    barangMasuk: {
                        select: {
                            id: true,
                            status: true,
                        },
                    },
                    barangKeluar: {
                        select: {
                            id: true,
                            status: true,
                        },
                    },
                    author: {
                        select: {
                            id: true,
                            nama: true,
                            username: true,
                            role: true,
                        },
                    },
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!findLastCreateData)
                throw new Error("data riwayat tidak ditemukan");
            const deleted = await tx.riwayatPengajuanBarang.delete({
                where: {
                    id: findLastCreateData[0].id,
                },
            });
            if (!deleted)
                throw new Error("data riwayat tidak ditemukan");
            // return data riwayat yang terakhir setelah di hapus , untuk digunakan update notifikasi
            return findLastCreateData[1];
        });
        const responseStatus = ((result.barangKeluar?.status ||
            result.barangMasuk?.status) ??
            "PENDING");
        return (0, pengajuanBarang_model_1.toResponsePengajuanBarangType)({
            ...result,
            barangMasukId: result.barangMasuk?.id,
            barangKeluarId: result.barangKeluar?.id,
            status: responseStatus,
            author: {
                ...result.author,
                role: result.author.role,
            },
        });
    }
}
exports.PengajuanBarangServices = PengajuanBarangServices;
