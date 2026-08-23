"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeranjangControllers = void 0;
const response_type_1 = require("../types/response.type");
const pelanggan_service_1 = require("../services/pelanggan.service");
const keranjang_service_1 = require("../services/keranjang.service");
const transaction_controller_1 = require("./transaction.controller");
const constant_types_1 = require("../types/constant.types");
class KeranjangControllers {
    // create for keranjang
    static async create(req, res, next) {
        try {
            // get body
            const { details, pelangganId } = req.body;
            // get id
            const kasirId = req.data?.id;
            //   find pelanggan
            const findPelanggan = await pelanggan_service_1.PelangganServices.findById(pelangganId);
            // check
            if (!findPelanggan) {
                return response_type_1.ResponseResult.error(res, 400, "Pelanggan tidak ditemukan");
            }
            // check cart
            const findCart = await keranjang_service_1.KeranjangServices.checkTransactionKeranjangByPelangganId(pelangganId);
            // check
            if (findCart) {
                return response_type_1.ResponseResult.error(res, 400, "Sudah ada transaksi keranjang", [
                    "existing_keranjang",
                ]);
            }
            // get data details
            const thisDetails = await transaction_controller_1.TransactionControllers.details({
                details,
                statusTransaction: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            });
            //   check
            if (!thisDetails) {
                return response_type_1.ResponseResult.error(res, 400, "Produk tidak ditemukan");
            }
            const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } = thisDetails;
            //   service
            const service = await keranjang_service_1.KeranjangServices.create({
                req: {
                    kasirId: kasirId,
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
                    pelangganId: findPelanggan.id,
                    totalItem,
                    totalDiskon: totalDiskonAll,
                    totalBayar: totalBayarAll,
                    details: dataDetails,
                },
            });
            //   check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal membuat transaksi");
            }
            //   response
            return response_type_1.ResponseResult.success(service, res, 201, "success create");
        }
        catch (error) {
            next(error);
        }
    }
    // update for keranjang
    static async update(req, res, next) {
        try {
            // get id
            const { id } = res.locals.validatedParams;
            // get id
            const kasirId = req.data?.id;
            // get body
            const { details } = req.body;
            // check keranjang
            const findKeranjang = await keranjang_service_1.KeranjangServices.checkById(id);
            // check
            if (!findKeranjang) {
                return response_type_1.ResponseResult.error(res, 400, "Keranjang tidak ditemukan");
            }
            // get data details
            const thisDetails = await transaction_controller_1.TransactionControllers.details({
                details,
                statusTransaction: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
            });
            //   check
            if (!thisDetails) {
                return response_type_1.ResponseResult.error(res, 400, "Produk tidak ditemukan");
            }
            const { dataDetails, totalDiskonAll, totalBayarAll, totalItem } = thisDetails;
            //   service
            const service = await keranjang_service_1.KeranjangServices.update({
                id,
                req: {
                    kasirId: kasirId,
                    status: constant_types_1.TRANSACTION_STATUS_TYPE.CART,
                    totalItem,
                    totalDiskon: totalDiskonAll,
                    totalBayar: totalBayarAll,
                    details: dataDetails,
                },
            });
            //   check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal mengubah keranjang");
            }
            //   response
            return response_type_1.ResponseResult.success(service, res, 201, "success create");
        }
        catch (error) {
            next(error);
        }
    }
    // find all
    static async findByPelangganId(_req, res, next) {
        try {
            // get id
            const { pelangganId } = res.locals.validatedParams;
            // call service
            const service = await keranjang_service_1.KeranjangServices.findForKeranjangByPelangganId({
                pelangganId,
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menampilkan transaksi");
            }
            // response
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
    // delete by pelanggan
    static async deleteByIdAndByPelanggan(req, res, next) {
        try {
            // get ids
            const { id, pelangganId } = res.locals.validatedParams;
            // call service
            await keranjang_service_1.KeranjangServices.deleteByIdAndPelangganId({ id, pelangganId });
            return response_type_1.ResponseResult.successNoContent(res);
        }
        catch (error) {
            next(error);
        }
    }
    // delete produk details by keranjang id , produk id
    static async deleteProdukInKeranjang(_req, res, next) {
        try {
            // get ids
            const { id } = res.locals.validatedParams;
            // call service
            const service = await keranjang_service_1.KeranjangServices.deleteProdukInKeranjang({
                id,
            });
            // check service
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Gagal menghapus produk keranjang");
            }
            // response
            return response_type_1.ResponseResult.successNoContent(res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.KeranjangControllers = KeranjangControllers;
