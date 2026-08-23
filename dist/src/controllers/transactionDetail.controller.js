"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionDetailControllers = void 0;
const response_type_1 = require("../types/response.type");
const transactionDetail_service_1 = require("../services/transactionDetail.service");
const transaction_service_1 = require("../services/transaction.service");
class TransactionDetailControllers {
    // update
    static async updateHargaAndDiskon(req, res, next) {
        try {
            // get params
            const { id: transactionDetailId } = res.locals.validatedParams;
            // get body
            const { hargaJual, diskon } = req.body;
            // get transaction detail
            const findTransactionDetail = await transactionDetail_service_1.TransactionDetailServices.findById({
                id: transactionDetailId,
            });
            if (!findTransactionDetail) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi detail tidak ditemukan");
            }
            const finalHargaJual = hargaJual ?? findTransactionDetail.hargaJual;
            const finalDiskon = diskon ?? findTransactionDetail.diskon;
            // Total transaksi (seluruh pesanan)
            const totalHarga = finalHargaJual * findTransactionDetail.quantity;
            const subtotal = totalHarga - finalDiskon;
            // Laba hanya dari barang yang sudah dikirim
            let laba = totalHarga - (findTransactionDetail.hpp ?? 0);
            // if (
            //   findTransactionDetail.quantityDelivered > 0 &&
            //   findTransactionDetail.hpp !== null
            // ) {
            //   const totalHargaDelivered =
            //     finalHargaJual * findTransactionDetail.quantityDelivered;
            //   laba = totalHargaDelivered - findTransactionDetail.hpp - finalDiskon;
            // }
            // update detail
            const service = await transactionDetail_service_1.TransactionDetailServices.update({
                transactionDetailId,
                hargaJual: finalHargaJual,
                diskon: finalDiskon,
                totalHarga,
                subtotal,
                laba,
            });
            if (!service) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi detail tidak ditemukan");
            }
            // Ambil ulang seluruh detail transaksi
            const transactionDetails = await transactionDetail_service_1.TransactionDetailServices.findManyByTransactionId({
                transactionId: findTransactionDetail.transactionId,
            });
            if (!transactionDetails) {
                return response_type_1.ResponseResult.error(res, 400, "Data transaksi detail tidak ditemukan");
            }
            let totalBayar = 0;
            let totalDiskon = 0;
            for (const item of transactionDetails) {
                totalBayar += item.subtotal;
                totalDiskon += item.diskon;
            }
            await transaction_service_1.TransactionServices.updateTotalBayarAndDiskon({
                transactionId: findTransactionDetail.transactionId,
                totalBayar,
                totalDiskon,
            });
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.TransactionDetailControllers = TransactionDetailControllers;
