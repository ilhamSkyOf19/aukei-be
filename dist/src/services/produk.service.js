"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProdukServices = void 0;
const date_fns_1 = require("date-fns");
const prisma_1 = __importDefault(require("../libs/prisma"));
const produk_model_1 = require("../models/produk.model");
const constant_types_1 = require("../types/constant.types");
const utils_1 = require("../utils/utils");
const response_type_1 = require("../types/response.type");
class ProdukServices {
    static async create(req) {
        const result = await prisma_1.default.produk.create({
            data: {
                kategoriId: req.kategoriId,
                nama: req.nama,
                kode: req.kode,
                hargaBeliTerakhir: req.hargaBeli,
                hargaJual: req.hargaJual,
                isiPerBox: req.isiPerBox,
                stokMinimum: req.stokMinimum,
                img: req.img,
            },
            select: this.select,
        });
        // generate img url
        if (result.img) {
            result.img = (0, utils_1.generateImgUrl)({
                filename: result.img,
                folderPath: "produk",
            });
        }
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    static async update(id, req) {
        const { kategoriId, hargaBeli, ...produk } = req;
        const result = await prisma_1.default.produk.update({
            where: {
                id,
            },
            data: {
                ...produk,
                hargaBeliTerakhir: hargaBeli,
                ...(kategoriId && {
                    kategori: {
                        connect: {
                            id: req.kategoriId,
                        },
                    },
                }),
            },
            select: this.select,
        });
        // generate img url
        if (result.img) {
            result.img = (0, utils_1.generateImgUrl)({
                filename: result.img,
                folderPath: "produk",
            });
        }
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    static async findAll(query) {
        const { page = 1, limit = 8, search, sort, kategori } = query;
        const currentPage = page < 1 ? 1 : page;
        const conditional = {
            ...(kategori && { kategoriId: kategori }),
            ...(search && {
                OR: [
                    {
                        nama: {
                            contains: search,
                        },
                    },
                    {
                        kode: {
                            contains: search,
                        },
                    },
                    {
                        kategori: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            }),
        };
        const totalData = await prisma_1.default.produk.count({
            where: conditional,
        });
        const totalPage = Math.ceil(totalData / limit);
        const result = await prisma_1.default.produk.findMany({
            where: conditional,
            skip: (currentPage - 1) * limit,
            take: limit,
            select: this.select,
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
        });
        // generate img urls
        result.forEach((item) => {
            if (item.img) {
                item.img = (0, utils_1.generateImgUrl)({
                    filename: item.img,
                    folderPath: "produk",
                });
            }
        });
        return {
            data: result.map((item) => (0, produk_model_1.toProdukResponse)({
                ...item,
                hargaBeli: item.hargaBeliTerakhir,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit,
            },
        };
    }
    // find all for choose
    static async findAllForChoose(query) {
        const { search } = query;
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
                        kode: {
                            contains: search,
                        },
                    },
                ],
            }),
        };
        const result = await prisma_1.default.produk.findMany({
            where: conditional,
            take: 6,
            select: {
                id: true,
                nama: true,
                kode: true,
                img: true,
                stok: true,
                hargaBeliTerakhir: true,
            },
        });
        // generate img
        result.forEach((item) => {
            if (item.img) {
                item.img = (0, utils_1.generateImgUrl)({
                    filename: item.img,
                    folderPath: "produk",
                });
            }
        });
        return result.map((item) => ({
            ...item,
            hargaBeli: item.hargaBeliTerakhir,
        }));
    }
    static async findById(params) {
        const { id, withActive } = params;
        const result = await prisma_1.default.produk.findUnique({
            where: {
                id,
                ...(withActive && { isActive: true }),
            },
            select: {
                ...this.select,
            },
        });
        if (!result)
            return null;
        // generate img url
        result.img = (0, utils_1.generateImgUrl)({
            filename: result.img,
            folderPath: "produk",
        });
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    // check many produk by id
    static async findManyProdukById(ids) {
        const result = await prisma_1.default.produk.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: this.select,
        });
        return result.map((item) => (0, produk_model_1.toProdukResponse)({
            ...item,
            hargaBeli: item.hargaBeliTerakhir,
        }));
    }
    // update is active
    static async updateIsActive(params) {
        const { id, isActive } = params;
        const result = await prisma_1.default.produk.update({
            where: {
                id,
            },
            data: {
                isActive,
            },
            select: this.select,
        });
        if (!result)
            return null;
        // generate img url
        result.img = (0, utils_1.generateImgUrl)({
            filename: result.img,
            folderPath: "produk",
        });
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    // delete
    static async delete(params) {
        const result = await prisma_1.default.produk.delete({
            where: {
                id: params.id,
            },
        });
        return result ? true : false;
    }
    // decrement stok
    static async decrementStok(params) {
        const { id, stok } = params;
        const result = await prisma_1.default.produk.update({
            where: {
                id,
            },
            data: {
                stok: {
                    decrement: stok,
                },
            },
            select: this.select,
        });
        if (!result)
            return null;
        // generate img url
        result.img = (0, utils_1.generateImgUrl)({
            filename: result.img,
            folderPath: "produk",
        });
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    // increment stok
    static async incrementStok(params) {
        const { id, stok } = params;
        const result = await prisma_1.default.produk.update({
            where: {
                id,
            },
            data: {
                stok: {
                    increment: stok,
                },
            },
            select: this.select,
        });
        if (!result)
            return null;
        // generate img url
        result.img = (0, utils_1.generateImgUrl)({
            filename: result.img,
            folderPath: "produk",
        });
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
    // find all with pelanggan
    static async findAllForKasirWithPelanggan(params) {
        // get params
        const { pelangganId, kategori, search, page = 1 } = params;
        // get current page
        const currentPage = page < 1 ? 1 : page;
        // conditional
        const conditional = {
            isActive: true,
            ...(kategori && { kategoriId: kategori }),
            ...(search && {
                OR: [
                    {
                        nama: {
                            contains: search,
                        },
                    },
                ],
            }),
        };
        // get total data
        const totalData = await prisma_1.default.produk.count({
            where: conditional,
        });
        // get total page
        const totalPage = Math.ceil(totalData / 30);
        // get data
        const result = await prisma_1.default.produk.findMany({
            where: conditional,
            skip: (currentPage - 1) * 30,
            take: 20,
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                nama: true,
                kode: true,
                hargaJual: true,
                stok: true,
                img: true,
                kategori: {
                    select: {
                        id: true,
                        nama: true,
                        keterangan: true,
                    },
                },
                ...(pelangganId && {
                    transactionDetails: {
                        where: {
                            transaction: {
                                pelangganId,
                                status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                            },
                        },
                        orderBy: {
                            transaction: {
                                completedAt: "desc",
                            },
                        },
                        take: 1,
                        select: {
                            hargaJual: true,
                        },
                    },
                }),
            },
        });
        // generate img
        result.forEach((item) => {
            item.img = (0, utils_1.generateImgUrl)({
                filename: item.img,
                folderPath: "produk",
            });
        });
        return {
            data: result.map((item) => ({
                kategori: item.kategori,
                id: item.id,
                nama: item.nama,
                kode: item.kode,
                hargaJual: item.hargaJual,
                stok: item.stok,
                img: item.img,
                hargaJualTerakhirTransaksi: item.transactionDetails && item.transactionDetails.length > 0
                    ? Number(item.transactionDetails[0].hargaJual)
                    : undefined,
            })),
            meta: {
                totalData,
                totalPage,
                currentPage,
                limit: 8,
            },
        };
    }
    // check relation
    static async checkRelation(params) {
        const result = await prisma_1.default.produk.findFirst({
            where: {
                id: params.id,
                OR: [
                    {
                        detailBarangMasuks: {
                            some: {},
                        },
                    },
                    {
                        detailBarangKeluars: {
                            some: {},
                        },
                    },
                    {
                        notifikasiProduks: {
                            some: {},
                        },
                    },
                    {
                        transactionDetails: {
                            some: {},
                        },
                    },
                ],
            },
        });
        return result !== null;
    }
    static async pantauanStok(query, noLimit) {
        const { page = 1, limit = 8, search, sort, kategori } = query;
        const currentPage = Math.max(page, 1);
        const conditional = {
            ...(kategori && { kategoriId: kategori }),
            ...(search && {
                OR: [
                    {
                        nama: {
                            contains: search,
                        },
                    },
                    {
                        kode: {
                            contains: search,
                        },
                    },
                    {
                        kategori: {
                            nama: {
                                contains: search,
                            },
                        },
                    },
                ],
            }),
        };
        const totalData = await prisma_1.default.produk.count({
            where: conditional,
        });
        const totalPage = noLimit ? 1 : Math.ceil(totalData / limit);
        const result = await prisma_1.default.produk.findMany({
            where: conditional,
            ...(noLimit
                ? {}
                : {
                    skip: (currentPage - 1) * limit,
                    take: limit,
                }),
            select: {
                ...this.select,
                detailBarangMasuks: {
                    orderBy: {
                        barangMasuk: {
                            tanggalMasuk: "desc",
                        },
                    },
                    select: {
                        jumlahStok: true,
                        barangMasuk: {
                            select: {
                                kodeReferensi: true,
                                tanggalMasuk: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                createdAt: (sort ?? "desc"),
            },
        });
        if (result.length === 0) {
            return null;
        }
        // Generate image URLs
        result.forEach((item) => {
            if (item.img) {
                item.img = (0, utils_1.generateImgUrl)({
                    filename: item.img,
                    folderPath: "produk",
                });
            }
        });
        const data = result.map((item) => {
            const lastRestock = item.detailBarangMasuks.find((item) => item.barangMasuk.kodeReferensi.includes("BM"));
            const tanggalRestock = lastRestock?.barangMasuk.tanggalMasuk;
            const jumlahRestock = lastRestock?.jumlahStok ?? 0;
            const hariSejakRestock = tanggalRestock
                ? (0, date_fns_1.differenceInDays)(new Date(), tanggalRestock)
                : 0;
            const stokTerjual = jumlahRestock - item.stok;
            const persentaseTerjual = jumlahRestock > 0 ? (stokTerjual / jumlahRestock) * 100 : 0;
            let statusPergerakan;
            if (tanggalRestock === undefined) {
                statusPergerakan = null;
            }
            else {
                if (hariSejakRestock <= 30) {
                    if (persentaseTerjual >= 70) {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.CEPAT;
                    }
                    else if (persentaseTerjual >= 30) {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.NORMAL;
                    }
                    else {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.LAMBAT;
                    }
                }
                else {
                    if (persentaseTerjual >= 80) {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.CEPAT;
                    }
                    else if (persentaseTerjual >= 50) {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.NORMAL;
                    }
                    else {
                        statusPergerakan = produk_model_1.STATUS_PERGERAKAN.LAMBAT;
                    }
                }
            }
            return {
                ...(0, produk_model_1.toProdukResponse)({
                    ...item,
                    hargaBeli: item.hargaBeliTerakhir,
                }),
                restockTerakhir: tanggalRestock ?? null,
                statusPergerakan,
            };
        });
        return {
            data,
            meta: {
                totalData,
                totalPage,
                currentPage: noLimit ? 1 : currentPage,
                limit: noLimit ? totalData : limit,
            },
        };
    }
    // get harga modal all by produk id
    static async getModalHarga(params) {
        const batches = await prisma_1.default.detailBarangMasuk.findMany({
            where: {
                produkId: params.produkId,
                sisaStok: {
                    gt: 0,
                },
            },
            select: {
                hargaBeli: true,
                sisaStok: true,
            },
        });
        if (!batches.length) {
            throw new response_type_1.AppError("Produk tidak memiliki stok yang dapat dihitung.", 400, ["empty_stok"]);
        }
        let totalModal = 0;
        let totalStok = 0;
        for (const batch of batches) {
            totalModal += batch.hargaBeli * batch.sisaStok;
            totalStok += batch.sisaStok;
        }
        return {
            totalModal,
            totalStok,
        };
    }
    // update harga
    static async updateHargaJual(id, hargaJual) {
        const result = await prisma_1.default.produk.update({
            where: {
                id,
            },
            data: {
                hargaJual,
            },
            select: this.select,
        });
        if (!result)
            throw new response_type_1.AppError("Produk tidak ditemukan.", 404, ["not_found"]);
        return (0, produk_model_1.toProdukResponse)({
            ...result,
            hargaBeli: result.hargaBeliTerakhir,
        });
    }
}
exports.ProdukServices = ProdukServices;
ProdukServices.select = {
    id: true,
    nama: true,
    kode: true,
    hargaBeliTerakhir: true,
    hargaJual: true,
    stok: true,
    isiPerBox: true,
    stokMinimum: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
    img: true,
    kategori: {
        select: {
            id: true,
            nama: true,
            keterangan: true,
        },
    },
};
