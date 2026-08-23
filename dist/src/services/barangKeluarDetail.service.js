"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BarangKeluarDetailServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const barangKeluarDetail_model_1 = require("../models/barangKeluarDetail.model");
const constant_types_1 = require("../types/constant.types");
class BarangKeluarDetailServices {
    // add barang keluar
    static async addBarangKeluar(params) {
        const { barangKeluarId, produkId, jumlahStok, hargaModalSatuan } = params.req;
        const result = await prisma_1.default.$transaction(async (tx) => {
            //
            // create barang keluar
            //
            const result = await tx.detailBarangKeluar.create({
                data: {
                    barangKeluarId,
                    produkId,
                    jumlahStok,
                    hargaModalSatuan,
                },
                select: {
                    produk: {
                        select: {
                            id: true,
                            nama: true,
                            kode: true,
                            stok: true,
                            isActive: true,
                            kategori: {
                                select: {
                                    id: true,
                                    nama: true,
                                    keterangan: true,
                                },
                            },
                            img: true,
                        },
                    },
                    id: true,
                    jumlahStok: true,
                    barangKeluarId: true,
                    createdAt: true,
                    updatedAt: true,
                    hargaModalSatuan: true,
                },
            });
            //
            // update total nilai
            //
            await tx.barangKeluar.update({
                where: {
                    id: barangKeluarId,
                },
                data: {
                    totalNilai: {
                        increment: jumlahStok * hargaModalSatuan,
                    },
                },
            });
            return {
                ...result,
                hargaModalSatuan: Number(result.hargaModalSatuan),
            };
        });
        return (0, barangKeluarDetail_model_1.toResponseBarangKeluarDetail)({
            ...result,
            produk: {
                ...result.produk,
            },
        });
    }
    static async addManyBarangKeluar(params) {
        const { req } = params;
        const results = await prisma_1.default.$transaction(async (tx) => {
            const response = [];
            for (const item of req) {
                const { barangKeluarId, produkId, jumlahStok, hargaModalSatuan } = item;
                //
                // create detail barang keluar
                //
                const result = await tx.detailBarangKeluar.create({
                    data: {
                        barangKeluarId,
                        produkId,
                        jumlahStok,
                        hargaModalSatuan,
                    },
                    select: {
                        produk: {
                            select: {
                                id: true,
                                nama: true,
                                kode: true,
                                stok: true,
                                isActive: true,
                                kategori: {
                                    select: {
                                        id: true,
                                        nama: true,
                                        keterangan: true,
                                    },
                                },
                                img: true,
                            },
                        },
                        id: true,
                        jumlahStok: true,
                        barangKeluarId: true,
                        createdAt: true,
                        updatedAt: true,
                        hargaModalSatuan: true,
                    },
                });
                //
                // update total nilai
                //
                await tx.barangKeluar.update({
                    where: {
                        id: barangKeluarId,
                    },
                    data: {
                        totalNilai: {
                            increment: jumlahStok * hargaModalSatuan,
                        },
                    },
                });
                response.push((0, barangKeluarDetail_model_1.toResponseBarangKeluarDetail)({
                    ...result,
                    hargaModalSatuan: Number(result.hargaModalSatuan),
                    produk: {
                        ...result.produk,
                    },
                }));
            }
            return response;
        });
        return results;
    }
    // get status by id
    static async getStatusById(id) {
        const result = await prisma_1.default.barangKeluar.findUnique({
            where: {
                id,
            },
            select: {
                status: true,
            },
        });
        if (!result)
            return null;
        return result.status;
    }
    // update barang keluar
    static async updateBarangKeluar(params) {
        const { req, id } = params;
        const result = await prisma_1.default.detailBarangKeluar.update({
            where: {
                id,
                barangKeluar: {
                    status: {
                        in: [constant_types_1.STATUS_INVENTORI_TYPE.DRAFT, constant_types_1.STATUS_INVENTORI_TYPE.REJECTED],
                    },
                },
            },
            data: {
                ...req,
            },
            select: {
                id: true,
                jumlahStok: true,
                barangKeluarId: true,
                createdAt: true,
                updatedAt: true,
                hargaModalSatuan: true,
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
        return (0, barangKeluarDetail_model_1.toResponseBarangKeluarDetail)(result);
    }
    // find by id
    static async findById(id) {
        // call db
        const result = await prisma_1.default.detailBarangKeluar.findUnique({
            where: {
                id,
            },
            select: {
                id: true,
                jumlahStok: true,
                barangKeluarId: true,
                createdAt: true,
                updatedAt: true,
                hargaModalSatuan: true,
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
        return (0, barangKeluarDetail_model_1.toResponseBarangKeluarDetail)(result);
    }
    // find by id
    static async findManyByIds(ids, tx) {
        // call db
        const result = await (tx ?? prisma_1.default).detailBarangKeluar.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: {
                id: true,
                jumlahStok: true,
                barangKeluarId: true,
                createdAt: true,
                updatedAt: true,
                hargaModalSatuan: true,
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
        return result.map((item) => (0, barangKeluarDetail_model_1.toResponseBarangKeluarDetail)(item));
    }
    // delete by id
    static async deleteById(params) {
        const { id } = params;
        // call db
        const result = await prisma_1.default.detailBarangKeluar.delete({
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
exports.BarangKeluarDetailServices = BarangKeluarDetailServices;
