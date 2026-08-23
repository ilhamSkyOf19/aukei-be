"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionDetailServices = void 0;
const prisma_1 = __importDefault(require("../libs/prisma"));
const transactionDetail_model_1 = require("../models/transactionDetail.model");
const constant_types_1 = require("../types/constant.types");
class TransactionDetailServices {
    // update
    static async findById(params) {
        // update
        const result = await prisma_1.default.transactionDetail.findUnique({
            where: {
                id: params.id,
            },
            select: {
                transactionId: true,
                id: true,
                diskon: true,
                hargaJual: true,
                hpp: true,
                kodeProduk: true,
                laba: true,
                namaProduk: true,
                quantity: true,
                totalHarga: true,
                subtotal: true,
                returnDetails: {
                    where: {
                        returnTransaction: {
                            status: constant_types_1.RETURN_STATUS.APPROVED,
                        },
                    },
                    select: {
                        quantityReturn: true,
                    },
                },
                produk: {
                    select: {
                        id: true,
                        img: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        return {
            id: result.id,
            diskon: Number(result.diskon),
            hpp: Number(result.hpp),
            laba: Number(result.laba),
            quantity: result.quantity,
            subtotal: Number(result.subtotal),
            totalHarga: Number(result.totalHarga),
            hargaJual: Number(result.hargaJual),
            transactionId: result.transactionId,
            totalRetur: result.returnDetails.reduce((prev, curr) => prev + curr.quantityReturn, 0),
            produk: {
                id: result.produk.id,
                img: result.produk.img,
                kode: result.kodeProduk,
                nama: result.namaProduk,
            },
        };
    }
    // update
    static async update(req) {
        const { laba, totalHarga, transactionDetailId, diskon, hargaJual, subtotal, } = req;
        // update
        const result = await prisma_1.default.transactionDetail.update({
            where: {
                id: transactionDetailId,
                transaction: {
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.BOOKING,
                },
            },
            data: {
                laba,
                totalHarga,
                diskon,
                hargaJual,
                subtotal,
            },
            select: {
                id: true,
                diskon: true,
                hargaJual: true,
                hpp: true,
                kodeProduk: true,
                laba: true,
                namaProduk: true,
                quantity: true,
                totalHarga: true,
                subtotal: true,
                returnDetails: {
                    where: {
                        returnTransaction: {
                            status: constant_types_1.RETURN_STATUS.APPROVED,
                        },
                    },
                    select: {
                        quantityReturn: true,
                    },
                },
                produk: {
                    select: {
                        id: true,
                        img: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        return (0, transactionDetail_model_1.toResponseTransactionDetail)({
            id: result.id,
            diskon: Number(result.diskon),
            hpp: Number(result.hpp),
            laba: Number(result.laba),
            quantity: result.quantity,
            subtotal: Number(result.subtotal),
            totalHarga: Number(result.totalHarga),
            hargaJual: Number(result.hargaJual),
            totalRetur: result.returnDetails.reduce((prev, curr) => prev + curr.quantityReturn, 0),
            produk: {
                id: result.produk.id,
                img: result.produk.img,
                kode: result.kodeProduk,
                nama: result.namaProduk,
            },
        });
    }
    //   get many transaction detail by transaction id
    static async findManyByTransactionId(params) {
        // update
        const result = await prisma_1.default.transactionDetail.findMany({
            where: {
                transactionId: params.transactionId,
            },
            select: {
                id: true,
                diskon: true,
                hargaJual: true,
                hpp: true,
                kodeProduk: true,
                laba: true,
                namaProduk: true,
                quantity: true,
                totalHarga: true,
                subtotal: true,
                returnDetails: {
                    where: {
                        returnTransaction: {
                            status: constant_types_1.RETURN_STATUS.APPROVED,
                        },
                    },
                    select: {
                        quantityReturn: true,
                    },
                },
                produk: {
                    select: {
                        id: true,
                        img: true,
                    },
                },
            },
        });
        if (!result)
            return null;
        return result.map((item) => (0, transactionDetail_model_1.toResponseTransactionDetail)({
            id: item.id,
            diskon: Number(item.diskon),
            hpp: Number(item.hpp),
            laba: Number(item.laba),
            quantity: item.quantity,
            subtotal: Number(item.subtotal),
            totalHarga: Number(item.totalHarga),
            hargaJual: Number(item.hargaJual),
            totalRetur: item.returnDetails.reduce((prev, curr) => prev + curr.quantityReturn, 0),
            produk: {
                id: item.produk.id,
                img: item.produk.img,
                kode: item.kodeProduk,
                nama: item.namaProduk,
            },
        }));
    }
    //   check for return
    static async checkForReturn(params) {
        // update
        const result = await prisma_1.default.transactionDetail.findMany({
            where: {
                id: {
                    in: params.transactionDetailIds,
                },
                transaction: {
                    id: params.transactionId,
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.COMPLETED,
                },
            },
            select: {
                id: true,
                hargaJual: true,
            },
        });
        if (result.length !== params.transactionDetailIds.length)
            return null;
        return result.map((item) => ({
            transactionDetailId: item.id,
            hargaJual: Number(item.hargaJual),
        }));
    }
    static async getQuantityByIds(params) {
        const { ids } = params;
        const result = await prisma_1.default.transactionDetail.findMany({
            where: {
                id: {
                    in: ids,
                },
            },
            select: {
                id: true,
                quantity: true,
            },
        });
        return result.map((item) => ({
            transactionDetailId: item.id,
            quantity: item.quantity,
        }));
    }
}
exports.TransactionDetailServices = TransactionDetailServices;
