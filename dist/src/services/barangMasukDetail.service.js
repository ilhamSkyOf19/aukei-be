"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangMasukDetailServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const barangMasukDetail_model_1 = require("../models/barangMasukDetail.model");
const constant_types_1 = require("../types/constant.types");
class BarangMasukDetailServices {
    // add barang masuk
    static async addBarangMasuk(params) {
        const { req, tx } = params;
        const result = await prisma_1.default.$transaction(async (tx) => {
            // create detail
            const create = await tx.detailBarangMasuk.createMany({
                data: req.map((item) => ({
                    barangMasukId: item.barangMasukId,
                    produkId: item.produkId,
                    jumlahBox: item.jumlahBox,
                    hargaBeli: item.hargaBeli,
                    isiPerBox: item.isiPerBox,
                    jumlahStok: item.jumlahStok ?? item.jumlahBox * item.isiPerBox,
                    sisaStok: 0,
                })),
            });
            return create.count;
        });
        return result;
    }
    // get batch
    static async getBacth(produkId) {
        const batches = await prisma_1.default.detailBarangMasuk.findMany({
            where: {
                produkId,
                sisaStok: {
                    gt: 0,
                },
                barangMasuk: {
                    status: "POSTED",
                },
            },
            orderBy: {
                createdAt: "asc",
            },
            select: {
                id: true,
                hargaBeli: true,
                sisaStok: true,
            },
        });
        return batches;
    }
    // update barang masuk
    static async updateBarangMasuk(params) {
        const { req: { jumlahBox, produkId, hargaBeli, isiPerBox, jumlahStok }, id, } = params;
        const result = await prisma_1.default.detailBarangMasuk.update({
            where: {
                id,
                barangMasuk: {
                    status: {
                        in: [constant_types_1.STATUS_INVENTORI_TYPE.DRAFT, constant_types_1.STATUS_INVENTORI_TYPE.REJECTED],
                    },
                },
            },
            data: {
                produkId: produkId,
                jumlahBox,
                hargaBeli,
                isiPerBox,
                jumlahStok,
            },
            select: {
                id: true,
                jumlahBox: true,
                barangMasukId: true,
                createdAt: true,
                updatedAt: true,
                hargaBeli: true,
                isiPerBox: true,
                jumlahStok: true,
                sisaStok: true,
                produk: {
                    select: {
                        id: true,
                        nama: true,
                        kategori: {
                            select: {
                                id: true,
                                nama: true,
                                keterangan: true,
                            },
                        },
                        img: true,
                        kode: true,
                        stok: true,
                        isActive: true,
                    },
                },
            },
        });
        // check result
        if (!result)
            return null;
        return (0, barangMasukDetail_model_1.toResponseBarangMasukDetail)({
            ...result,
            produk: {
                ...result.produk,
                hargaBeli: result.hargaBeli,
                isiPerBox: result.isiPerBox,
            },
        });
    }
    // find by id
    static async findManyByIds(ids, tx) {
        // call db
        const result = await (tx ?? prisma_1.default).detailBarangMasuk.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: {
                id: true,
                jumlahBox: true,
                barangMasukId: true,
                createdAt: true,
                updatedAt: true,
                hargaBeli: true,
                isiPerBox: true,
                jumlahStok: true,
                sisaStok: true,
                produk: {
                    select: {
                        id: true,
                        nama: true,
                        kategori: {
                            select: {
                                id: true,
                                nama: true,
                                keterangan: true,
                            },
                        },
                        img: true,
                        kode: true,
                        isActive: true,
                        stok: true,
                    },
                },
            },
        });
        // check result
        if (!result)
            return null;
        return result.map((item) => (0, barangMasukDetail_model_1.toResponseBarangMasukDetail)({
            ...item,
            produk: {
                ...item.produk,
                hargaBeli: item.hargaBeli,
                isiPerBox: item.isiPerBox,
            },
        }));
    }
    // find by id
    static async findById(id) {
        // call db
        const result = await prisma_1.default.detailBarangMasuk.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                jumlahBox: true,
                barangMasukId: true,
                createdAt: true,
                updatedAt: true,
                hargaBeli: true,
                jumlahStok: true,
                sisaStok: true,
                isiPerBox: true,
                produk: {
                    select: {
                        id: true,
                        nama: true,
                        kategori: {
                            select: {
                                id: true,
                                nama: true,
                                keterangan: true,
                            },
                        },
                        img: true,
                        kode: true,
                        stok: true,
                        isActive: true,
                    },
                },
            },
        });
        // check result
        if (!result)
            return null;
        return (0, barangMasukDetail_model_1.toResponseBarangMasukDetail)({
            ...result,
            produk: {
                ...result.produk,
                hargaBeli: result.hargaBeli,
                isiPerBox: result.isiPerBox,
            },
        });
    }
    // delete by id
    static async deleteById(params) {
        const { id } = params;
        // call db
        const result = await prisma_1.default.detailBarangMasuk.delete({
            where: {
                id,
            },
        });
        // check result
        if (!result)
            return false;
        return true;
    }
}
exports.BarangMasukDetailServices = BarangMasukDetailServices;
