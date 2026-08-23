"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeranjangServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const keranjang_model_1 = require("../models/keranjang.model");
const constant_types_1 = require("../types/constant.types");
const utils_1 = require("../utils/utils");
class KeranjangServices {
    // create
    static async create(params) {
        // get params
        const { req: { details, pelangganId, status, totalBayar, totalDiskon, totalItem, kasirId, }, } = params;
        // call db
        const result = await prisma_1.default.transaction.create({
            data: {
                pelangganId,
                totalItem,
                totalBayar,
                totalDiskon,
                status,
                kasirId,
                details: {
                    createMany: {
                        data: details.map((item) => ({
                            produkId: item.produkId,
                            hargaJual: item.hargaJual,
                            namaProduk: item.namaProduk,
                            kodeProduk: item.kodeProduk,
                            quantity: item.quantity,
                            totalHarga: item.totalHarga,
                            diskon: item.diskon,
                            subtotal: item.subtotal,
                        })),
                    },
                },
            },
            select: this.selectForKeranjang,
        });
        if (!result)
            return null;
        const { details: _details, pelanggan: _pelanggan, totalDiskon: _totalDiskon, totalBayar: _totalBayar, totalItem: _totalItem, kasir: _kasir, } = result;
        const responseDetails = _details.map((item) => ({
            ...item,
            produk: {
                ...item.produk,
                img: (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                }),
                nama: item.namaProduk,
                kode: item.kodeProduk,
            },
            quantity: Number(item.quantity),
            harga: Number(item.hargaJual),
            hargaJual: Number(item.hargaJual),
            totalHarga: Number(item.totalHarga),
            diskon: Number(item.diskon),
            subtotal: Number(item.subtotal),
        }));
        const pelanggan = {
            ..._pelanggan,
            noWa: _pelanggan.noWa,
        };
        return (0, keranjang_model_1.toResponseKeranjang)({
            ...result,
            totalDiskon: Number(_totalDiskon),
            totalBayar: Number(_totalBayar),
            kasir: _kasir,
            details: responseDetails.map((item) => ({
                id: item.id,
                diskon: item.diskon,
                hargaJual: item.hargaJual,
                produk: item.produk,
                quantity: item.quantity,
                subtotal: item.subtotal,
                totalHarga: item.totalHarga,
                totalRetur: 0,
            })),
            pelanggan,
            status: result.status,
            totalItem: _totalItem,
        });
    }
    // update
    static async update(params) {
        // get params
        const { id, req: { details, status, totalBayar, totalDiskon, totalItem }, } = params;
        // call db
        const result = await prisma_1.default.transaction.update({
            where: {
                id,
            },
            data: {
                totalItem,
                totalBayar,
                totalDiskon,
                status,
                details: {
                    deleteMany: {},
                    createMany: {
                        data: details.map((item) => ({
                            produkId: item.produkId,
                            hargaJual: item.hargaJual,
                            namaProduk: item.namaProduk,
                            kodeProduk: item.kodeProduk,
                            quantity: item.quantity,
                            totalHarga: item.totalHarga,
                            diskon: item.diskon,
                            subtotal: item.subtotal,
                        })),
                    },
                },
            },
            select: this.selectForKeranjang,
        });
        if (!result)
            return null;
        const { details: _details, pelanggan: _pelanggan, totalDiskon: _totalDiskon, totalBayar: _totalBayar, totalItem: _totalItem, } = result;
        const responseDetails = _details.map((item) => ({
            ...item,
            produk: {
                ...item.produk,
                img: (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                }),
                nama: item.namaProduk,
                kode: item.kodeProduk,
            },
            quantity: Number(item.quantity),
            harga: Number(item.hargaJual),
            hargaJual: Number(item.hargaJual),
            totalHarga: Number(item.totalHarga),
            diskon: Number(item.diskon),
            subtotal: Number(item.subtotal),
            totalRetur: 0,
        }));
        const pelanggan = {
            ..._pelanggan,
            noWa: _pelanggan.noWa,
        };
        return (0, keranjang_model_1.toResponseKeranjang)({
            ...result,
            totalDiskon: Number(_totalDiskon),
            totalBayar: Number(_totalBayar),
            details: responseDetails,
            pelanggan,
            status: result.status,
            totalItem: _totalItem,
        });
    }
    // find for keranjang by pelanggan id
    static async findForKeranjangByPelangganId(params) {
        // get params
        const { pelangganId } = params;
        // call db
        const result = await prisma_1.default.transaction.findFirst({
            where: {
                pelangganId,
                status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            },
            select: this.selectForKeranjang,
        });
        if (!result)
            return null;
        const { details: _details, pelanggan: _pelanggan, totalDiskon: _totalDiskon, totalBayar: _totalBayar, totalItem: _totalItem, } = result;
        const responseDetails = _details.map((item) => ({
            ...item,
            produk: {
                ...item.produk,
                img: (0, utils_1.generateImgUrl)({
                    filename: item.produk.img,
                    folderPath: "produk",
                }),
                nama: item.namaProduk,
                kode: item.kodeProduk,
            },
            quantity: Number(item.quantity),
            harga: Number(item.hargaJual),
            hargaJual: Number(item.hargaJual),
            totalHarga: Number(item.totalHarga),
            diskon: Number(item.diskon),
            subtotal: Number(item.subtotal),
            totalRetur: 0,
        }));
        const pelanggan = {
            ..._pelanggan,
            noWa: _pelanggan.noWa,
        };
        return (0, keranjang_model_1.toResponseKeranjang)({
            ...result,
            totalDiskon: Number(_totalDiskon),
            totalBayar: Number(_totalBayar),
            details: responseDetails,
            pelanggan,
            status: result.status,
            totalItem: _totalItem,
        });
    }
    // check transaction keranjang by pelanggan id
    static async checkTransactionKeranjangByPelangganId(pelangganId) {
        // call db
        const result = await prisma_1.default.transaction.count({
            where: {
                pelangganId,
                status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            },
        });
        return result > 0;
    }
    // find by id
    static async checkById(id) {
        // call db
        const result = await prisma_1.default.transaction.count({
            where: {
                id,
                status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            },
        });
        return result > 0;
    }
    // delete by id and pelanggan id
    static async deleteByIdAndPelangganId(params) {
        // get params
        const { id, pelangganId } = params;
        // call api
        const result = await prisma_1.default.transaction.delete({
            where: {
                id,
                pelangganId,
                status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            },
        });
        return result ? true : false;
    }
    // delete produk in keranjang by produk id and keranjang id and pelanggan id
    static async deleteProdukInKeranjang(params) {
        // get params
        const { id } = params;
        // call api
        const result = await prisma_1.default.transactionDetail.delete({
            where: {
                id,
            },
        });
        return result ? true : false;
    }
}
exports.KeranjangServices = KeranjangServices;
// select for keranjang
KeranjangServices.selectForKeranjang = {
    id: true,
    nomorTransaksi: true,
    completedAt: true,
    pelanggan: {
        select: {
            id: true,
            nama: true,
            noWa: true,
        },
    },
    details: {
        select: {
            id: true,
            produk: {
                select: {
                    id: true,
                    img: true,
                },
            },
            namaProduk: true,
            kodeProduk: true,
            hargaJual: true,
            quantity: true,
            totalHarga: true,
            diskon: true,
            subtotal: true,
        },
    },
    kasir: {
        select: {
            id: true,
            nama: true,
            username: true,
        },
    },
    totalItem: true,
    totalBayar: true,
    totalDiskon: true,
    createdAt: true,
    updatedAt: true,
    status: true,
};
