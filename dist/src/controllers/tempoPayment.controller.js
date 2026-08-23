"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TempoPaymentControllers = void 0;
const response_type_1 = require("../types/response.type");
const installment_service_1 = require("../services/installment.service");
const tempoPayment_service_1 = require("../services/tempoPayment.service");
class TempoPaymentControllers {
    // payment
    static async payment(req, res, next) {
        try {
            // get body
            const { installmentId, keterangan, nominal, metodePembayaran } = req.body;
            // get id from params
            const kasirId = req.data?.id;
            // check installment id
            const findInstallment = await installment_service_1.InstallmentServices.findById({
                id: installmentId,
            });
            // check
            if (!findInstallment)
                return response_type_1.ResponseResult.error(res, 400, "installment tidak ditemukan");
            // get sisa tagihan
            const sisaTagihan = findInstallment.nominal - findInstallment.diBayar;
            //   check request nominal
            if (nominal > sisaTagihan)
                return response_type_1.ResponseResult.error(res, 400, "Nominal melebihi sisa tagihan yang harus dibayarkan");
            const finalKeterangan = keterangan && keterangan !== ""
                ? keterangan
                : `Pembayaran Cicilan Ke ${findInstallment.cicilanKe}`;
            const service = await tempoPayment_service_1.TempoPaymentServices.payment({
                kasirId: kasirId ?? 0,
                installmentId: findInstallment.id,
                nominal,
                keterangan: finalKeterangan,
                metodePembayaran,
                sisaTagihan,
                diBayar: findInstallment.diBayar,
                tempoId: findInstallment.tempoId,
            });
            //   check service
            if (!service)
                return response_type_1.ResponseResult.error(res, 400, "Gagal payment");
            return response_type_1.ResponseResult.success(service, res);
        }
        catch (error) {
            next(error);
        }
    }
}
exports.TempoPaymentControllers = TempoPaymentControllers;
